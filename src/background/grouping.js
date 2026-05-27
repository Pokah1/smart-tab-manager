import { getDomain, colorForIndex } from '../shared/utils.js';
import { getSettings, getGroupMeta, saveGroupMeta } from '../shared/storage.js';

/**
 * Group all tabs in the current window by their eTLD+1 domain.
 * - Tabs with unique domains stay ungrouped.
 * - Existing group metadata (custom name, color) is preserved.
 */
export async function groupAllTabs() {
  const settings  = await getSettings();
  const meta      = await getGroupMeta();
  const tabs      = await chrome.tabs.query({ currentWindow: true });

  // Build domain → [tabId] map
  const domainMap = new Map();
  for (const tab of tabs) {
    if (!settings.includePinned && tab.pinned) continue;
    const domain = getDomain(tab.url);
    if (!domain) continue;
    if (!domainMap.has(domain)) domainMap.set(domain, []);
    domainMap.get(domain).push(tab.id);
  }

  let colorIndex = Object.keys(meta).length;

  for (const [domain, tabIds] of domainMap.entries()) {
    if (tabIds.length < 2) continue; // Only group when 2+ tabs share a domain

    const existing = meta[domain];
    const color    = existing?.color || colorForIndex(colorIndex++);
    const title    = existing?.name  || domain;
    const collapsed = existing?.collapsed ?? false;

    // Create or update the Chrome tab group
    const groupId = await chrome.tabs.group({ tabIds });
    await chrome.tabGroups.update(groupId, { title, color, collapsed });

    // Persist metadata
    meta[domain] = { ...(existing || {}), groupId, color, name: title, collapsed };
  }

  await saveGroupMeta(meta);
}

/** Called when a new tab navigates — add it to its domain group if one exists */
export async function onTabUpdated(tabId, changeInfo, tab) {
  if (changeInfo.status !== 'complete') return;
  const settings = await getSettings();
  if (!settings.autoGroup) return;
  if (!settings.includePinned && tab.pinned) return;

  const domain = getDomain(tab.url);
  if (!domain) return;

  const meta = await getGroupMeta();
  if (!meta[domain]?.groupId) {
    // No existing group for this domain — re-run full grouping to check
    await groupAllTabs();
    return;
  }

  // Add tab to its existing group
  try {
    await chrome.tabs.group({ tabIds: [tabId], groupId: meta[domain].groupId });
  } catch {
    // Group may have been closed — re-group everything
    await groupAllTabs();
  }
}
