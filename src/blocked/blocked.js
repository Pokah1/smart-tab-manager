import { getTimerState, saveTempAllow } from '../shared/storage.js';
import { formatCountdown } from '../shared/utils.js';

const CIRC = 2 * Math.PI * 38;
const domain = new URLSearchParams(location.search).get('site') || 'this site';
document.getElementById('domain').textContent = domain;

let timer = null;

async function init() {
  timer = await getTimerState();

  if (!timer?.active) {
    document.getElementById('copy').textContent = 'This site is on your blocklist. Open settings to manage your blocklist.';
    return;
  }

  document.getElementById('ring-wrap').style.display = 'block';
  document.getElementById('no-timer').style.display  = 'none';

  const isBreak = timer.phase === 'break';
  const arc = document.getElementById('ring-arc');
  arc.style.stroke = isBreak ? '#BA7517' : '#1D9E75';
  document.getElementById('ring-val').className = `ring-val ${isBreak ? 'break-mode' : ''}`;

  tick();
  setInterval(tick, 1000);
}

function tick() {
  if (!timer) return;
  const remaining = Math.max(0, timer.endTime - Date.now());
  const total = (timer.phase === 'work'
    ? getMinutes('workMinutes', 25)
    : getMinutes('breakMinutes', 5)) * 60 * 1000;

  const fraction = total > 0 ? remaining / total : 0;
  document.getElementById('ring-arc').setAttribute('stroke-dashoffset', CIRC * (1 - fraction));
  document.getElementById('ring-val').textContent = formatCountdown(remaining);
}

function getMinutes(key, fallback) {
  try {
    const s = JSON.parse(localStorage.getItem('stm_settings') || '{}');
    return s[key] || fallback;
  } catch { return fallback; }
}

document.getElementById('allow-btn').addEventListener('click', async () => {
  const exp = Date.now() + 5 * 60 * 1000;
  await saveTempAllow(domain, exp);
  // Reload to the site now that it's temporarily allowed
  const prev = document.referrer || `https://${domain}`;
  location.href = prev !== location.href ? prev : `https://${domain}`;
});

init();
