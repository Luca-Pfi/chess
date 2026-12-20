// Cherche des pièges : positions du répertoire où c'est à l'adversaire de jouer,
// coups « naturels » (prises, échecs, développement, roque, poussées centrales) qui perdent beaucoup.
// Usage : node tools/trap-miner.mjs <id-ouverture> [profondeur] [perte-min]
import fs from 'node:fs';
import { spawn } from 'node:child_process';
import { Chess } from 'chess.js';
const [,, opId, depthArg = '14', minLossArg = '1.2'] = process.argv;
const DEPTH = +depthArg, MIN_LOSS = +minLossArg;
const js = fs.readFileSync(new URL('../data/repertoire.js', import.meta.url), 'utf8');
const R = JSON.parse(js.slice(js.indexOf('{'), js.lastIndexOf('}') + 1));
const op = R.openings.find(o => o.id === opId);
const userTurn = op.color === 'white' ? 'w' : 'b';
const sf = spawn(process.env.STOCKFISH_PATH || '/usr/games/stockfish');
let buf = '', res = {}, done = null;
sf.stdout.on('data', d => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
  if (l.startsWith('info') && l.includes(' multipv ') && l.includes(' pv ')) { const t = l.split(' '); const k = +t[t.indexOf('multipv') + 1]; const si = t.indexOf('score'); res[k] = { type: t[si + 1], v: +t[si + 2], pv: t.slice(t.indexOf('pv') + 1, t.indexOf('pv') + 6) }; }
  if (l.startsWith('bestmove') && done) { const f = done; done = null; f(); } } });
const send = c => sf.stdin.write(c + '\n');
send('uci'); send('setoption name Threads value 4'); send('setoption name Hash value 256'); send('setoption name MultiPV value 12');
const score = (r, turn) => r.type === 'mate' ? (r.v > 0 ? 50 : -50) : r.v / 100; // côté trait
async function analyse(fen) { res = {}; await new Promise(r => { done = r; send('position fen ' + fen); send('go depth ' + DEPTH); }); return Object.values(res); }
const plausible = (m) => m.captured || m.san.includes('+') || 'NB'.includes(m.piece.toUpperCase()) || m.san.startsWith('O-O') || (m.piece === 'p' && 'cdef'.includes(m.from[0])) || (m.piece === 'q' && m.from !== m.to);
// positions adverses : nœuds du répertoire où c'est à l'adversaire de jouer, jusqu'à 14 demi-coups
const nodes = [];
(function walk(n, ply, path) { const turn = n.f.split(' ')[1]; if (turn !== userTurn && ply <= 14) nodes.push({ n, path }); for (const c of n.ch || []) walk(c, ply + 1, path.concat(c.s)); })(op.tree, 0, []);
const seen = new Set(), out = [];
for (const { n, path } of nodes) {
  const key = n.f.split(' ').slice(0, 4).join(' '); if (seen.has(key)) continue; seen.add(key);
  const lines = await analyse(n.f); if (!lines.length) continue;
  const best = Math.max(...lines.map(l => score(l)));
  const c = new Chess(n.f);
  for (const l of lines) {
    const loss = best - score(l); if (loss < MIN_LOSS) continue;
    const mv = c.move({ from: l.pv[0].slice(0, 2), to: l.pv[0].slice(2, 4), promotion: l.pv[0][4] }); c.undo();
    if (!plausible(mv)) continue;
    if ((n.ch || []).some(ch => ch.s === mv.san)) continue; // déjà dans le répertoire
    const c2 = new Chess(n.f); const sans = []; for (const u of l.pv) { try { sans.push(c2.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san); } catch { break; } }
    out.push({ path: path.join(' '), move: mv.san, loss: +loss.toFixed(2), line: sans.join(' ') });
  }
}
out.sort((a, b) => b.loss - a.loss);
for (const o of out) console.log(`${o.loss.toFixed(2).padStart(6)}  ${o.path} | ${o.move}?  → ${o.line}`);
sf.kill();
