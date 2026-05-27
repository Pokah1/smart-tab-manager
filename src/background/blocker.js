import { getSettings, getTempAllows, purgeTempAllows } from '../shared/storage.js';

const BLOCKED_PAGE = chrome.runtime.getURL('src/blocked/blocked.html');

/**
 * Check if a navigation URL should be blocked.
 * Returns true if blocking is active AND the domain is on the blocklist
 * AND there's no active temporary allow.
 */
export async function shouldBlock(url) {
  const settings = await getSettings();
  if (!settings.blockingEnabled || !settings.blocklist.length) return false;

  await purgeTempAllows();
  const tempAllows = await getTempAllows();

  try {
    const hostname = new URL(url).hostname.replace(/^www\./, '');
    if (tempAllows[hostname]) return false;

    return settings.blocklist.some(entry => {
      const clean = entry.replace(/^www\./, '');
      return hostname === clean || hostname.endsWith(`.${clean}`);
    });
  } catch {
    return false;
  }
}

/**
 * Rebuild the declarativeNetRequest dynamic rules from the current blocklist.
 * Called whenever the blocklist changes in settings.
 */
export async function rebuildBlockRules() {
  const settings = await getSettings();

  // Remove all existing dynamic rules
  const existing = await chrome.declarativeNetRequest.getDynamicRules();
  const removeIds = existing.map(r => r.id);

  const addRules = settings.blockingEnabled
    ? settings.blocklist.map((domain, i) => ({
        id: i + 1,
        priority: 1,
        action: {
          type: 'redirect',
          redirect: { url: `${BLOCKED_PAGE}?site=${encodeURIComponent(domain)}` },
        },
        condition: {
          urlFilter: `||${domain}^`,
          resourceTypes: ['main_frame'],
        },
      }))
    : [];

  await chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds: removeIds, addRules });
}
