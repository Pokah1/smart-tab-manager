import { useState, useEffect } from 'react';
import { formatCountdown } from '../shared/utils.js';

function send(type) { return chrome.runtime.sendMessage({ type }); }

export default function TimerFooter({ timer, onRefresh }) {
  const [countdown, setCountdown] = useState('');

  useEffect(() => {
    if (!timer?.active || timer.paused) { setCountdown(''); return; }
    const tick = () => setCountdown(formatCountdown(timer.endTime - Date.now()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [timer]);

  if (!timer?.active) {
    return (
      <div className="footer">
        <span style={{ fontSize: 12, color: '#aaa' }}>No active focus session</span>
        <button
          className="icon-btn"
          title="Start focus timer"
          onClick={() => send('START_TIMER').then(onRefresh)}
        >
          <svg width="15" height="15" viewBox="0 0 15 15" fill="none" stroke="currentColor" strokeWidth="1.5">
            <circle cx="7.5" cy="7.5" r="6"/>
            <path d="M5.5 5.5l5 2-5 2V5.5z" fill="currentColor" strokeLinejoin="round"/>
          </svg>
        </button>
      </div>
    );
  }

  return (
    <div className="footer">
      <div className={`timer-pill ${timer.phase === 'break' ? 'break' : ''}`}>
        <svg viewBox="0 0 13 13" fill="none" stroke="currentColor" strokeWidth="1.5">
          <circle cx="6.5" cy="6.5" r="5.5"/>
          <path d="M6.5 3.5v3l2 1.5" strokeLinecap="round"/>
        </svg>
        {timer.phase === 'work' ? 'Focus' : 'Break'} — {countdown}
      </div>
      <div className="footer-btns">
        <button
          className="icon-btn"
          title={timer.paused ? 'Resume' : 'Pause'}
          onClick={() => send(timer.paused ? 'RESUME_TIMER' : 'PAUSE_TIMER').then(onRefresh)}
        >
          {timer.paused
            ? <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M4 3.5l7 3.5-7 3.5V3.5z" fill="currentColor"/></svg>
            : <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M5 3v8M9 3v8" strokeLinecap="round"/></svg>
          }
        </button>
        <button className="icon-btn" title="Stop timer" onClick={() => send('STOP_TIMER').then(onRefresh)}>
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
            <rect x="3" y="3" width="8" height="8" rx="1.5" fill="currentColor"/>
          </svg>
        </button>
      </div>
    </div>
  );
}
