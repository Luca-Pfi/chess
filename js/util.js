// Fonctions utilitaires partagées.
import { getSetting } from './store.js';

export const escapeHtml = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const FR = { K: 'R', Q: 'D', R: 'T', B: 'F', N: 'C' };
/** SAN anglais -> notation choisie (française par défaut). */
export function san(s) {
  if (!s) return '';
  if (getSetting('notation') === 'en') return s;
  return s.replace(/^([KQRBN])/, (_, p) => FR[p]).replace(/=([QRBN])/, (_, p) => '=' + FR[p]).replace(/O-O-O/, '0-0-0').replace(/^O-O/, '0-0');
}
/** Remplace les coups en notation française dans un texte libre si l'utilisateur veut l'anglais. */
export function textNotation(text) {
  if (getSetting('notation') !== 'en') return text;
  const EN = { R: 'K', D: 'Q', T: 'R', F: 'B', C: 'N' };
  return text.replace(/(^|[\s(.…])([RDTFC])([a-h]?[1-8]?x?[a-h][1-8])/g, (m, pre, p, rest) => pre + EN[p] + rest);
}

/** Valeur numérique d'une éval (pions, côté Blancs). Mat = ±100. */
export function evalNum(e) {
  if (typeof e === 'number') return e;
  if (typeof e === 'string' && e.startsWith('#')) { const m = +e.slice(1); return m > 0 ? 100 - m * 0.1 : (m < 0 ? -100 - m * 0.1 : (Object.is(m, -0) || e === '#-0' ? -100 : 100)); }
  return 0;
}
/** Éval formatée : +0,35 / −1,20 / #3 / −#2 */
export function fmtEval(e) {
  if (e === undefined || e === null) return '–';
  if (typeof e === 'string') {
    const m = +e.slice(1);
    if (e === '#0' || e === '#-0') return '#';
    return (m > 0 ? '+#' : '−#') + Math.abs(m);
  }
  const s = Math.abs(e).toFixed(2).replace('.', ',');
  return e > 0.004 ? '+' + s : e < -0.004 ? '−' + s : '0,00';
}
export function evalClass(e) { const v = evalNum(e); return v > 0.3 ? 'pos' : v < -0.3 ? 'neg' : ''; }

/** Petit rendu « markdown » : **gras**, retours à la ligne. */
export function md(text) {
  return escapeHtml(textNotation(text || '')).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
}

export const fenKey = (fen) => fen.split(' ').slice(0, 4).join(' ');
export const turnOf = (fen) => fen.split(' ')[1];
export const colorName = (c) => (c === 'w' || c === 'white') ? 'Blancs' : 'Noirs';

export function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export function weightedPick(items, weightFn) {
  const ws = items.map(weightFn); const total = ws.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < items.length; i++) { r -= ws[i]; if (r <= 0) return items[i]; }
  return items[items.length - 1];
}

/** Liste de coups numérotée à partir d'une liste de SAN, en partant du demi-coup `startPly`. */
export function movesText(sans, startPly = 0) {
  let out = '';
  sans.forEach((s, i) => {
    const ply = startPly + i;
    if (ply % 2 === 0) out += `${ply / 2 + 1}.${san(s)} `;
    else out += (i === 0 ? `${Math.floor(ply / 2) + 1}…` : '') + `${san(s)} `;
  });
  return out.trim();
}
export function nagHtml(q) {
  if (!q) return '';
  const cls = q === '??' ? 'qq' : q === '?' ? 'q' : q === '?!' ? 'qe' : 'e';
  return `<span class="nag nag-${cls}">${q}</span>`;
}
export const sleep = (ms) => new Promise(r => setTimeout(r, ms));
export function uciToMove(uci) { return { from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }; }
export function qs(params) { return Object.entries(params).filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&'); }
