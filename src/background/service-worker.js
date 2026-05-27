import { groupAllTabs, onTabUpdated } from './grouping.js';
import { updateDupeBadge }           from './duplicates.js';
import { rebuildBlockRules }          from './blocker.js';
import { onAlarmFired }               from './timer.js';
import { getSettings }                from '../shared/storage.js';

// ─── Install / startup ────────────────────────────────────────────────────────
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

// ─── Tab events ───────────────────────────────────────────────────────────────
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.status !== 'complete') return;
  await onTabUpdated(tabId, changeInfo, tab);
  await updateDupeBadge();
});

chrome.tabs.onCreated.addListener(async () => {
  await updateDupeBadge();
});

chrome.tabs.onRemoved.addListener(async () => {
  await updateDupeBadge();
});

// ─── Alarms (Pomodoro timer) ──────────────────────────────────────────────────
chrome.alarms.onAlarm.addListener(onAlarmFired);

// ─── Messages from popup / options ────────────────────────────────────────────
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  handleMessage(msg).then(sendResponse).catch(err => sendResponse({ error: err.message }));
  return true; // keep channel open for async response
});

async function handleMessage(msg) {
  switch (msg.type) {
    case 'GROUP_ALL':      await groupAllTabs();     return { ok: true };
    case 'GET_DUPES':      return (await import('./duplicates.js')).findDuplicates().then(d => ({ dupes: Object.fromEntries(d) }));
    case 'CLOSE_ALL_DUPES': return (await import('./duplicates.js')).closeAllDuplicates().then(n => ({ closed: n }));
    case 'START_TIMER':    return (await import('./timer.js')).startTimer().then(() => ({ ok: true }));
    case 'PAUSE_TIMER':    return (await import('./timer.js')).pauseTimer().then(() => ({ ok: true }));
    case 'RESUME_TIMER':   return (await import('./timer.js')).resumeTimer().then(() => ({ ok: true }));
    case 'STOP_TIMER':     return (await import('./timer.js')).stopTimer().then(() => ({ ok: true }));
    case 'REBUILD_RULES':  await rebuildBlockRules(); return { ok: true };
    default: return { error: `Unknown message type: ${msg.type}` };
  }
}
