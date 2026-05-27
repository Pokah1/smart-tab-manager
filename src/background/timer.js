import { getSettings, getTimerState, saveTimerState, DEFAULT_TIMER } from '../shared/storage.js';
import { rebuildBlockRules } from './blocker.js';

const ALARM_NAME = 'pomodoro';

export async function startTimer() {
  const settings = await getSettings();
  const endTime  = Date.now() + settings.workMinutes * 60 * 1000;

  await saveTimerState({ active: true, phase: 'work', endTime, paused: false });
  chrome.alarms.create(ALARM_NAME, { when: endTime });

  // Enable blocking for focus phase
  await rebuildBlockRules();
  updateBadge('work', endTime);
}

export async function pauseTimer() {
  const state = await getTimerState();
  if (!state.active || state.paused) return;
  chrome.alarms.clear(ALARM_NAME);
  await saveTimerState({ ...state, paused: true, remaining: state.endTime - Date.now() });
  await chrome.action.setBadgeText({ text: '⏸' });
}

export async function resumeTimer() {
  const state = await getTimerState();
  if (!state.active || !state.paused) return;
  const endTime = Date.now() + (state.remaining || 0);
  await saveTimerState({ ...state, paused: false, endTime, remaining: undefined });
  chrome.alarms.create(ALARM_NAME, { when: endTime });
  updateBadge(state.phase, endTime);
}

export async function stopTimer() {
  chrome.alarms.clear(ALARM_NAME);
  await saveTimerState({ ...DEFAULT_TIMER });
  await chrome.action.setBadgeText({ text: '' });

  // Disable blocking
  const settings = await getSettings();
  if (settings.blockingEnabled) {
    const { saveSettings } = await import('../shared/storage.js');
    await saveSettings({ blockingEnabled: false });
    await rebuildBlockRules();
  }
}

/** Called by the alarm — handle phase transition */
export async function onAlarmFired(alarm) {
  if (alarm.name !== ALARM_NAME) return;
  const state    = await getTimerState();
  const settings = await getSettings();

  if (state.phase === 'work') {
    // Switch to break
    const endTime = Date.now() + settings.breakMinutes * 60 * 1000;
    await saveTimerState({ active: true, phase: 'break', endTime, paused: false });
    chrome.alarms.create(ALARM_NAME, { when: endTime });
    notify('Break time!', `${settings.breakMinutes} min break. Blocking paused.`);
    // Pause blocking during break
    const { saveSettings } = await import('../shared/storage.js');
    await saveSettings({ blockingEnabled: false });
    await rebuildBlockRules();
    updateBadge('break', endTime);
  } else {
    // Break ended — back to work
    const endTime = Date.now() + settings.workMinutes * 60 * 1000;
    await saveTimerState({ active: true, phase: 'work', endTime, paused: false });
    chrome.alarms.create(ALARM_NAME, { when: endTime });
    notify('Focus time!', `${settings.workMinutes} min work session started.`);
    const { saveSettings } = await import('../shared/storage.js');
    await saveSettings({ blockingEnabled: true });
    await rebuildBlockRules();
    updateBadge('work', endTime);
  }
}

async function updateBadge(phase, endTime) {
  const mins = Math.ceil((endTime - Date.now()) / 60000);
  await chrome.action.setBadgeText({ text: `${mins}m` });
  await chrome.action.setBadgeBackgroundColor({
    color: phase === 'work' ? '#1D9E75' : '#BA7517',
  });
}

function notify(title, message) {
  chrome.notifications.create({
    type: 'basic',
    iconUrl: '/public/icons/icon48.png',
    title,
    message,
  });
}
