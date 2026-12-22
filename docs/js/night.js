// Green: a night of Afterhours, from 23:00 to 07:00. The slider is the time.

const START_HOUR = 23;
const NIGHT_MIN = 480;
// The heat guard steps in once: agents pause, then go on by themselves.
const HOT = { from: 150, to: 165 };
const GRACE_MIN = 5; // "Work is done for 5 min"
const BATTERY = { from: 92, perMinute: 0.08 };

const clock = (min) => {
  const total = START_HOUR * 60 + min;
  const two = (n) => String(n).padStart(2, '0');
  return `${two(Math.floor(total / 60) % 24)}:${two(total % 60)}`;
};

export function initNight() {
  const root = document.querySelector('.night-demo');
  const range = root.querySelector('#night-range');
  const $ = (sel) => root.querySelector(sel);
  const rows = [...root.querySelectorAll('.n-row')].map((el) => ({ el, chip: el.querySelector('.chip'), to: Number(el.dataset.to) }));
  const stopAt = Math.max(...rows.map((r) => r.to)) + GRACE_MIN;
  const doneRule = $('.after li');

  function show() {
    const now = Number(range.value);
    const isHot = now >= HOT.from && now < HOT.to;
    const isOver = now >= stopAt;
    const busy = rows.filter((r) => now < r.to).length;

    rows.forEach(({ el, chip, to }) => {
      const isDone = now >= to;
      el.style.setProperty('--sofar', Math.min(1, now / to));
      el.classList.toggle('is-done', isDone);
      el.classList.toggle('is-hot', isHot && !isDone);
      chip.className = `chip ${isDone ? 'done' : isHot ? 'needs' : 'working'}`;
      chip.textContent = isDone ? 'Done' : isHot ? 'Paused' : 'Working';
    });
    range.style.setProperty('--p', now / NIGHT_MIN);
    range.setAttribute('aria-valuetext', `${clock(now)}, ${busy} working, ${rows.length - busy} done`);
    $('.js-n-head').style.setProperty('--at', now / NIGHT_MIN);
    $('.js-n-time').textContent = clock(now);

    const chip = $('.js-n-chip');
    chip.className = `chip js-n-chip ${isOver ? '' : isHot ? 'needs' : 'night'}`;
    chip.textContent = isOver ? 'Off' : isHot ? 'Paused · hot' : 'On';
    $('.js-n-line').textContent = isOver
      ? `Stopped at ${clock(stopAt)}: the work is done. Your Mac can sleep.`
      : isHot
        ? 'Paused while the Mac cools down'
        : busy
          ? `Keeping ${busy} ${busy === 1 ? 'agent' : 'agents'} going`
          : 'Waiting for agents to finish';
    const battery = Math.round(BATTERY.from - Math.min(now, stopAt) * BATTERY.perMinute);
    $('.js-n-meta').textContent = `Lid closed · Battery ${battery}%`;
    doneRule.classList.toggle('hit', isOver);
  }
  range.addEventListener('input', show);
  show();
}
