import { createRoot } from 'react-dom/client';
import { useState, useEffect, useCallback } from 'react';
import GroupCard from './GroupCard.jsx';
import TimerFooter from './TimerFooter.jsx';
import './popup.css';

function send(type) { return chrome.runtime.sendMessage({ type }); }

export default function Popup() {
  const [groups,    setGroups]    = useState([]);
  const [dupeCount, setDupeCount] = useState(0);
  const [search,    setSearch]    = useState('');
  const [loading,   setLoading]   = useState(true);
  const [timer,     setTimer]     = useState(null);

  const load = useCallback(async () => {
    try {
      // 1. Get all tabs in this window
      const tabs = await chrome.tabs.query({ currentWindow: true });

      // 2. Map groupId → [tabs]
      const byGroup = {};
      for (const tab of tabs) {
        const gid = tab.groupId;
        if (!gid || gid === -1) continue;
        if (!byGroup[gid]) byGroup[gid] = [];
        byGroup[gid].push(tab);
      }

      // 3. Fetch Chrome group metadata for groups that have tabs
      const ids = Object.keys(byGroup).map(Number);
      let groupList = [];
      if (ids.length > 0) {
        const chromeGroups = await chrome.tabGroups.query({});
        groupList = chromeGroups
          .filter(g => byGroup[g.id] && byGroup[g.id].length > 0)
          .map(g => ({
            id:        g.id,
            title:     g.title  || g.id.toString(),
            color:     g.color  || 'grey',
            collapsed: g.collapsed,
            tabs:      byGroup[g.id],
          }));
      }

      // 4. Dupe count
      const urlCount = {};
      for (const t of tabs) {
        if (!t.url || t.url.startsWith('chrome://')) continue;
        urlCount[t.url] = (urlCount[t.url] || 0) + 1;
      }
      const dupes = Object.values(urlCount).reduce((s, n) => s + Math.max(0, n - 1), 0);

      setGroups(groupList);
      setDupeCount(dupes);

      // 5. Timer
      const ts = (await chrome.storage.local.get('timer')).timer;
      setTimer(ts?.active ? ts : null);
    } catch (err) {
      console.error('Popup load error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = search.trim()
    ? groups
        .map(g => ({ ...g, tabs: g.tabs.filter(t => t.title?.toLowerCase().includes(search.toLowerCase())) }))
        .filter(g => g.tabs.length > 0)
    : groups;

  return (
    <div className="popup-root">
      {/* Header */}
      <div className="header">
        <div className="header-title">
          <TabIcon />
          Smart Tab Manager
        </div>
        <div className="header-actions">
          <button
            className="icon-btn"
            title="Re-group all tabs now"
            onClick={() => send('GROUP_ALL').then(load)}
          >
            <RefreshIcon />
          </button>
          <button
            className="icon-btn"
            title="Open settings"
            onClick={() => chrome.runtime.openOptionsPage()}
          >
            <SettingsIcon />
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="search-bar">
        <input
          className="search-input"
          type="text"
          placeholder="Search tabs..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      {/* Dupe banner */}
      {dupeCount > 0 && (
        <div className="dupe-banner">
          <span className="dupe-text">
            <CopyIcon />
            {dupeCount} duplicate {dupeCount === 1 ? 'tab' : 'tabs'} open
          </span>
          <button className="dupe-btn" onClick={() => send('CLOSE_ALL_DUPES').then(load)}>
            Close all
          </button>
        </div>
      )}

      {/* Groups */}
      <div className="groups-list">
        {loading && <div className="empty-state">Loading...</div>}

        {!loading && filtered.length === 0 && !search && (
          <div className="empty-state">
            No grouped tabs yet.
            <br />
            <span className="empty-hint">Click the refresh button above to group tabs by domain.</span>
          </div>
        )}

        {!loading && filtered.length === 0 && search && (
          <div className="empty-state">No tabs match &quot;{search}&quot;</div>
        )}

        {filtered.map(g => (
          <GroupCard key={g.id} group={g} onRefresh={load} />
        ))}
      </div>

      {/* Footer timer */}
      <TimerFooter timer={timer} onRefresh={load} />
    </div>
  );
}

// ── Icons (inline SVG, no deps) ───────────────────────────────────────────────
const TabIcon = () => (
  <svg width="17" height="17" viewBox="0 0 17 17" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
    <rect x="1.5" y="1.5" width="6" height="6" rx="1.5"/><rect x="9.5" y="1.5" width="6" height="6" rx="1.5"/>
    <rect x="1.5" y="9.5" width="6" height="6" rx="1.5"/><rect x="9.5" y="9.5" width="6" height="6" rx="1.5"/>
  </svg>
);
const RefreshIcon = () => (
  <svg width="15" height="15" viewBox="0 0 15 15" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
    <path d="M12.5 7.5A5 5 0 1 1 7.5 2.5"/><path d="M12.5 2.5v3h-3"/>
  </svg>
);
const SettingsIcon = () => (
  <svg width="15" height="15" viewBox="0 0 15 15" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
    <circle cx="7.5" cy="7.5" r="2"/><path d="M7.5 1v1.5M7.5 12.5V14M1 7.5h1.5M12.5 7.5H14M2.9 2.9l1 1M11.1 11.1l1 1M2.9 12.1l1-1M11.1 3.9l1-1"/>
  </svg>
);
const CopyIcon = () => (
  <svg width="13" height="13" viewBox="0 0 13 13" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
    <rect x="1" y="4" width="8" height="8" rx="1.5"/><path d="M4.5 4V2.5A1.5 1.5 0 0 1 6 1h5a1.5 1.5 0 0 1 1.5 1.5v7A1.5 1.5 0 0 1 11 11H9.5"/>
  </svg>
);

createRoot(document.getElementById('root')).render(<Popup />);
