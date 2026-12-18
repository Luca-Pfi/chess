// Usage: node tools/probe.mjs "1. e4 d5 2. Nf3" [depth] [multipv]
import { Chess } from 'chess.js';
import { spawn } from 'node:child_process';
const [,, line='', depth='20', mpv='3'] = process.argv;
const g = new Chess();
for (const tok of line.replace(/\d+\.(\.\.)?/g,' ').split(/\s+/).filter(Boolean)) g.move(tok);
const sf = spawn(process.env.STOCKFISH_PATH || '/usr/games/stockfish');
let buf = ''; const res = {};
sf.stdout.on('data', d => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0,i).trim(); buf = buf.slice(i+1); onLine(l);} });
const send = c => sf.stdin.write(c+'\n');
function onLine(l){
  if (l.startsWith('info') && l.includes(' multipv ') && l.includes(' pv ')) {
    const t = l.split(' '); const k = +t[t.indexOf('multipv')+1];
    const si = t.indexOf('score'); res[k] = {type:t[si+1], v:+t[si+2], pv:t.slice(t.indexOf('pv')+1, t.indexOf('pv')+11)};
  }
  if (l.startsWith('bestmove')) {
    const turn = g.turn();
    for (const k of Object.keys(res).sort()) {
      const r = res[k]; const c = new Chess(g.fen()); const sans=[];
      for (const u of r.pv) { try { sans.push(c.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]}).san);} catch { break; } }
      let v = r.type==='cp' ? (r.v/100) : ('#'+r.v); if (r.type==='cp' && turn==='b') v = -v; if (r.type==='mate' && turn==='b') v = '#'+(-r.v);
      console.log(`${k}: [${typeof v==='number'? (v>0?'+':'')+v.toFixed(2):v}] ${sans.join(' ')}`);
    }
    process.exit(0);
  }
}
send('uci'); send('setoption name Threads value 4'); send('setoption name Hash value 256'); send(`setoption name MultiPV value ${mpv}`);
send(`position fen ${g.fen()}`); send(`go depth ${depth}`);
console.log(`FEN ${g.fen()} (${g.turn()==='w'?'Blancs':'Noirs'} au trait)`);
