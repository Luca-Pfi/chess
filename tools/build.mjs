// Construit data/repertoire.json à partir de repertoire/*.pgn + repertoire/openings.mjs
// - valide chaque coup avec chess.js
// - annote chaque position avec Stockfish (natif) : éval, top 3, ligne principale
// - calcule les symboles (?, ??, ?!) des coups adverses, les lignes d'entraînement et les exercices
//
// Usage : node tools/build.mjs [--no-engine] [--depth 18]
//   STOCKFISH_PATH=/chemin/vers/stockfish pour choisir le moteur.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { Chess } from 'chess.js';
import { parseTree } from './pgn.mjs';
import { OPENINGS } from '../repertoire/openings.mjs';
import { PROFILE } from '../repertoire/profile.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const args = process.argv.slice(2);
const NO_ENGINE = args.includes('--no-engine');
const DEPTH = +(args[args.indexOf('--depth') + 1] || 0) || 18;
const MULTIPV = 3;
const CACHE_FILE = path.join(ROOT, 'tools', 'engine-cache.json');

const warnings = [];
const warn = (msg) => warnings.push(msg);

// ---------- 1. Arbres ----------
const fenKey = (fen) => fen.split(' ').slice(0, 4).join(' ');
let nodeCounter = 0;

function buildTree(op) {
  const text = fs.readFileSync(path.join(ROOT, 'repertoire', op.pgn), 'utf8');
  const raw = parseTree(text);
  const chess = new Chess();
  const root = { id: `${op.id}-0`, san: null, uci: null, fen: chess.fen(), comment: raw.comment, name: raw.name, children: [], ply: 0 };
  const walk = (rawNode, node, fen) => {
    for (const rc of rawNode.children) {
      const c = new Chess(fen);
      let mv;
      try { mv = c.move(rc.san); }
      catch (e) { throw new Error(`[${op.id}] Coup illégal "${rc.san}" après ${pathOf(node)}`); }
      const child = {
        id: `${op.id}-${++nodeCounter}`, san: mv.san, uci: mv.from + mv.to + (mv.promotion || ''),
        fen: c.fen(), comment: rc.comment, name: rc.name, children: [], parent: node, ply: node.ply + 1,
        srcNag: rc.nag || '',
      };
      node.children.push(child);
      walk(rc, child, c.fen());
    }
  };
  walk(raw, root, root.fen);
  return root;
}
function pathOf(node) {
  const sans = [];
  for (let n = node; n && n.san; n = n.parent) sans.unshift(n.san);
  return sans.map((s, i) => (i % 2 === 0 ? `${i / 2 + 1}.` : '') + s).join(' ') || '(départ)';
}
function* allNodes(node) { yield node; for (const c of node.children) yield* allNodes(c); }

// ---------- 2. Moteur ----------
function loadCache() { try { return JSON.parse(fs.readFileSync(CACHE_FILE, 'utf8')); } catch { return {}; } }
function saveCache(cache) { fs.writeFileSync(CACHE_FILE, JSON.stringify(cache)); }

class Engine {
  constructor(bin) {
    this.p = spawn(bin);
    this.buf = ''; this.listeners = [];
    this.p.stdout.on('data', (d) => {
      this.buf += d; let i;
      while ((i = this.buf.indexOf('\n')) >= 0) { const l = this.buf.slice(0, i).trim(); this.buf = this.buf.slice(i + 1); this.listeners.forEach(f => f(l)); }
    });
  }
  send(c) { this.p.stdin.write(c + '\n'); }
  async init() {
    this.send('uci');
    this.send('setoption name Threads value ' + Math.max(1, (await import('node:os')).cpus().length));
    this.send('setoption name Hash value 256');
    this.send('setoption name MultiPV value ' + MULTIPV);
    await this.waitFor('isready', 'readyok');
  }
  waitFor(cmd, token) {
    return new Promise(res => { const f = (l) => { if (l.startsWith(token)) { this.listeners = this.listeners.filter(x => x !== f); res(l); } }; this.listeners.push(f); this.send(cmd); });
  }
  analyse(fen, depth) {
    return new Promise(res => {
      const lines = {};
      const f = (l) => {
        if (l.startsWith('info') && l.includes(' multipv ') && l.includes(' pv ')) {
          const t = l.split(' ');
          const k = +t[t.indexOf('multipv') + 1];
          const si = t.indexOf('score');
          lines[k] = { type: t[si + 1], v: +t[si + 2], pv: t.slice(t.indexOf('pv') + 1, t.indexOf('pv') + 13), depth: +t[t.indexOf('depth') + 1] };
        } else if (l.startsWith('bestmove')) {
          this.listeners = this.listeners.filter(x => x !== f);
          res({ lines: Object.keys(lines).sort().map(k => lines[k]), bestmove: l.split(' ')[1] });
        }
      };
      this.listeners.push(f);
      this.send('position fen ' + fen);
      this.send('go depth ' + depth);
    });
  }
  quit() { this.send('quit'); }
}

// éval côté Blancs : nombre (pions) ou chaîne "#n"
function toWhite(line, turn) {
  if (line.type === 'mate') { const m = turn === 'w' ? line.v : -line.v; return '#' + m; }
  const cp = turn === 'w' ? line.v : -line.v;
  return Math.round(cp) / 100;
}
// valeur numérique comparable (mat = ±100)
export function evalNum(e) {
  if (typeof e === 'number') return e;
  if (typeof e === 'string' && e.startsWith('#')) { const m = +e.slice(1); return m > 0 ? 100 - m * 0.1 : (m < 0 ? -100 - m * 0.1 : 0); }
  return 0;
}

function uciLineToSan(fen, ucis) {
  const c = new Chess(fen); const out = [];
  for (const u of ucis) { try { out.push(c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san); } catch { break; } }
  return out;
}

async function annotate(trees) {
  const cache = loadCache();
  const fens = new Map();
  for (const t of trees) for (const n of allNodes(t.root)) fens.set(fenKey(n.fen), n.fen);
  const todo = [...fens.entries()].filter(([k]) => !cache[k] || cache[k].d < DEPTH);
  if (todo.length && !NO_ENGINE) {
    const bin = process.env.STOCKFISH_PATH || (fs.existsSync('/usr/games/stockfish') ? '/usr/games/stockfish' : 'stockfish');
    const eng = new Engine(bin); await eng.init();
    let done = 0; const t0 = Date.now();
    for (const [k, fen] of todo) {
      const c = new Chess(fen);
      if (c.isGameOver()) { cache[k] = { d: 99, l: [], over: c.isCheckmate() ? 'mate' : 'draw' }; continue; }
      eng.send('ucinewgame');
      const r = await eng.analyse(fen, DEPTH);
      cache[k] = { d: DEPTH, l: r.lines.map(l => ({ e: toWhite(l, c.turn()), pv: l.pv.join(' ') })) };
      if (++done % 25 === 0) { saveCache(cache); process.stdout.write(`  moteur : ${done}/${todo.length} (${((Date.now() - t0) / 1000).toFixed(0)} s)\n`); }
    }
    saveCache(cache); eng.quit();
  } else if (todo.length) {
    console.log(`  (--no-engine) ${todo.length} positions sans analyse`);
  }
  // attache l'analyse à chaque nœud
  for (const t of trees) for (const n of allNodes(t.root)) {
    const a = cache[fenKey(n.fen)];
    if (!a) continue;
    if (a.over) { n.ev = a.over === 'mate' ? (new Chess(n.fen).turn() === 'w' ? '#-0' : '#0') : 0; n.top = []; continue; }
    n.top = a.l.map(l => { const ucis = l.pv.split(' '); const sans = uciLineToSan(n.fen, ucis); return { uci: ucis[0], san: sans[0], e: l.e, pv: sans.slice(0, 8).join(' ') }; });
    n.ev = n.top[0]?.e;
  }
}

// ---------- 3. Qualité des coups, lignes, exercices ----------
function moverSign(node) { return node.parent && new Chess(node.parent.fen).turn() === 'w' ? 1 : -1; }

function qualify(op, root) {
  const userTurn = op.color === 'white' ? 'w' : 'b';
  for (const n of allNodes(root)) {
    if (n.parent) n.user = new Chess(n.parent.fen).turn() === userTurn;
    if (!n.parent || n.parent.ev === undefined || n.ev === undefined) continue;
    const s = moverSign(n);
    const best = evalNum(n.parent.ev) * s;
    const got = evalNum(n.ev) * s;
    const inTop = n.parent.top?.find(t => t.uci === n.uci);
    const val = inTop ? evalNum(inTop.e) * s : got;
    let loss = Math.max(0, best - val);
    if (Math.abs(best) > 50 && Math.abs(val) > 50 && Math.sign(best) === Math.sign(val)) loss = 0; // mat dans les deux cas
    n.loss = Math.round(loss * 100) / 100;
    const isUser = n.user;
    if (!isUser) {
      // symbole pour les coups adverses (seuils un peu plus larges si la position est déjà très déséquilibrée)
      const scale = Math.abs(best) > 3 ? 2 : 1;
      n.q = loss >= 2.5 * scale ? '??' : loss >= 1.0 * scale ? '?' : loss >= 0.5 * scale ? '?!' : '';
      if (inTop && n.parent.top[0].uci === n.uci && n.parent.top.length > 1) {
        const second = evalNum(n.parent.top[1].e) * s;
        if (best - second >= 1.5 && Math.abs(best) < 50) n.q = '!';
      }
    } else {
      n.q = '';
      if (n.parent.children[0] === n && loss >= 0.6) warn(`[${op.id}] Coup du répertoire ${pathOf(n)} perd ${loss.toFixed(2)} (Stockfish : ${n.parent.top[0].san} ${fmt(n.parent.ev)})`);
      if (n.parent.top?.[0]?.uci === n.uci && n.parent.top.length > 1) {
        const second = evalNum(n.parent.top[1].e) * s;
        if (best - second >= 1.5 && Math.abs(best) < 50) n.q = '!';
      }
    }
  }
}
const fmt = (e) => typeof e === 'number' ? (e > 0 ? '+' : '') + e.toFixed(2) : String(e);

function hash(str) { let h = 5381; for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) >>> 0; return h.toString(36); }

function buildLines(op, root) {
  const userTurn = op.color === 'white' ? 'w' : 'b';
  const lines = [];
  const rec = (node, acc, name) => {
    const nm = node.name || name;
    const turn = new Chess(node.fen).turn();
    const next = turn === userTurn ? node.children.slice(0, 1) : node.children;
    if (!next.length) {
      if (acc.length) {
        const ucis = acc.map(n => n.uci).join(' ');
        // une ligne doit contenir au moins un coup de l'utilisateur après le début
        if (acc.some(n => n.user)) lines.push({ id: op.id + '-' + hash(ucis), n: nm || '', p: acc.map(n => n.id) });
      }
      return;
    }
    for (const c of next) rec(c, [...acc, c], nm);
  };
  rec(root, [], root.name || '');
  return lines;
}

function buildPuzzles(op, root) {
  const puzzles = [];
  for (const n of allNodes(root)) {
    if (!n.parent || n.user !== false) continue;
    if (!(n.q === '?' || n.q === '??')) continue;
    if (!n.top?.length) continue;
    const s = -moverSign(n); // signe de l'utilisateur
    const bestUser = evalNum(n.top[0].e) * s;
    if (bestUser < 1.0) continue; // la faute doit rapporter un vrai avantage
    // solution : suit le répertoire tant que les coups de l'utilisateur sont (quasi) les meilleurs
    const sol = []; let cur = n;
    for (let k = 0; k < 3; k++) {
      const um = cur.children[0];
      if (!um) break;
      const top = cur.top?.[0]; if (!top) break;
      const lossOk = um.uci === top.uci || (um.loss !== undefined && um.loss <= 0.3);
      if (!lossOk) break;
      sol.push(um.uci);
      const reply = um.children[0];
      if (!reply || !reply.children.length) break;
      // on ne continue que si la réponse adverse est forcée/naturelle et qu'il reste un coup utilisateur
      sol.push(reply.uci);
      cur = reply;
    }
    if (sol.length % 2 === 0 && sol.length) sol.pop(); // finir sur un coup de l'utilisateur
    if (!sol.length) sol.push(n.top[0].uci);
    puzzles.push({
      id: op.id + '-p' + hash(n.id), o: op.id, node: n.id, fen: n.fen, last: n.uci, sol,
      gain: n.top[0].e, title: n.parent.name || n.name || '',
    });
  }
  return puzzles;
}

// ---------- 4. Sortie ----------
function serialize(node) {
  const o = { i: node.id };
  if (node.san) { o.s = node.san; o.u = node.uci; }
  o.f = node.fen;
  if (node.comment) o.c = node.comment;
  if (node.name) o.n = node.name;
  if (node.ev !== undefined) o.e = node.ev;
  if (node.top?.length) o.t = node.top.map(t => [t.san, t.e, t.pv]);
  if (node.q) o.q = node.q;
  if (node.loss) o.l = node.loss;
  if (node.children.length) o.ch = node.children.map(serialize);
  return o;
}

async function main() {
  console.log('Lecture du répertoire…');
  const trees = OPENINGS.map(op => ({ op, root: buildTree(op) }));
  let nb = 0; for (const t of trees) for (const _ of allNodes(t.root)) nb++;
  console.log(`  ${trees.length} ouvertures, ${nb} positions`);
  await annotate(trees);
  const out = { generated: new Date().toISOString(), engine: NO_ENGINE ? null : `Stockfish (profondeur ${DEPTH}, ${MULTIPV} lignes)`, profile: PROFILE, openings: [], puzzles: [] };
  for (const { op, root } of trees) {
    qualify(op, root);
    const lines = buildLines(op, root);
    const puzzles = buildPuzzles(op, root);
    const { pgn, ...meta } = op;
    out.openings.push({ ...meta, tree: serialize(root), lines });
    out.puzzles.push(...puzzles);
    console.log(`  ${op.name.padEnd(34)} ${String(lines.length).padStart(3)} lignes, ${String(puzzles.length).padStart(2)} exercices`);
  }
  fs.writeFileSync(path.join(ROOT, 'data', 'repertoire.js'), 'window.REPERTOIRE = ' + JSON.stringify(out) + ';\n');
  if (warnings.length) { console.log(`\n${warnings.length} avertissement(s) :`); warnings.forEach(w => console.log('  - ' + w)); }
  console.log(`\nÉcrit data/repertoire.js (${(fs.statSync(path.join(ROOT, 'data', 'repertoire.js')).size / 1024).toFixed(0)} Ko)`);
}
main().catch(e => { console.error(e.message || e); process.exit(1); });
