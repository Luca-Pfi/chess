// Échiquier interactif : chessground (affichage) + chess.js (règles).
import { Chessground } from '../vendor/chessground.min.js';
import { Chess, SQUARES } from '../vendor/chess.js';

export { Chess };

export function legalDests(chess) {
  const dests = new Map();
  for (const s of SQUARES) {
    const ms = chess.moves({ square: s, verbose: true });
    if (ms.length) dests.set(s, ms.map(m => m.to));
  }
  return dests;
}

/**
 * Échiquier réutilisable.
 * options : orientation ('white'|'black'), movable ('both'|'white'|'black'|'none'|'turn'), onMove(move, chess)
 */
export class BoardView {
  constructor(el, opts = {}) {
    this.el = el;
    this.opts = { orientation: 'white', movable: 'turn', ...opts };
    this.chess = new Chess();
    this.cg = Chessground(el, {
      orientation: this.opts.orientation,
      coordinates: true,
      animation: { enabled: true, duration: 180 },
      highlight: { lastMove: true, check: true },
      movable: { free: false, showDests: true, rookCastle: false, events: { after: (o, d) => this._onUserMove(o, d) } },
      draggable: { showGhost: true },
      premovable: { enabled: false },
      drawable: { enabled: true, visible: true, defaultSnapToValidMove: true },
    });
    this._ro = new ResizeObserver(() => this.cg.redrawAll());
    this._ro.observe(el);
    this.setFen(this.chess.fen());
  }

  get fen() { return this.chess.fen(); }
  get turnColor() { return this.chess.turn() === 'w' ? 'white' : 'black'; }

  _movableColor() {
    const m = this.opts.movable;
    if (m === 'none') return undefined;
    if (m === 'turn') return this.turnColor;
    if (m === 'both') return 'both';
    return m;
  }

  /** Affiche une position. lastMove : uci (ex. "e2e4") ou [from, to]. */
  setFen(fen, lastMove) {
    this.chess.load(fen);
    this._sync(lastMove);
  }
  _sync(lastMove) {
    const lm = typeof lastMove === 'string' ? [lastMove.slice(0, 2), lastMove.slice(2, 4)] : lastMove;
    const color = this._movableColor();
    this.cg.set({
      fen: this.chess.fen(),
      turnColor: this.turnColor,
      lastMove: lm || undefined,
      check: this.chess.inCheck() ? this.turnColor : false,
      movable: { color, dests: color ? legalDests(this.chess) : new Map() },
    });
    this.cg.setAutoShapes([]);
  }

  setMovable(m) { this.opts.movable = m; this._sync(this.cg.state.lastMove); }
  setOrientation(o) { this.opts.orientation = o; this.cg.set({ orientation: o }); }
  flip() { this.setOrientation(this.opts.orientation === 'white' ? 'black' : 'white'); }

  /** Joue un coup (uci ou objet) par programme. Renvoie le coup chess.js ou null. */
  play(move) {
    const mv = typeof move === 'string' ? { from: move.slice(0, 2), to: move.slice(2, 4), promotion: move[4] || 'q' } : move;
    let res;
    try { res = this.chess.move(mv); } catch { return null; }
    this._sync([res.from, res.to]);
    return res;
  }

  _onUserMove(orig, dest) {
    const piece = this.chess.get(orig);
    const promotion = piece && piece.type === 'p' && (dest[1] === '8' || dest[1] === '1') ? 'q' : undefined;
    let res;
    try { res = this.chess.move({ from: orig, to: dest, promotion }); }
    catch { this._sync(); return; }
    this._sync([res.from, res.to]);
    this.opts.onMove?.(res, this);
  }

  /** Flèches/cercles : [{ orig, dest, brush }] ; brushes : green, red, blue, yellow, paleBlue, paleGreen. */
  setShapes(shapes) { this.cg.setAutoShapes(shapes || []); }
  arrow(uci, brush = 'green') { return { orig: uci.slice(0, 2), dest: uci.slice(2, 4), brush }; }

  flash(kind) {
    this.el.classList.remove('flash-ok', 'flash-ko');
    void this.el.offsetWidth;
    this.el.classList.add(kind === 'ok' ? 'flash-ok' : 'flash-ko');
    clearTimeout(this._ft);
    this._ft = setTimeout(() => this.el.classList.remove('flash-ok', 'flash-ko'), 700);
  }

  destroy() { this._ro.disconnect(); this.cg.destroy(); }
}
