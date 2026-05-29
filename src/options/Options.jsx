import { createRoot } from 'react-dom/client';
import { useState, useEffect, useCallback } from 'react';
import { getSettings, saveSettings, DEFAULT_SETTINGS } from '../shared/storage.js';
import './options.css';
import PropTypes from 'prop-types';

const TABS = ['Grouping', 'Blocklist', 'Focus timer'];

export default function Options() {
  const [tab,       setTab]       = useState('Grouping');
  const [settings,  setSettings]  = useState(DEFAULT_SETTINGS);
  const [newDomain, setNewDomain] = useState('');
  const [flash,     setFlash]     = useState(false);
  const [error,     setError]     = useState('');

  useEffect(() => { getSettings().then(setSettings); }, []);

  const save = useCallback(async (patch) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    await saveSettings(patch);
    chrome.runtime.sendMessage({ type: 'REBUILD_RULES' });
    setFlash(true);
    setTimeout(() => setFlash(false), 1800);
  }, [settings]);

  function Toggle({ field }) {
    return (
      <button
        className={`toggle ${settings[field] ? 'on' : 'off'}`}
        onClick={() => save({ [field]: !settings[field] })}
        aria-label={`Toggle ${field}`}
      >
        <span className="toggle-knob" />
      </button>
    );
  }

  Toggle.propTypes = { field: PropTypes.string.isRequired };

  function addDomain() {
    setError('');
    const d = newDomain.trim().toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/\/.*/, '')
      .replace(/^www\./, '');
    if (!d) { setError('Enter a domain name.'); return; }
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(d)) { setError(`"${d}" doesn't look like a valid domain.`); return; }
    if (settings.blocklist.includes(d)) { setError(`"${d}" is already blocked.`); return; }
    save({ blocklist: [...settings.blocklist, d] });
    setNewDomain('');
  }

  function removeDomain(d) { save({ blocklist: settings.blocklist.filter(x => x !== d) }); }

  return (
    <div className="outer">
      <div className="page">
        <div className="page-head">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="#2a7dd4" strokeWidth="1.5" strokeLinecap="round">
            <circle cx="9" cy="9" r="2.5"/><path d="M9 1v1.5M9 15.5V17M1 9h1.5M15.5 9H17M3 3l1 1M14 14l1 1M3 15l1-1M14 4l1-1"/>
          </svg>
          Smart Tab Manager — settings
        </div>

        <div className="nav-bar">
          {TABS.map(t => (
            <button key={t} className={`nav-btn ${tab === t ? 'on' : ''}`} onClick={() => setTab(t)}>{t}</button>
          ))}
        </div>

        <div className="body">

          {/* ── Grouping ── */}
          {tab === 'Grouping' && (
            <>
              <div className="section-label">Tab grouping</div>
              {[
                { field: 'autoGroup',     label: 'Auto-group as tabs open',     sub: 'Tabs are grouped by domain automatically' },
                { field: 'includePinned', label: 'Include pinned tabs',          sub: 'Off by default — pinned tabs stay ungrouped' },
                { field: 'showDupeBadge', label: 'Show duplicate badge on icon', sub: 'Red counter badge when duplicates are open' },
                { field: 'autoCloseDupe', label: 'Auto-close duplicates',        sub: 'Closes the old tab when opening the same URL' },
              ].map(({ field, label, sub }) => (
                <div key={field} className="opt-row">
                  <div className="opt-text">
                    <div className="opt-label">{label}</div>
                    <div className="opt-sub">{sub}</div>
                  </div>
                  <Toggle field={field} />
                </div>
              ))}
            </>
          )}

          {/* ── Blocklist ── */}
          {tab === 'Blocklist' && (
            <>
              <div className="section-label">Distraction blocking</div>

              <div className="opt-row" style={{ marginBottom: 20, background: settings.blockingEnabled ? '#e8f5ee' : undefined }}>
                <div className="opt-text">
                  <div className="opt-label" style={{ color: settings.blockingEnabled ? '#0a5c3a' : undefined }}>
                    {settings.blockingEnabled ? '✓ Blocking is ON' : 'Blocking is OFF'}
                  </div>
                  <div className="opt-sub">
                    {settings.blockingEnabled
                      ? 'Sites below are being redirected to the focus page'
                      : 'Toggle this on to start blocking the sites below'}
                  </div>
                </div>
                <Toggle field="blockingEnabled" />
              </div>

              <div className="section-label">Blocked domains</div>
              {settings.blocklist.length === 0 && (
                <p className="empty-msg">No domains added yet. Add one below.</p>
              )}
              <div className="chips">
                {settings.blocklist.map(d => (
                  <span key={d} className="chip">
                    {d}
                    <button className="chip-x" onClick={() => removeDomain(d)} aria-label={`Remove ${d}`}>
                      <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                        <path d="M1.5 1.5l7 7M8.5 1.5l-7 7"/>
                      </svg>
                    </button>
                  </span>
                ))}
              </div>
              <div className="add-row">
                <input
                  type="text"
                  placeholder="e.g. twitter.com or youtube.com"
                  value={newDomain}
                  onChange={e => setNewDomain(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && addDomain()}
                />
                <button className="add-btn" onClick={addDomain}>Add</button>
              </div>
              {error && <p className="error-msg">{error}</p>}
              <p className="hint-msg">
                After adding a domain, make sure &quot;Blocking is ON&quot; above is enabled.
                Then open a new tab and visit the site — you will be redirected.
              </p>
            </>
          )}

          {/* ── Focus timer ── */}
          {tab === 'Focus timer' && (
            <>
              <div className="section-label">What the Pomodoro timer does</div>
              <div className="info-box">
                <p>Press <strong>▶</strong> in the popup to start a focus session.</p>
                <p>During the <strong>work phase</strong>, distracting sites are blocked automatically.</p>
                <p>After the work phase ends, a <strong>break</strong> starts and blocking is paused.</p>
                <p>You get a desktop notification when each phase changes.</p>
              </div>

              <div className="section-label" style={{ marginTop: 16 }}>Timer durations</div>
              {[
                { field: 'workMinutes',  label: 'Work session length', min: 5,  max: 60 },
                { field: 'breakMinutes', label: 'Break length',         min: 1,  max: 30 },
              ].map(({ field, label, min, max }) => (
                <div key={field} className="opt-row slider-row">
                  <div className="opt-text">
                    <div className="opt-label">{label}</div>
                  </div>
                  <div className="slider-wrap">
                    <input type="range" min={min} max={max} step="1"
                      value={settings[field]}
                      onChange={e => save({ [field]: Number(e.target.value) })}
                    />
                    <span className="slider-val">{settings[field]}m</span>
                  </div>
                </div>
              ))}
              <div className="opt-row">
                <div className="opt-text">
                  <div className="opt-label">Desktop notifications</div>
                  <div className="opt-sub">Alert when work/break phase changes</div>
                </div>
                <Toggle field="notificationsEnabled" />
              </div>
            </>
          )}
        </div>
      </div>
      {flash && <div className="save-toast">Saved</div>}
    </div>
  );
}

createRoot(document.getElementById('root')).render(<Options />);
