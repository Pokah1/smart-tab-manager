import { groupAllTabs, onTabUpdated }  from './grouping.js';
import { updateDupeBadge }             from './duplicates.js';
import { rebuildBlockRules, setupBlockingListener } from './blocker.js';
import { onAlarmFired }                from './timer.js';

// ── Boot ──────────────────────────────────────────────────────────────────────
chrome.runtime.onInstalled.addListener(async () => {
  await rebuildBlockRules();
  await groupAllTabs();
  await updateDupeBadge();
});

chrome.runtime.onStartup.addListener(async () => {
  await rebuildBlockRules();
  await groupAllTabs();
  await updateDupeBadge();
});

// Set up the webNavigation-based blocker immediately (runs every SW activation)
setupBlockingListener();

// ── Tab events ────────────────────────────────────────────────────────────────
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.status !== 'complete') return;
  await onTabUpdated(tabId, changeInfo, tab);
  await updateDupeBadge();
});

chrome.tabs.onRemoved.addListener(async () => {
  await updateDupeBadge();
});

// ── Alarms ────────────────────────────────────────────────────────────────────
chrome.alarms.onAlarm.addListener(onAlarmFired);

// ── Messages from popup / options ─────────────────────────────────────────────
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  handle(msg).then(sendResponse).catch(err => sendResponse({ error: err.message }));
  return true;
});

async function handle(msg) {
  const dup  = () => import('./duplicates.js');
  const tmr  = () => import('./timer.js');
  switch (msg.type) {
    case 'GROUP_ALL':       await groupAllTabs();                               return { ok: true };
    case 'CLOSE_ALL_DUPES': return (await dup()).closeAllDuplicates().then(n => ({ closed: n }));
    case 'START_TIMER':     return (await tmr()).startTimer().then(() => ({ ok: true }));
    case 'PAUSE_TIMER':     return (await tmr()).pauseTimer().then(() => ({ ok: true }));
    case 'RESUME_TIMER':    return (await tmr()).resumeTimer().then(() => ({ ok: true }));
    case 'STOP_TIMER':      return (await tmr()).stopTimer().then(() => ({ ok: true }));
    case 'REBUILD_RULES':   await rebuildBlockRules();                          return { ok: true };
    default: return { error: `Unknown: ${msg.type}` };
  }
}
