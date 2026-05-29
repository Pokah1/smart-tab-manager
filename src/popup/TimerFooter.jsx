import { useState, useEffect } from 'react';
import PropTypes from 'prop-types';

function send(type) { return chrome.runtime.sendMessage({ type }); }

function fmt(ms) {
  if (ms <= 0) return '00:00';
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s/60).toString().padStart(2,'0')}:${(s%60).toString().padStart(2,'0')}`;
}

export default function TimerFooter({ timer, onRefresh }) {
  const [countdown, setCountdown] = useState('');

  useEffect(() => {
    if (!timer?.active || timer.paused) { setCountdown(''); return; }
    const tick = () => setCountdown(fmt(timer.endTime - Date.now()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [timer]);

  if (!timer?.active) {
    return (
      <div className="footer">
        <span className="footer-hint">No focus session active</span>
        <button
          className="icon-btn"
          title="Start 25-min focus session (blocks distracting sites)"
          onClick={() => send('START_TIMER').then(onRefresh)}
          style={{ color: '#2a7dd4' }}
        >
          <PlayIcon />
        </button>
      </div>
    );
  }

  return (
    <div className="footer">
      <div className={`timer-pill ${timer.phase}`}>
        <ClockIcon />
        {timer.phase === 'work' ? 'Focus' : 'Break'} — {timer.paused ? 'paused' : countdown}
      </div>
      <div className="footer-btns">
        <button
          className="icon-btn"
          title={timer.paused ? 'Resume timer' : 'Pause timer'}
          onClick={() => send(timer.paused ? 'RESUME_TIMER' : 'PAUSE_TIMER').then(onRefresh)}
        >
          {timer.paused ? <PlayIcon /> : <PauseIcon />}
        </button>
        <button className="icon-btn" title="Stop timer" onClick={() => send('STOP_TIMER').then(onRefresh)}>
          <StopIcon />
        </button>
      </div>
    </div>
  );
}

TimerFooter.propTypes = {
  timer: PropTypes.shape({
    active: PropTypes.bool,
    paused: PropTypes.bool,
    endTime: PropTypes.number,
    phase: PropTypes.string,
  }),
  onRefresh: PropTypes.func.isRequired,
};

const PlayIcon  = () => <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><circle cx="7" cy="7" r="6"/><path d="M5.5 5v4l4-2-4-2z" fill="currentColor" stroke="none"/></svg>;
const PauseIcon = () => <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M5 4v6M9 4v6"/></svg>;
const StopIcon  = () => <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="3.5" y="3.5" width="7" height="7" rx="1.5" fill="currentColor"/></svg>;
const ClockIcon = () => <svg width="13" height="13" viewBox="0 0 13 13" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><circle cx="6.5" cy="6.5" r="5.5"/><path d="M6.5 3.5v3l2 1.5"/></svg>;
