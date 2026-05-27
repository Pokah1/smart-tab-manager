import { useState } from 'react';

const COLOR_MAP = {
  blue: '#378ADD', cyan: '#1D9E75', green: '#639922',
  yellow: '#BA7517', orange: '#D85A30', red: '#E24B4A',
  pink: '#D4537E', purple: '#7F77DD', grey: '#888780',
};

export default function GroupCard({ group, onRefresh }) {
  const [open, setOpen] = useState(!group.collapsed);

  async function toggleCollapse() {
    try {
      await chrome.tabGroups.update(group.id, { collapsed: open });
    } catch {}
    setOpen(!open);
  }

  async function closeTab(tabId, e) {
    e.stopPropagation();
    await chrome.tabs.remove(tabId);
    onRefresh();
  }

  async function focusTab(tabId) {
    await chrome.tabs.update(tabId, { active: true });
    window.close();
  }

  const dot = COLOR_MAP[group.color] || '#888780';

  return (
    <div className="group-row">
      <div className="group-header" onClick={toggleCollapse}>
        <span className="group-dot" style={{ background: dot }} />
        <span className="group-name">{group.title || group.domain}</span>
        <span className="count-pill">{group.tabs.length}</span>
        <svg className={`chevron ${open ? 'open' : ''}`} viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M3 5l4 4 4-4" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </div>

      {open && (
        <div className="tab-list">
          {group.tabs.map(tab => (
            <div key={tab.id} className="tab-item" onClick={() => focusTab(tab.id)}>
              {tab.favIconUrl
                ? <img className="favicon" src={tab.favIconUrl} alt="" />
                : <span className="favicon" />
              }
              <span className="tab-title">{tab.title}</span>
              <button
                className="tab-close"
                title="Close tab"
                onClick={e => closeTab(tab.id, e)}
              >
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M2 2l8 8M10 2l-8 8" strokeLinecap="round"/>
                </svg>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
