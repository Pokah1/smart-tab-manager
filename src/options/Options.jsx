import { createRoot } from 'react-dom/client';
import { useState, useEffect, useCallback } from 'react';
import { getSettings, saveSettings, DEFAULT_SETTINGS } from '../shared/storage.js';
import './options.css';

const TABS = ['Grouping', 'Blocklist', 'Focus timer'];

export default function Options() {
  const [tab, setTab]         = useState('Grouping');
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [newDomain, setNewDomain] = useState('');
  const [flash, setFlash]     = useState(false);

  useEffect(() => { getSettings().then(setSettings); }, []);

  const save = useCallback(async (patch) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    await saveSettings(patch);
    chrome.runtime.sendMessage({ type: 'REBUILD_RULES' });
    setFlash(true);
    setTimeout(() => setFlash(false), 1800);
  }, [settings]);

  const Toggle = ({ field }) => (
    <button
      className={`toggle ${settings[field] ? 'on' : ''}`}
      onClick={() => save({ [field]: !settings[field] })}
      aria-label={field}
    />
  );

  function addDomain() {
    const d = newDomain.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*/, '');
    if (!d || settings.blocklist.includes(d)) return;
    save({ blocklist: [...settings.blocklist, d] });
    setNewDomain('');
  }

  function removeDomain(domain) {
    save({ blocklist: settings.blocklist.filter(d => d !== domain) });
  }

  return (
    <div className="outer">
      <div className="page">
        <div className="page-head">
          <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5">
            <circle cx="9" cy="9" r="2.5"/>
            <path d="M9 1v1.5M9 15.5V17M1 9h1.5M15.5 9H17M3.1 3.1l1 1M13.9 13.9l1 1M3.1 14.9l1-1M13.9 4.1l1-1"/>
          </svg>
          Smart Tab Manager — settings
        </div>

        <div className="nav-bar">
          {TABS.map(t => (
            <div key={t} className={`nav-item ${tab === t ? 'on' : ''}`} onClick={() => setTab(t)}>{t}</div>
          ))}
        </div>

        <div className="body">

          {tab === 'Grouping' && <>
            <div className="section-label" style={{marginTop:0}}>Auto-grouping</div>
            {[
              { field: 'autoGroup',      label: 'Group tabs automatically',    sub: 'Groups form as new tabs open' },
              { field: 'includePinned',  label: 'Include pinned tabs',          sub: 'Off by default — pinned tabs stay ungrouped' },
              { field: 'showDupeBadge',  label: 'Show badge on duplicates',     sub: 'Red count badge on extension icon' },
              { field: 'autoCloseDupe',  label: 'Auto-close duplicates',        sub: 'Close old dupe when navigating to same URL' },
            ].map(({ field, label, sub }) => (
              <div key={field} className="opt-row">
                <div><div className="opt-label">{label}</div><div className="opt-sub">{sub}</div></div>
                <Toggle field={field} />
              </div>
            ))}
          </>}

          {tab === 'Blocklist' && <>
            <div className="section-label" style={{marginTop:0}}>Distraction blocking</div>
            <div className="opt-row" style={{marginBottom:14}}>
              <div><div className="opt-label">Enable blocking</div><div className="opt-sub">Redirect blocked sites to focus page</div></div>
              <Toggle field="blockingEnabled" />
            </div>
            <div className="section-label">Blocked domains</div>
            <div className="chips">
              {settings.blocklist.length === 0 && <span style={{fontSize:12,color:'#aaa'}}>No domains blocked yet.</span>}
              {settings.blocklist.map(d => (
                <span key={d} className="chip">
                  {d}
                  <button className="chip-x" onClick={() => removeDomain(d)} aria-label={`Remove ${d}`}>
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <path d="M2 2l8 8M10 2l-8 8" strokeLinecap="round"/>
                    </svg>
                  </button>
                </span>
              ))}
            </div>
            <div className="add-row">
              <input
                type="text"
                placeholder="e.g. twitter.com"
                value={newDomain}
                onChange={e => setNewDomain(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && addDomain()}
              />
              <button className="add-btn" onClick={addDomain}>Add</button>
            </div>
          </>}

          {tab === 'Focus timer' && <>
            <div className="section-label" style={{marginTop:0}}>Pomodoro settings</div>
            {[
              { field: 'workMinutes',  label: 'Work duration',  sub: 'Minutes per focus session', min: 5, max: 60 },
              { field: 'breakMinutes', label: 'Break duration', sub: 'Minutes per break',          min: 1, max: 30 },
            ].map(({ field, label, sub, min, max }) => (
              <div key={field} className="opt-row" style={{flexDirection:'column',alignItems:'flex-start',gap:8}}>
                <div><div className="opt-label">{label}</div><div className="opt-sub">{sub}</div></div>
                <div className="slider-row" style={{width:'100%'}}>
                  <input
                    type="range" min={min} max={max} step="1"
                    value={settings[field]}
                    onChange={e => save({ [field]: Number(e.target.value) })}
                  />
                  <span className="slider-val">{settings[field]}m</span>
                </div>
              </div>
            ))}
            <div className="opt-row" style={{marginTop:6}}>
              <div><div className="opt-label">Desktop notifications</div><div className="opt-sub">Alert on phase changes</div></div>
              <Toggle field="notificationsEnabled" />
            </div>
          </>}
        </div>
      </div>
      <div className={`save-flash ${flash ? 'show' : ''}`}>Settings saved</div>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<Options />);
