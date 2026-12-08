// Live numbers from Ktrl's public releases on GitHub. Nothing here is made up:
// with no releases yet the block says so. `?sample` previews the chart with
// clearly labelled sample data, for reviewing the design.

const REPO = 'stijnswapped/ktrl';
const API = `https://api.github.com/repos/${REPO}/releases?per_page=100`;
const CACHE_KEY = 'ktrl-site-releases-v1';
const CACHE_MS = 10 * 60 * 1000;
const COUNT_MS = 1400;
const W = 600;
const H = 260;
const TOP = 46;
const MAX_TICKS = 6;
const FRESH_DAYS = 7;

const sample = new URLSearchParams(location.search).has('sample');

function sampleReleases() {
  const versions = ['0.1.0', '0.1.1', '0.2.0', '0.2.1', '0.3.0', '0.3.1', '0.4.0', '0.4.1', '0.5.0'];
  const downloads = [14, 9, 23, 17, 31, 26, 44, 38, 57];
  const day = 86400000;
  return versions
    .map((v, i) => ({
      tag: `v${v}`,
      url: `https://github.com/${REPO}/releases`,
      at: new Date(Date.now() - (versions.length - 1 - i) * 13 * day - 5 * 3600000).toISOString(),
      assets: [{ name: `Ktrl-${v}-universal.dmg`, url: '#', size: 10_791_934, downloads: downloads[i] }],
    }))
    .reverse();
}

let releasesPromise = null;

/** Published releases, newest first: { tag, url, at, assets: [{ name, url, size, downloads }] }. */
export function getReleases() {
  releasesPromise ??= load();
  return releasesPromise;
}

async function load() {
  if (sample) return sampleReleases();
  try {
    const cached = JSON.parse(localStorage.getItem(CACHE_KEY) ?? 'null');
    if (cached && Date.now() - cached.at < CACHE_MS) return cached.data;
  } catch {
    /* no cache */
  }
  const res = await fetch(API, { headers: { Accept: 'application/vnd.github+json' } });
  if (!res.ok) throw new Error(`GitHub answered ${res.status}`);
  const data = (await res.json())
    .filter((r) => !r.draft && !r.prerelease)
    .map((r) => ({
      tag: r.tag_name,
      url: r.html_url,
      at: r.published_at,
      assets: r.assets.map((a) => ({ name: a.name, url: a.browser_download_url, size: a.size, downloads: a.download_count })),
    }));
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), data }));
  } catch {
    /* private mode */
  }
  return data;
}

/** The disk image people download; update bundles and latest.json don't count. */
export const diskImage = (release) => release?.assets.find((a) => a.name.endsWith('.dmg')) ?? null;

export function timeAgo(iso, now = Date.now()) {
  const s = Math.max(0, (now - new Date(iso).getTime()) / 1000);
  if (s < 3600) return s < 120 ? 'just now' : `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} hrs ago`;
  const days = Math.round(s / 86400);
  if (days < 45) return `${days} ${days === 1 ? 'day' : 'days'} ago`;
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** A smooth curve through the points that never overshoots (monotone cubic). */
function monotonePath(pts) {
  const n = pts.length;
  if (n < 2) return '';
  const dx = [];
  const m = [];
  for (let i = 0; i < n - 1; i++) {
    dx.push(pts[i + 1][0] - pts[i][0]);
    m.push((pts[i + 1][1] - pts[i][1]) / dx[i]);
  }
  const t = [m[0]];
  for (let i = 1; i < n - 1; i++) t.push(m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2);
  t.push(m[n - 2]);
  for (let i = 0; i < n - 1; i++) {
    if (m[i] === 0) {
      t[i] = 0;
      t[i + 1] = 0;
      continue;
    }
    const a = t[i] / m[i];
    const b = t[i + 1] / m[i];
    const h = Math.hypot(a, b);
    if (h > 3) {
      t[i] = (3 * a * m[i]) / h;
      t[i + 1] = (3 * b * m[i]) / h;
    }
  }
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < n - 1; i++) {
    const c = dx[i] / 3;
    d += ` C${pts[i][0] + c},${pts[i][1] + c * t[i]} ${pts[i + 1][0] - c},${pts[i + 1][1] - c * t[i + 1]} ${pts[i + 1][0]},${pts[i + 1][1]}`;
  }
  return d;
}

function countUp(el, to, still) {
  const fmt = (v) => Math.round(v).toLocaleString('en-US');
  if (still || to === 0) {
    el.textContent = fmt(to);
    return;
  }
  const start = performance.now();
  const step = (now) => {
    const p = Math.min(1, (now - start) / COUNT_MS);
    el.textContent = fmt(to * (1 - Math.pow(2, -10 * p)));
    if (p < 1) requestAnimationFrame(step);
    else el.textContent = fmt(to);
  };
  requestAnimationFrame(step);
}

export async function initStats() {
  const root = document.querySelector('.stats');
  if (!root) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (sel) => root.querySelector(sel);
  const empty = $('.chart-empty');

  let releases;
  try {
    releases = await getReleases();
  } catch (err) {
    console.warn(err);
    empty.textContent = 'GitHub could not be reached just now.';
    empty.hidden = false;
    return;
  }
  $('.sample-badge').hidden = !sample;

  if (releases.length === 0) {
    empty.hidden = false;
    $('.js-latest').textContent = 'Coming soon';
    return;
  }

  // Oldest first, with a zero before the first release.
  const ordered = [...releases].reverse();
  let total = 0;
  const cumulative = ordered.map((r) => (total += diskImage(r)?.downloads ?? 0));
  const peak = Math.max(1, total) * 1.08;
  const pts = [[0, H], ...cumulative.map((v, i) => [((i + 1) / ordered.length) * W, H - (v / peak) * (H - TOP)])];
  const line = monotonePath(pts);
  $('.chart-line').setAttribute('d', line);
  $('.chart-area').setAttribute('d', `${line} L${W},${H} L0,${H} Z`);

  const every = Math.ceil(ordered.length / MAX_TICKS);
  const ticks = $('.chart-ticks');
  ordered.forEach((r, i) => {
    const fromEnd = ordered.length - 1 - i;
    if (fromEnd % every !== 0) return;
    const tick = document.createElement('span');
    tick.textContent = r.tag;
    tick.style.left = `${Math.min(94, Math.max(6, ((i + 1) / ordered.length) * 100))}%`;
    ticks.appendChild(tick);
  });

  const latest = releases[0];
  $('.js-latest').textContent = latest.tag;
  const when = $('.js-latest-when');
  when.textContent = timeAgo(latest.at);
  when.classList.toggle('fresh', Date.now() - new Date(latest.at).getTime() < FRESH_DAYS * 86400000);
  when.hidden = false;
  const count = $('.js-release-count');
  count.textContent = String(releases.length);
  if (releases.length === 1) count.nextElementSibling.textContent = 'release so far. Ktrl installs each new one by itself.';

  const numEl = $('.js-downloads');
  const show = () => {
    root.classList.add('drawn');
    countUp(numEl, total, still);
  };
  new IntersectionObserver(
    ([entry], io) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      show();
    },
    { threshold: 0.35 },
  ).observe(root);
}
