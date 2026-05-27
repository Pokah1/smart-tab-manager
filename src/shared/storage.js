// ─── Keys ────────────────────────────────────────────────────────────────────
const KEYS = {
  SETTINGS:   'settings',
  GROUPS:     'groups',
  TIMER:      'timer',
  TEMP_ALLOW: 'tempAllow',
};

// ─── Defaults ─────────────────────────────────────────────────────────────────
export const DEFAULT_SETTINGS = {
  autoGroup:            true,
  groupOnDemand:        false,
  includePinned:        false,
  showDupeBadge:        true,
  autoCloseDupe:        false,
  blocklist:            [],
  blockingEnabled:      false,
  workMinutes:          25,
  breakMinutes:         5,
  notificationsEnabled: true,
};

// ─── Settings (synced across devices) ─────────────────────────────────────────
export async function getSettings() {
  const r = await chrome.storage.sync.get(KEYS.SETTINGS);
  return { ...DEFAULT_SETTINGS, ...(r[KEYS.SETTINGS] || {}) };
}
export async function saveSettings(patch) {
  const cur = await getSettings();
  await chrome.storage.sync.set({ [KEYS.SETTINGS]: { ...cur, ...patch } });
}

// ─── Group metadata (local — collapse state, custom names, colors) ─────────────
export async function getGroupMeta() {
  const r = await chrome.storage.local.get(KEYS.GROUPS);
  return r[KEYS.GROUPS] || {};
}
export async function saveGroupMeta(meta) {
  await chrome.storage.local.set({ [KEYS.GROUPS]: meta });
}

// ─── Timer state (local) ──────────────────────────────────────────────────────
export const DEFAULT_TIMER = { active: false, phase: 'work', endTime: null, paused: false };
export async function getTimerState() {
  const r = await chrome.storage.local.get(KEYS.TIMER);
  return r[KEYS.TIMER] || { ...DEFAULT_TIMER };
}
export async function saveTimerState(state) {
  await chrome.storage.local.set({ [KEYS.TIMER]: state });
}

// ─── Temporary allow-list (local) ─────────────────────────────────────────────
export async function getTempAllows() {
  const r = await chrome.storage.local.get(KEYS.TEMP_ALLOW);
  return r[KEYS.TEMP_ALLOW] || {};
}
export async function saveTempAllow(domain, expiresAt) {
  const cur = await getTempAllows();
  cur[domain] = expiresAt;
  await chrome.storage.local.set({ [KEYS.TEMP_ALLOW]: cur });
}
export async function purgeTempAllows() {
  const now = Date.now();
  const cur = await getTempAllows();
  const pruned = Object.fromEntries(Object.entries(cur).filter(([, exp]) => exp > now));
  await chrome.storage.local.set({ [KEYS.TEMP_ALLOW]: pruned });
}
