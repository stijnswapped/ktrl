// The download buttons: the newest disk image on a Mac, and on a phone a way
// to send this page to your Mac. Without the script they go to GitHub's page
// of the latest release.

const API = 'https://api.github.com/repos/stijnswapped/ktrl/releases/latest';
const CACHE_KEY = 'ktrl-site-latest-v1';
const CACHE_MS = 10 * 60 * 1000;
const TOLD_MS = 2400;
const GITHUB = 'https://github.com/stijnswapped/ktrl/';

function readCache() {
  try {
    const cached = JSON.parse(localStorage.getItem(CACHE_KEY) ?? 'null');
    return cached && Date.now() - cached.at < CACHE_MS ? cached.data : null;
  } catch {
    return null; // private mode, or something else wrote there
  }
}

async function getLatest() {
  const cached = readCache();
  if (cached) return cached;
  const res = await fetch(API, { headers: { Accept: 'application/vnd.github+json' } });
  if (!res.ok) throw new Error(`GitHub answered ${res.status}`);
  const release = await res.json();
  const dmg = release.assets.find((a) => a.name.endsWith('.dmg'));
  const data = { tag: release.tag_name, page: release.html_url, url: dmg?.browser_download_url, size: dmg?.size };
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), data }));
  } catch {
    /* private mode: ask again next time */
  }
  return data;
}

// iPads say they are a Mac, but no Mac has a touch screen.
const isHandheld = () =>
  /iPhone|iPad|iPod|Android/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

function sendToMac(buttons) {
  const canShare = typeof navigator.share === 'function';
  if (!canShare && !navigator.clipboard) return;
  const url = document.querySelector('link[rel="canonical"]').href;
  buttons.forEach((a) => {
    const label = a.querySelector('.js-label');
    const own = 'short' in a.dataset ? 'Get the link' : canShare ? 'Send it to your Mac' : 'Copy the link for your Mac';
    const tell = (text) => {
      label.textContent = text;
      setTimeout(() => (label.textContent = own), TOLD_MS);
    };
    label.textContent = own;
    a.querySelector('.apple')?.remove();
    a.setAttribute('role', 'button');
    a.addEventListener('click', async (e) => {
      e.preventDefault();
      try {
        if (canShare) {
          await navigator.share({ title: 'Ktrl', text: 'Ktrl: run coding agents side by side on your Mac', url });
        } else {
          await navigator.clipboard.writeText(url);
          tell('Link copied');
        }
      } catch (err) {
        if (err.name !== 'AbortError') tell('That didn’t work');
      }
    });
  });
}

export async function initDownload() {
  const buttons = [...document.querySelectorAll('.js-download')];
  const handheld = isHandheld();
  if (handheld) sendToMac(buttons);

  const latest = await getLatest();
  if (!latest.url?.startsWith(GITHUB) || !latest.page?.startsWith(GITHUB)) return;
  if (!handheld) buttons.forEach((a) => (a.href = latest.url));
  document.querySelectorAll('.js-latest-link').forEach((a) => (a.href = latest.page));
  const mb = Math.round(latest.size / 1_000_000);
  document.querySelectorAll('.js-release-line').forEach((line) => {
    line.textContent = `Free. Version ${latest.tag.replace(/^v/, '')}, ${mb} MB. macOS 12 or later, Apple Silicon and Intel.`;
  });
}
