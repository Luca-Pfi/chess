// Accès au répertoire généré (data/repertoire.js -> window.REPERTOIRE) et index utiles.
import { fenKey, turnOf } from './util.js';

const R = window.REPERTOIRE || { openings: [], puzzles: [] };
export const engineInfo = R.engine;
export const generated = R.generated;
export const openings = R.openings;
export const puzzles = R.puzzles || [];
export const profile = R.profile || null;

export const nodes = new Map();          // id -> node
export const fenIndex = new Map();       // fenKey -> [{ op, node }]
const lineIndex = new Map();             // lineId -> line

for (const op of openings) {
  op.userTurn = op.color === 'white' ? 'w' : 'b';
  const walk = (node, parent, depth) => {
    node.parent = parent; node.op = op; node.ply = depth;
    node.ch = node.ch || [];
    node.isUser = parent ? turnOf(parent.f) === op.userTurn : false;
    nodes.set(node.i, node);
    const k = fenKey(node.f);
    if (!fenIndex.has(k)) fenIndex.set(k, []);
    fenIndex.get(k).push({ op, node });
    node.ch.forEach(c => walk(c, node, depth + 1));
  };
  walk(op.tree, null, 0);
  for (const l of op.lines) { l.op = op; lineIndex.set(l.id, l); }
}

export const getOpening = (id) => openings.find(o => o.id === id);
export const getNode = (id) => nodes.get(id);
export const getLine = (id) => lineIndex.get(id);
export const allLines = () => openings.flatMap(o => o.lines);

/** Chemin racine -> nœud (sans la racine). */
export function pathTo(node) { const p = []; for (let n = node; n && n.parent; n = n.parent) p.unshift(n); return p; }
export function lineNodes(line) { return line.p.map(id => nodes.get(id)); }

/** Nom de variante le plus précis pour un nœud (le plus profond [%name]). */
export function nameOf(node) {
  for (let n = node; n; n = n.parent) if (n.n) return n.n;
  return node.op?.short || '';
}
export function lineName(line) {
  const ns = lineNodes(line);
  for (let i = ns.length - 1; i >= 0; i--) if (ns[i].n) return ns[i].n;
  return line.op.short;
}

/** Positions du répertoire où c'est à l'utilisateur de jouer (avec un coup prévu). */
export function userPositions(opIds) {
  const out = [];
  for (const op of openings) {
    if (opIds && !opIds.includes(op.id)) continue;
    const seen = new Set();
    for (const l of op.lines) for (const id of l.p) {
      const n = nodes.get(id);
      // n est un coup ; la position après n est à l'utilisateur si le coup suivant est un coup utilisateur
      if (n.ch.length && n.ch[0].isUser && !seen.has(n.i)) { seen.add(n.i); out.push(n); }
    }
    // position de départ pour les Blancs
    if (op.color === 'white' && op.tree.ch.length && !seen.has(op.tree.i)) out.push(op.tree);
  }
  return out;
}

/** Infos du répertoire pour une position (toutes ouvertures confondues), éventuellement filtrées par couleur. */
export function lookup(fen, color) {
  const hits = (fenIndex.get(fenKey(fen)) || []).filter(h => !color || h.op.color === color);
  return hits;
}
