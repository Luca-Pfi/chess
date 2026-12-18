// Parties chess.com : import (API publique), comparaison avec le répertoire, statistiques par position.
import { Chess } from '../vendor/chess.js';
import { lookup, openings } from './data.js';
import { fenKey } from './util.js';

const API = 'https://api.chess.com/pub/player/';
const MAX_PLIES = 40;
const DRAWS = new Set(['agreed', 'repetition', 'stalemate', 'insufficient', '50move', 'timevsinsufficient']);

/** Extrait les coups SAN d'un PGN chess.com (en-têtes, commentaires d'horloge et numéros retirés). */
export function pgnMoves(pgn) {
  const body = pgn.replace(/^\[.*\]\s*$/gm, '').replace(/\{[^}]*\}/g, ' ').replace(/\([^)]*\)/g, ' ').replace(/\$\d+/g, ' ');
  return body.split(/\s+/).filter(t => t && !/^\d+\.+$/.test(t) && !/^(1-0|0-1|1\/2-1\/2|\*)$/.test(t)).map(t => t.replace(/^\d+\.+/, '')).filter(Boolean);
}
function toUcis(sans) {
  const c = new Chess(); const out = [];
  for (const s of sans.slice(0, MAX_PLIES)) { try { const m = c.move(s); out.push(m.from + m.to + (m.promotion || '')); } catch { break; } }
  return out;
}

export async function fetchGames(user, months, onProgress) {
  const u = user.trim().toLowerCase();
  const r = await fetch(API + encodeURIComponent(u) + '/games/archives');
  if (r.status === 404) throw new Error(`Le joueur « ${user} » n'existe pas sur chess.com.`);
  if (!r.ok) throw new Error(`chess.com a répondu ${r.status}.`);
  const { archives = [] } = await r.json();
  const list = archives.slice(-months).reverse();
  const games = [];
  for (let i = 0; i < list.length; i++) {
    onProgress?.(i, list.length);
    const res = await fetch(list[i]);
    if (!res.ok) continue;
    const { games: gs = [] } = await res.json();
    for (const g of gs) {
      if (g.rules !== 'chess' || !g.pgn) continue;
      const white = g.white.username.toLowerCase() === u;
      const me = white ? g.white : g.black; const opp = white ? g.black : g.white;
      const result = me.result === 'win' ? 1 : DRAWS.has(me.result) ? 0.5 : 0;
      const fenTag = g.pgn.match(/\[SetUp "1"\]/);
      if (fenTag) continue; // parties à position de départ personnalisée
      games.push({ url: g.url, c: white ? 'w' : 'b', r: result, tc: g.time_class, t: g.end_time, opp: opp.username, oe: opp.rating, me: me.rating, m: toUcis(pgnMoves(g.pgn)).join(' ') });
    }
  }
  onProgress?.(list.length, list.length);
  games.sort((a, b) => b.t - a.t);
  return { user: u, fetched: Date.now(), months, games };
}

/**
 * Compare chaque partie au répertoire.
 * - deviation : c'était à toi de jouer, la position est dans ton répertoire, et tu as joué autre chose.
 * - novelty   : l'adversaire a joué un coup que ton répertoire ne prévoit pas (op = null : avant même d'entrer dans une ouverture).
 */
export function analyseGames(data, filter = {}) {
  const res = { games: [], byOpening: {}, deviations: new Map(), novelties: new Map() };
  for (const g of data.games) {
    if (filter.tc && filter.tc !== 'all' && g.tc !== filter.tc) continue;
    const color = g.c === 'w' ? 'white' : 'black';
    const ucis = g.m ? g.m.split(' ') : [];
    const chess = new Chess();
    let lastHit = null; let event = null;
    for (let i = 0; i <= ucis.length; i++) {
      const fen = chess.fen();
      const hits = lookup(fen, color);
      if (!hits.length) break;
      lastHit = { hits, fen, ply: i };
      if (i === ucis.length) break;
      const uci = ucis[i];
      const myTurn = (chess.turn() === 'w') === (color === 'white');
      const childUcis = new Set(hits.flatMap(h => h.node.ch.map(c => c.u)));
      if (!childUcis.size) break; // fin de la théorie du répertoire
      let mv; try { mv = chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }); } catch { break; }
      if (!childUcis.has(uci)) {
        const op = singleOpening(hits);
        if (myTurn) {
          const h = hits.find(h => h.node.ch[0]);
          event = { type: 'deviation', fen, ply: i, played: mv.san, playedUci: uci, expected: h?.node.ch[0].s, expectedUci: h?.node.ch[0].u, node: h?.node, op };
        } else {
          event = { type: 'novelty', fen, ply: i, played: mv.san, playedUci: uci, node: hits[0].node, op };
        }
        break;
      }
    }
    const op = lastHit ? (singleOpening(lastHit.hits) || narrow(lastHit.hits, ucis[lastHit.ply])) : null;
    const depth = lastHit ? lastHit.ply : 0;
    const entry = { ...g, depth, op: op?.id || null, event };
    res.games.push(entry);
    const key = op ? op.id : '_outside_' + color;
    const s = res.byOpening[key] || (res.byOpening[key] = { n: 0, w: 0, d: 0, l: 0, depth: 0, dev: 0, nov: 0 });
    s.n++; s.depth += depth; if (g.r === 1) s.w++; else if (g.r === 0.5) s.d++; else s.l++;
    if (event?.type === 'deviation') s.dev++;
    if (event?.type === 'novelty') s.nov++;
    if (event) {
      const map = event.type === 'deviation' ? res.deviations : res.novelties;
      const k = fenKey(event.fen) + '|' + event.playedUci;
      const agg = map.get(k) || { ...event, color, count: 0, score: 0, games: [], moves: ucis.slice(0, event.ply) };
      agg.count++; agg.score += g.r; agg.games.push(g.url);
      map.set(k, agg);
    }
  }
  return res;
}
function singleOpening(hits) { const ids = new Set(hits.map(h => h.op.id)); return ids.size === 1 ? hits[0].op : null; }
function narrow(hits, nextUci) {
  if (!nextUci) return null;
  const hs = hits.filter(h => h.node.ch.some(c => c.u === nextUci));
  return singleOpening(hs);
}

/** Statistiques par position (façon openingtree) : fenKey -> Map(uci -> { san, n, w, d, l }) du point de vue du joueur. */
let posCache = null; let posCacheKey = null;
export function positionStats(data, color) {
  const key = data.fetched + '|' + color;
  if (posCache && posCacheKey === key) return posCache;
  const map = new Map();
  for (const g of data.games) {
    if (color && (g.c === 'w') !== (color === 'white')) continue;
    const c = new Chess();
    for (const uci of (g.m ? g.m.split(' ') : []).slice(0, 30)) {
      const k = fenKey(c.fen());
      let mv; try { mv = c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }); } catch { break; }
      let m = map.get(k); if (!m) map.set(k, m = new Map());
      const s = m.get(uci) || { san: mv.san, n: 0, w: 0, d: 0, l: 0 };
      s.n++; if (g.r === 1) s.w++; else if (g.r === 0.5) s.d++; else s.l++;
      m.set(uci, s);
    }
  }
  posCache = map; posCacheKey = key;
  return map;
}

export const openingLabel = (key) => {
  if (key === '_outside_white') return 'Hors répertoire (Blancs)';
  if (key === '_outside_black') return 'Hors répertoire (Noirs)';
  return openings.find(o => o.id === key)?.name || key;
};
