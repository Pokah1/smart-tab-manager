import { normaliseUrl } from '../shared/utils.js';
import { getSettings } from '../shared/storage.js';

/**
 * Returns a map of url → [tabId, tabId, ...] for all duplicate tabs.
 * Only entries with 2+ tabs are included.
 */
export async function findDuplicates() {
  const tabs  = await chrome.tabs.query({ currentWindow: true });
  const urlMap = new Map();

  for (const tab of tabs) {
    if (!tab.url || tab.url.startsWith('chrome://')) continue;
    const key = normaliseUrl(tab.url);
    if (!urlMap.has(key)) urlMap.set(key, []);
    urlMap.get(key).push(tab.id);
  }

  const dupes = new Map();
  for (const [url, ids] of urlMap.entries()) {
    if (ids.length > 1) dupes.set(url, ids);
  }
  return dupes;
}

/** Returns total number of duplicate tab instances (not unique URLs) */
export async function getDupeCount() {
  const dupes = await findDuplicates();
  let count = 0;
  for (const ids of dupes.values()) count += ids.length - 1; // keep 1, flag rest
  return count;
}

/** Close all but the most recently active duplicate for a given URL */
export async function closeDuplicatesForUrl(url) {
  const key  = normaliseUrl(url);
  const tabs = await chrome.tabs.query({ currentWindow: true });
  const matches = tabs
    .filter(t => normaliseUrl(t.url) === key)
    .sort((a, b) => (b.lastAccessed || 0) - (a.lastAccessed || 0));

  const toClose = matches.slice(1).map(t => t.id);
  if (toClose.length) await chrome.tabs.remove(toClose);
  return toClose.length;
}

/** Close ALL duplicates across the window, keeping the most recently active */
export async function closeAllDuplicates() {
  const dupes = await findDuplicates();
  let total = 0;
  for (const url of dupes.keys()) total += await closeDuplicatesForUrl(url);
  return total;
}

/** Update the badge count on the extension icon */
export async function updateDupeBadge() {
  const settings = await getSettings();
  if (!settings.showDupeBadge) {
    await chrome.action.setBadgeText({ text: '' });
    return;
  }
  const count = await getDupeCount();
  await chrome.action.setBadgeText({ text: count > 0 ? String(count) : '' });
  await chrome.action.setBadgeBackgroundColor({ color: '#E24B4A' });
}
