import { getSettings, getTempAllows, purgeTempAllows } from '../shared/storage.js';

// blocked.html lives in public/ so Vite copies it to dist/ root
const BLOCKED_PAGE = chrome.runtime.getURL('blocked.html');

export async function shouldBlock(url) {
  if (!url || !url.startsWith('http')) return false;
  const settings = await getSettings();
  if (!settings.blockingEnabled || !settings.blocklist.length) return false;

  await purgeTempAllows();
  const tempAllows = await getTempAllows();

  try {
    const hostname = new URL(url).hostname.replace(/^www\./, '');
    if (tempAllows[hostname]) return false;
    return settings.blocklist.some(entry => {
      const clean = entry.replace(/^www\./, '').trim();
      return hostname === clean || hostname.endsWith(`.${clean}`);
    });
  } catch {
    return false;
  }
}

// webNavigation-based blocking — fires before the page loads, reliable on all domains
export function setupBlockingListener() {
  chrome.webNavigation.onBeforeNavigate.addListener(async ({ tabId, url, frameId }) => {
    if (frameId !== 0) return; // main frame only
    if (!url || !url.startsWith('http')) return;
    if (url.startsWith(chrome.runtime.getURL(''))) return; // don't block our own pages

    const blocked = await shouldBlock(url);
    if (blocked) {
      const site = new URL(url).hostname.replace(/^www\./, '');
      chrome.tabs.update(tabId, {
        url: `${BLOCKED_PAGE}?site=${encodeURIComponent(site)}`
      });
    }
  });
}

// Also keep declarativeNetRequest as a secondary layer (belt and suspenders)
export async function rebuildBlockRules() {
  try {
    const settings = await getSettings();
    const existing = await chrome.declarativeNetRequest.getDynamicRules();
    const removeIds = existing.map(r => r.id);

    const addRules = settings.blockingEnabled
      ? settings.blocklist.map((domain, i) => ({
          id: i + 1,
          priority: 1,
          action: {
            type: 'redirect',
            redirect: { url: `${BLOCKED_PAGE}?site=${encodeURIComponent(domain.trim())}` },
          },
          condition: {
            urlFilter: `||${domain.trim()}^`,
            resourceTypes: ['main_frame'],
          },
        }))
      : [];

    await chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds: removeIds, addRules });
  } catch (err) {
    console.error('rebuildBlockRules error:', err);
  }
}
