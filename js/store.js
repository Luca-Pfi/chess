// Sauvegarde locale (localStorage) : progression, répétition espacée, réglages, parties importées.
const KEY = 'notkaa-openings-v1';
const GAMES_KEY = 'notkaa-games-v1';

const DEFAULT = { settings: { notation: 'fr', comments: true, autoNext: false, boardScale: 1 }, lines: {}, positions: {}, puzzles: {}, cards: {}, engine: {}, log: [] };
let state = load();

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (s) return { ...DEFAULT, ...s, settings: { ...DEFAULT.settings, ...(s.settings || {}) } };
  } catch { /* ignore */ }
  return structuredClone(DEFAULT);
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { console.warn('Sauvegarde impossible', e); } }

export const getSetting = (k) => state.settings[k];
export function setSetting(k, v) { state.settings[k] = v; save(); }

// ---------- répétition espacée (boîtes de Leitner) ----------
const DAY = 86400000;
const INTERVALS = [0, 10 * 60000, DAY, 3 * DAY, 7 * DAY, 16 * DAY, 35 * DAY, 75 * DAY];
export const MAX_BOX = INTERVALS.length - 1;

function bucket(kind) { return state[kind] || (state[kind] = {}); }
export function getItem(kind, id) { return bucket(kind)[id]; }
export function allItems(kind) { return bucket(kind); }

/** Enregistre une réponse. quality : 'ok' (sans faute), 'hard' (avec aide), 'ko' (erreur). */
export function review(kind, id, quality) {
  const b = bucket(kind);
  const it = b[id] || { box: 0, ok: 0, ko: 0 };
  const now = Date.now();
  if (quality === 'ok') { it.box = Math.min(MAX_BOX, (it.box || 0) + 1); it.ok++; }
  else if (quality === 'hard') { it.box = Math.max(1, it.box || 1); it.ok++; }
  else { it.box = 1; it.ko++; }
  it.last = now;
  it.due = now + INTERVALS[it.box];
  b[id] = it;
  state.log.push([now, kind[0], quality === 'ko' ? 0 : 1]);
  if (state.log.length > 2000) state.log = state.log.slice(-2000);
  save();
  return it;
}
export const isDue = (it, now = Date.now()) => !!it && it.due <= now;
export const isMastered = (it) => !!it && it.box >= 3;

export function stats() {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const todayLog = state.log.filter(([t]) => t >= today.getTime());
  return { reviewsToday: todayLog.length, successToday: todayLog.filter(l => l[2]).length, total: state.log.length };
}

export function resetProgress() { state = { ...structuredClone(DEFAULT), settings: state.settings }; save(); }
export function exportProgress() { return JSON.stringify(state); }
export function importProgress(json) { const s = JSON.parse(json); state = { ...DEFAULT, ...s }; save(); }

// ---------- parties chess.com ----------
export function loadGames() { try { return JSON.parse(localStorage.getItem(GAMES_KEY) || 'null'); } catch { return null; } }
export function saveGames(data) {
  try { localStorage.setItem(GAMES_KEY, JSON.stringify(data)); return true; }
  catch (e) { console.warn('Parties non sauvegardées (quota ?)', e); return false; }
}
