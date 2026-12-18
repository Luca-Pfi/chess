// Stockfish 19 (version « lite », un seul thread) dans un Web Worker : fonctionne sur GitHub Pages sans configuration.
import { Chess } from '../vendor/chess.js';

const ENGINE_URL = new URL('../vendor/stockfish/stockfish-19-lite-single.js', import.meta.url).href;

class Engine {
  constructor() {
    this.worker = null; this.ready = null; this.listeners = new Set();
    this.searching = false; this.job = 0; this.pending = null;
  }
  _init() {
    if (this.ready) return this.ready;
    this.ready = new Promise((resolve, reject) => {
      try { this.worker = new Worker(ENGINE_URL); }
      catch (e) { reject(e); return; }
      this.worker.onmessage = (e) => { const line = typeof e.data === 'string' ? e.data : String(e.data); this.listeners.forEach(f => f(line)); };
      this.worker.onerror = (e) => reject(e);
      const onReady = (l) => { if (l === 'readyok') { this.listeners.delete(onReady); resolve(); } };
      this.listeners.add(onReady);
      this.send('uci'); this.send('setoption name Hash value 32'); this.send('isready');
    });
    return this.ready;
  }
  send(c) { this.worker.postMessage(c); }

  /** Arrête la recherche en cours et attend « bestmove ». */
  async stop() {
    if (!this.searching) return;
    await new Promise(res => {
      const f = (l) => { if (l.startsWith('bestmove')) { this.listeners.delete(f); res(); } };
      this.listeners.add(f);
      this.send('stop');
    });
    this.searching = false;
  }

  /**
   * Analyse une position. onInfo({ depth, lines:[{ e, pv:[uci], san:[SAN] }] }) est appelé à chaque amélioration.
   * Renvoie une promesse résolue avec le dernier résultat (à la profondeur demandée ou après stop()).
   */
  async analyse(fen, { depth = 18, multipv = 3, movetime, onInfo } = {}) {
    const job = ++this.job;
    await this._init();
    await this.stop();
    if (job !== this.job) return null; // une analyse plus récente a été demandée
    const turn = fen.split(' ')[1];
    const chess = new Chess(fen);
    const lines = [];
    let lastDepth = 0;
    return new Promise(resolve => {
      const f = (l) => {
        if (l.startsWith('info') && l.includes(' pv ') && l.includes(' score ')) {
          const t = l.split(' ');
          const k = (t.includes('multipv') ? +t[t.indexOf('multipv') + 1] : 1) - 1;
          const d = +t[t.indexOf('depth') + 1];
          const si = t.indexOf('score'); const type = t[si + 1]; let v = +t[si + 2];
          if (turn === 'b') v = -v;
          const e = type === 'mate' ? '#' + v : v / 100;
          const pv = t.slice(t.indexOf('pv') + 1);
          lines[k] = { e, pv, san: toSan(chess, pv), depth: d };
          if (k === 0) lastDepth = d;
          if (job === this.job) onInfo?.({ depth: lastDepth, lines: lines.filter(Boolean) });
        } else if (l.startsWith('bestmove')) {
          this.listeners.delete(f);
          this.searching = false;
          resolve({ depth: lastDepth, lines: lines.filter(Boolean), bestmove: l.split(' ')[1] });
        }
      };
      this.listeners.add(f);
      this.searching = true;
      this.send('setoption name MultiPV value ' + multipv);
      this.send('position fen ' + fen);
      this.send(movetime ? `go movetime ${movetime}` : `go depth ${depth}`);
    });
  }
}

function toSan(chess, pv) {
  const c = new Chess(chess.fen()); const out = [];
  for (const u of pv.slice(0, 10)) {
    try { out.push(c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san); } catch { break; }
  }
  return out;
}

export const engine = new Engine();
