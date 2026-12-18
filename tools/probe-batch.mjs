// node tools/probe-batch.mjs file.txt depth mpv  — one SAN line per row
import { Chess } from 'chess.js';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
const [,, file, depth='18', mpv='3'] = process.argv;
const lines = fs.readFileSync(file,'utf8').split('\n').map(s=>s.trim()).filter(s=>s && !s.startsWith('#'));
const sf = spawn(process.env.STOCKFISH_PATH || '/usr/games/stockfish');
let buf='', res={}, cur=null, resolveFn=null;
sf.stdout.on('data', d => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0,i).trim(); buf = buf.slice(i+1); onLine(l);} });
const send = c => sf.stdin.write(c+'\n');
function onLine(l){
  if (l.startsWith('info') && l.includes(' multipv ') && l.includes(' pv ')) {
    const t=l.split(' '); const k=+t[t.indexOf('multipv')+1]; const si=t.indexOf('score');
    res[k]={type:t[si+1], v:+t[si+2], pv:t.slice(t.indexOf('pv')+1, t.indexOf('pv')+9)};
  }
  if (l.startsWith('bestmove') && resolveFn) { const r=resolveFn; resolveFn=null; r(); }
}
send('uci'); send('setoption name Threads value 4'); send('setoption name Hash value 256'); send(`setoption name MultiPV value ${mpv}`);
for (const line of lines) {
  const g = new Chess();
  try { for (const tok of line.replace(/\d+\.(\.\.)?/g,' ').split(/\s+/).filter(Boolean)) g.move(tok); }
  catch(e) { console.log(`\n### ${line}\n  ILLEGAL: ${e.message}`); continue; }
  res={};
  await new Promise(r => { resolveFn=r; send('ucinewgame'); send(`position fen ${g.fen()}`); send(`go depth ${depth}`); });
  console.log(`\n### ${line}  (${g.turn()==='w'?'W':'B'} to move)`);
  for (const k of Object.keys(res).sort()) {
    const r=res[k]; const c=new Chess(g.fen()); const sans=[];
    for (const u of r.pv) { try { sans.push(c.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]}).san);} catch { break; } }
    let v; if (r.type==='cp'){ v=(g.turn()==='b'?-r.v:r.v)/100; v=(v>0?'+':'')+v.toFixed(2);} else { v='#'+(g.turn()==='b'?-r.v:r.v); }
    console.log(`  ${k}: [${v}] ${sans.join(' ')}`);
  }
}
send('quit'); process.exit(0);
