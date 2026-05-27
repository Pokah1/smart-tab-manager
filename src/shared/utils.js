import { parse } from 'tldts';

/**
 * Extract eTLD+1 from any URL string.
 * Returns null for chrome:// pages, file://, extensions, etc.
 */
export function getDomain(url) {
  if (!url || !url.startsWith('http')) return null;
  try {
    const { domain, publicSuffix } = parse(url);
    if (!domain || !publicSuffix) return null;
    return `${domain}.${publicSuffix}`;
  } catch {
    return null;
  }
}

/** Normalise a URL for duplicate comparison (strip hash, trailing slash) */
export function normaliseUrl(url) {
  try {
    const u = new URL(url);
    u.hash = '';
    return u.href.replace(/\/$/, '');
  } catch {
    return url;
  }
}

/** Format ms countdown as MM:SS */
export function formatCountdown(ms) {
  if (ms <= 0) return '00:00';
  const totalSec = Math.ceil(ms / 1000);
  const m = Math.floor(totalSec / 60).toString().padStart(2, '0');
  const s = (totalSec % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

/** Assign a consistent Chrome tab group color by domain index */
const CHROME_COLORS = ['grey', 'blue', 'red', 'yellow', 'green', 'pink', 'purple', 'cyan', 'orange'];
export function colorForIndex(index) {
  return CHROME_COLORS[index % CHROME_COLORS.length];
}
