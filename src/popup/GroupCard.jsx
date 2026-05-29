import { useState } from 'react';
import PropTypes from 'prop-types';

const COLOR_HEX = {
  blue: '#378ADD', cyan: '#1D9E75', green: '#639922',
  yellow: '#BA7517', orange: '#D85A30', red: '#E24B4A',
  pink: '#D4537E', purple: '#7F77DD', grey: '#888780',
};

export default function GroupCard({ group, onRefresh }) {
  const [open, setOpen] = useState(true); // start expanded so users see their tabs

  async function toggle() {
    const next = !open;
    setOpen(next);
    try {
      await chrome.tabGroups.update(group.id, { collapsed: !next });
    } catch (error) {
      // Ignore failures when the tab group update is not available.
      console.debug('Group toggle failed', error);
    }
  }

  async function closeTab(tabId, e) {
    e.stopPropagation();
    await chrome.tabs.remove(tabId);
    onRefresh();
  }

  async function focusTab(tabId) {
    await chrome.tabs.update(tabId, { active: true });
    const tab = await chrome.tabs.get(tabId);
    await chrome.windows.update(tab.windowId, { focused: true });
    window.close(); // close popup after switching
  }

  const dot = COLOR_HEX[group.color] || '#888780';

  return (
    <div className="group-block">
      {/* Group header row — click to collapse/expand */}
      <div className="group-header" onClick={toggle} role="button" tabIndex={0}
        onKeyDown={e => e.key === 'Enter' && toggle()}>
        <span className="g-dot" style={{ background: dot }} />
        <span className="g-name">{group.title}</span>
        <span className="g-count">{group.tabs.length}</span>
        <svg
          className="g-chevron"
          style={{ transform: open ? 'rotate(180deg)' : 'rotate(0deg)' }}
          width="13" height="13" viewBox="0 0 13 13"
          fill="none" stroke="#999" strokeWidth="1.5" strokeLinecap="round"
        >
          <path d="M2.5 4.5l4 4 4-4"/>
        </svg>
      </div>

      {/* Tab list — only rendered when open */}
      {open && (
        <div className="tab-list">
          {group.tabs.map(tab => (
            <div key={tab.id} className="tab-row" onClick={() => focusTab(tab.id)}>
              {tab.favIconUrl
                ? <img className="t-favicon" src={tab.favIconUrl} alt="" />
                : <span className="t-favicon t-favicon-fallback" />
              }
              <span className="t-title">{tab.title || 'Untitled'}</span>
              <button
                className="t-close"
                title="Close this tab"
                onClick={e => closeTab(tab.id, e)}
                tabIndex={-1}
              >
                <svg width="11" height="11" viewBox="0 0 11 11" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                  <path d="M1.5 1.5l8 8M9.5 1.5l-8 8"/>
                </svg>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

GroupCard.propTypes = {
  group: PropTypes.shape({
    id: PropTypes.number.isRequired,
    color: PropTypes.string,
    title: PropTypes.string,
    tabs: PropTypes.arrayOf(PropTypes.shape({
      id: PropTypes.number.isRequired,
      favIconUrl: PropTypes.string,
      title: PropTypes.string,
      windowId: PropTypes.number,
    })).isRequired,
  }).isRequired,
  onRefresh: PropTypes.func.isRequired,
};
