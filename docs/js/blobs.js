// Soft 3D blobs: six spheres melted together (a smooth signed-distance union),
// ray-marched in a fragment shader and lit like milky glass in Ktrl blue.
// Each [data-cluster] element gets its own canvas. They only animate while on
// screen; with reduced motion they draw one still frame.

const VERT = `attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }`;

const FRAG = `
precision highp float;
uniform vec2 res;
uniform float view;
uniform vec4 balls[6];
uniform vec3 deep;
uniform vec3 mid;
uniform vec3 milk;
uniform float grain;

float smin(float a, float b, float k) {
  float h = clamp(.5 + .5 * (b - a) / k, 0., 1.);
  return mix(b, a, h) - k * h * (1. - h);
}
float field(vec3 p) {
  float d = 1e3;
  for (int i = 0; i < 6; i++) d = smin(d, length(p - balls[i].xyz) - balls[i].w, .45);
  return d;
}
vec3 normalAt(vec3 p) {
  vec2 e = vec2(.003, -.003);
  return normalize(e.xyy * field(p + e.xyy) + e.yyx * field(p + e.yyx) +
                   e.yxy * field(p + e.yxy) + e.xxx * field(p + e.xxx));
}
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
void main() {
  vec2 uv = (gl_FragCoord.xy - .5 * res) / res.y * 2.;
  vec3 ro = vec3(uv * view, 3.);
  float t = 0., closest = 1e3, tClosest = 0.;
  bool hit = false;
  for (int i = 0; i < 64; i++) {
    float d = field(ro - vec3(0., 0., t));
    if (d < closest) { closest = d; tClosest = t; }
    if (d < .0015) { hit = true; break; }
    t += d;
    if (t > 6.) break;
  }
  float px = 2. * view / res.y;
  float alpha = hit ? 1. : 1. - smoothstep(0., 1.6 * px, closest);
  if (alpha <= 0.) { gl_FragColor = vec4(0.); return; }

  vec3 p = ro - vec3(0., 0., hit ? t : tClosest);
  vec3 n = normalAt(p);
  vec3 key = normalize(vec3(-.68, .68, .36));
  float wrap = dot(n, key) * .5 + .5;
  float front = smoothstep(-.35, .75, p.z);
  float bounce = max(dot(n, normalize(vec3(.55, -.5, .5))), 0.);
  float ao = clamp(field(p + n * .2) / .2, 0., 1.);
  float light = clamp(.66 * wrap + .24 * front + .10 * bounce, 0., 1.) * mix(.78, 1., ao);

  vec3 color = mix(deep, mid, smoothstep(.05, .72, light));
  color = mix(color, milk, smoothstep(.5, .98, light));
  float spec = pow(max(dot(n, normalize(key + vec3(0., 0., 1.))), 0.), 22.);
  color = mix(color, vec3(1.), .28 * spec);
  float rim = pow(1. - max(n.z, 0.), 3.);
  color = mix(color, deep, .18 * rim);
  float g = hash(gl_FragCoord.xy) - .5;
  color += g * grain * smoothstep(.15, .7, light);
  gl_FragColor = vec4(color * alpha, alpha);
}`;

// Each cluster: [x, y, z, radius]. Neighbours overlap, so they read as one mass.
const CLUSTERS = {
  hero: [
    [-0.36, 0.3, 0.0, 0.52],
    [0.26, 0.44, 0.1, 0.47],
    [0.48, -0.1, -0.05, 0.46],
    [0.02, -0.38, 0.14, 0.44],
    [-0.46, -0.26, -0.1, 0.4],
    [0.05, 0.04, 0.26, 0.42],
  ],
  demo: [
    [-0.4, 0.34, 0.0, 0.47],
    [0.16, 0.46, 0.1, 0.4],
    [0.5, 0.06, 0.0, 0.44],
    [0.24, -0.4, 0.1, 0.42],
    [-0.3, -0.3, -0.1, 0.46],
    [0.0, 0.0, 0.2, 0.38],
  ],
};

// Every colour sits on Ktrl blue's hue axis (#6a9bf4: r < g < b).
const blue = (floor, chroma) => [floor, floor + 0.355 * chroma, floor + chroma];
const PALETTES = {
  light: { deep: blue(0.6, 0.36), mid: blue(0.8, 0.19), milk: blue(0.955, 0.04), grain: 0.07 },
  dark: { deep: blue(0.05, 0.3), mid: blue(0.15, 0.5), milk: blue(0.5, 0.42), grain: 0.04 },
};

const CYCLE_S = 40;
const VIEW = 1.5;
const SLOW_FRAME_MS = 26;

function currentTheme() {
  const set = document.documentElement.dataset.theme;
  if (set === 'light' || set === 'dark') return set;
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(`blob shader: ${log}`);
  }
  return shader;
}

function createRenderer(container, base, still) {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    powerPreference: 'low-power',
  });
  if (!gl) throw new Error('no WebGL');
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERT));
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('blob shader did not link');
  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const attr = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(attr);
  gl.vertexAttribPointer(attr, 2, gl.FLOAT, false, 0, 0);

  const u = Object.fromEntries(
    ['res', 'view', 'balls', 'deep', 'mid', 'milk', 'grain'].map((n) => [n, gl.getUniformLocation(program, n)]),
  );
  const balls = new Float32Array(24);
  let quality = Math.min(devicePixelRatio || 1, 2) * 0.62;
  let slowFrames = 0;

  function setPalette() {
    const pal = PALETTES[currentTheme()];
    gl.uniform3fv(u.deep, pal.deep);
    gl.uniform3fv(u.mid, pal.mid);
    gl.uniform3fv(u.milk, pal.milk);
    gl.uniform1f(u.grain, pal.grain);
  }

  function resize() {
    const box = container.getBoundingClientRect();
    const w = Math.max(1, Math.round(box.width * quality));
    const h = Math.max(1, Math.round(box.height * quality));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
    gl.uniform2f(u.res, w, h);
    gl.uniform1f(u.view, VIEW);
  }

  function draw(seconds) {
    const phase = (2 * Math.PI * seconds) / CYCLE_S;
    base.forEach(([x, y, z, r], i) => {
      const a = phase + i * 1.8;
      balls[i * 4] = x + 0.13 * Math.sin(a);
      balls[i * 4 + 1] = y + 0.15 * Math.cos(a * 0.9 + i);
      balls[i * 4 + 2] = z + 0.22 * Math.sin(a + phase);
      balls[i * 4 + 3] = r + 0.03 * Math.sin(phase * 2 + i * 2.3);
    });
    gl.uniform4fv(u.balls, balls);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // Drop the resolution once if this GPU struggles; the blobs are soft anyway.
  function measure(frameMs) {
    if (still || quality <= 0.4) return;
    slowFrames = frameMs > SLOW_FRAME_MS ? slowFrames + 1 : Math.max(0, slowFrames - 1);
    if (slowFrames > 20) {
      quality = Math.max(0.4, quality * 0.7);
      slowFrames = 0;
      resize();
    }
  }

  setPalette();
  resize();
  container.appendChild(canvas);
  return { canvas, gl, draw, resize, setPalette, measure };
}

export function initBlobs() {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderers = [];
  for (const container of document.querySelectorAll('[data-cluster]')) {
    try {
      const r = createRenderer(container, CLUSTERS[container.dataset.cluster] ?? CLUSTERS.hero, still);
      r.visible = false;
      r.container = container;
      renderers.push(r);
      r.canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        r.lost = true;
        r.canvas.remove();
        container.classList.add('fallback');
      });
    } catch (err) {
      console.warn(err);
      container.classList.add('fallback');
    }
  }
  if (renderers.length === 0) return;

  const start = performance.now();
  const STILL_AT = 9;
  let frame = 0;
  let last = 0;

  function paint(r, seconds) {
    if (r.lost) return;
    r.draw(seconds);
    r.canvas.classList.add('ready');
  }

  function loop(now) {
    frame = 0;
    const live = renderers.filter((r) => r.visible && !r.lost);
    if (live.length === 0 || document.hidden) return;
    if (last) live.forEach((r) => r.measure(now - last));
    last = now;
    const seconds = (now - start) / 1000;
    live.forEach((r) => paint(r, seconds));
    frame = requestAnimationFrame(loop);
  }
  function wake() {
    if (still) {
      renderers.forEach((r) => r.visible && paint(r, STILL_AT));
      return;
    }
    if (!frame) {
      last = 0;
      frame = requestAnimationFrame(loop);
    }
  }

  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const r = renderers.find((x) => x.container === entry.target);
        if (r) r.visible = entry.isIntersecting;
      }
      wake();
    },
    { rootMargin: '120px' },
  );
  renderers.forEach((r) => io.observe(r.container));

  const ro = new ResizeObserver(() => {
    renderers.forEach((r) => !r.lost && r.resize());
    if (still) wake();
  });
  renderers.forEach((r) => ro.observe(r.container));

  const recolour = () => {
    renderers.forEach((r) => !r.lost && r.setPalette());
    if (still || !frame) renderers.forEach((r) => r.visible && paint(r, still ? STILL_AT : (performance.now() - start) / 1000));
  };
  new MutationObserver(recolour).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', recolour);
  document.addEventListener('visibilitychange', wake);
}
