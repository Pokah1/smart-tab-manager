import { createRoot } from 'react-dom/client';
import { useState, useEffect, useCallback } from 'react';
import GroupCard from './GroupCard.jsx';
import TimerFooter from './TimerFooter.jsx';
import './popup.css';

function send(type, payload = {}) {
  return chrome.runtime.sendMessage({ type, ...payload });
}

export default function Popup() {
  const [groups, setGroups]     = useState([]);
  const [dupeCount, setDupeCount] = useState(0);
  const [search, setSearch]     = useState('');
  const [loading, setLoading]   = useState(true);
  const [timer, setTimer]       = useState(null);

  const load = useCallback(async () => {
    const tabs  = await chrome.tabs.query({ currentWindow: true });
    const meta  = (await chrome.storage.local.get('groups'))['groups'] || {};

    // Build group list from live tabs
    const domainMap = new Map();
    for (const tab of tabs) {
      const gId = tab.groupId > 0 ? tab.groupId : null;
      if (!gId) continue;
      if (!domainMap.has(gId)) domainMap.set(gId, []);
      domainMap.get(gId).push(tab);
    }

    // Fetch group info from Chrome
    const chromeGroups = await chrome.tabGroups.query({ windowId: chrome.windows.WINDOW_ID_CURRENT });
    const groupList = chromeGroups.map(g => {
      const gTabs   = domainMap.get(g.id) || [];
      const domain  = Object.keys(meta).find(d => meta[d]?.groupId === g.id) || g.title;
      return { id: g.id, title: g.title, color: g.color, collapsed: g.collapsed, domain, tabs: gTabs };
    });

    // Ungrouped tabs
    const ungrouped = tabs.filter(t => t.groupId === chrome.tabGroups.TAB_GROUP_ID_NONE || t.groupId === -1);

    // Dupe count
    const urlCounts = new Map();
    for (const t of tabs) {
      if (!t.url || t.url.startsWith('chrome://')) continue;
      urlCounts.set(t.url, (urlCounts.get(t.url) || 0) + 1);
    }
    const dupes = [...urlCounts.values()].reduce((sum, n) => sum + Math.max(0, n - 1), 0);

    setGroups(groupList);
    setDupeCount(dupes);
    setLoading(false);

    // Timer state
    const ts = (await chrome.storage.local.get('timer'))['timer'];
    setTimer(ts?.active ? ts : null);
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = search.trim()
    ? groups.map(g => ({
        ...g,
        tabs: g.tabs.filter(t => t.title?.toLowerCase().includes(search.toLowerCase())),
      })).filter(g => g.tabs.length)
    : groups;

  return (
    <>
      <div className="header">
        <div className="header-title">
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
            <rect x="2" y="3" width="7" height="6" rx="1.5"/>
            <rect x="11" y="3" width="7" height="6" rx="1.5"/>
            <rect x="2" y="11" width="7" height="6" rx="1.5"/>
            <rect x="11" y="11" width="7" height="6" rx="1.5"/>
          </svg>
          Tab manager
        </div>
        <div className="header-actions">
          <button className="icon-btn" title="Group all tabs" onClick={() => send('GROUP_ALL').then(load)}>
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M13.5 8A5.5 5.5 0 1 1 8 2.5" strokeLinecap="round"/>
              <path d="M13.5 2.5v3h-3" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
          <button className="icon-btn" title="Settings" onClick={() => chrome.runtime.openOptionsPage()}>
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
              <circle cx="8" cy="8" r="2.5"/>
              <path d="M8 1v1.5M8 13.5V15M1 8h1.5M13.5 8H15M3.1 3.1l1 1M11.9 11.9l1 1M3.1 12.9l1-1M11.9 4.1l1-1"/>
            </svg>
          </button>
        </div>
      </div>

      <div className="search-wrap">
        <input
          className="search-input"
          type="text"
          placeholder="Search tabs…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      {dupeCount > 0 && (
        <div className="dupe-banner">
          <span className="dupe-text">
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
              <rect x="1" y="4" width="10" height="11" rx="1.5"/>
              <path d="M5 4V2.5A1.5 1.5 0 0 1 6.5 1h7A1.5 1.5 0 0 1 15 2.5v9A1.5 1.5 0 0 1 13.5 13H12"/>
            </svg>
            {dupeCount} duplicate {dupeCount === 1 ? 'tab' : 'tabs'} found
          </span>
          <button className="dupe-btn" onClick={() => send('CLOSE_ALL_DUPES').then(load)}>
            Close all
          </button>
        </div>
      )}

      <div className="groups">
        {loading && <div className="empty">Loading tabs…</div>}
        {!loading && filtered.length === 0 && (
          <div className="empty">
            {search ? 'No tabs match your search.' : 'No grouped tabs yet.\nClick refresh to group by domain.'}
          </div>
        )}
        {filtered.map(g => <GroupCard key={g.id} group={g} onRefresh={load} />)}
      </div>

      <TimerFooter timer={timer} onRefresh={load} />
    </>
  );
}

createRoot(document.getElementById('root')).render(<Popup />);
