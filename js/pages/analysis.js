// Échiquier d'analyse : Stockfish en direct, répertoire, et statistiques de tes parties dans la position.
import { BoardView, Chess } from '../board.js';
import { engine } from '../engine.js';
import { lookup, nameOf } from '../data.js';
import { loadGames } from '../store.js';
import { positionStats } from '../games-data.js';
import { escapeHtml, md, san, fmtEval, evalNum, evalClass, movesText, nagHtml, fenKey, qs } from '../util.js';

let board = null; let keyHandler = null; let alive = 0;
export function destroy() { alive++; board?.destroy(); board = null; engine.stop(); if (keyHandler) document.removeEventListener('keydown', keyHandler); keyHandler = null; }

export function render(app, { params }) {
  const token = ++alive;
  app.innerHTML = `
  <div class="board-layout analysis">
    <div class="board-col">
      <div class="board-wrap"><div class="evalbar" id="evalbar"><div class="fill" style="height:50%"></div><div class="val" id="evalval"></div></div><div class="board" id="board"></div></div>
      <div class="board-tools">
        <div class="btn-row">
          <button class="btn icon" data-act="start" title="Début">⏮</button>
          <button class="btn icon" data-act="prev" title="Précédent (←)">◀</button>
          <button class="btn icon" data-act="next" title="Suivant (→)">▶</button>
          <button class="btn icon" data-act="end" title="Fin">⏭</button>
        </div>
        <div class="btn-row">
          <button class="btn icon" data-act="flip" title="Retourner">⟲</button>
          <button class="btn" data-act="reset">Nouvelle partie</button>
        </div>
      </div>
      <div class="panel" style="margin-top:.8rem"><div class="history-moves" id="movelist"></div></div>
    </div>
    <div>
      <div class="panel engine-box" id="engine-panel">
        <div class="btn-row" style="justify-content:space-between;align-items:center">
          <h3 style="margin:0">Stockfish 19 <span class="muted small" id="depth"></span></h3>
          <label class="chip on"><input type="checkbox" id="engine-on" checked> Moteur</label>
        </div>
        <div id="engine-lines" style="margin-top:.5rem"><p class="muted small">Chargement du moteur…</p></div>
      </div>
      <div class="panel" id="rep-panel"></div>
      <div class="panel" id="games-panel"></div>
      <div class="panel">
        <h3>Position</h3>
        <div class="btn-row" style="margin-bottom:.5rem"><button class="btn small" id="copy-fen">Copier la FEN</button><button class="btn small" id="copy-pgn">Copier le PGN</button></div>
        <textarea id="import-text" placeholder="Colle une FEN ou un PGN ici…"></textarea>
        <div class="btn-row" style="margin-top:.5rem"><button class="btn small" id="load">Charger</button><span class="small muted" id="load-msg"></span></div>
      </div>
    </div>
  </div>`;

  // ---- état : liste linéaire de coups à partir d'une position de départ
  let startFen = new Chess().fen();
  let history = []; // [{ san, uci, fen }]
  let cursor = 0;   // nombre de coups joués affichés
  let orientation = params.o === 'black' ? 'black' : 'white';
  const games = loadGames();

  if (params.fen) { try { new Chess(params.fen); startFen = params.fen; } catch { /* ignore */ } }
  if (params.moves) {
    const c = new Chess(startFen);
    for (const u of params.moves.split(/[\s,]+/).filter(Boolean)) {
      try { const m = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); history.push({ san: m.san, uci: m.from + m.to + (m.promotion || ''), fen: c.fen() }); } catch { break; }
    }
    cursor = history.length;
  }

  board = new BoardView(app.querySelector('#board'), {
    orientation, movable: 'turn',
    onMove: (mv) => {
      history = history.slice(0, cursor);
      history.push({ san: mv.san, uci: mv.from + mv.to + (mv.promotion || ''), fen: board.fen });
      cursor = history.length;
      update();
    },
  });

  const fenNow = () => (cursor ? history[cursor - 1].fen : startFen);
  const startPly = () => { const f = startFen.split(' '); return (+f[5] - 1) * 2 + (f[1] === 'b' ? 1 : 0); };

  function update() {
    const fen = fenNow();
    board.setFen(fen, cursor ? history[cursor - 1].uci : undefined);
    renderMoves();
    renderRepertoire(fen);
    renderGames(fen);
    analyse(fen);
  }

  function renderMoves() {
    const el = app.querySelector('#movelist');
    const sp = startPly();
    if (!history.length) { el.innerHTML = '<span class="muted">Joue des coups sur l\'échiquier, ou colle une FEN/un PGN ci-dessous.</span>'; return; }
    el.innerHTML = history.map((h, i) => {
      const ply = sp + i;
      const num = ply % 2 === 0 ? `${ply / 2 + 1}.` : (i === 0 ? `${Math.floor(ply / 2) + 1}…` : '');
      return `${num}<span class="mv ${i + 1 === cursor ? 'cur' : ''}" data-i="${i + 1}" style="cursor:pointer;padding:0 .2rem;border-radius:3px;${i + 1 === cursor ? 'background:var(--accent);color:#10140b' : ''}">${escapeHtml(san(h.san))}</span>`;
    }).join(' ');
    el.querySelectorAll('[data-i]').forEach(s => s.addEventListener('click', () => { cursor = +s.dataset.i; update(); }));
  }

  // ---- répertoire
  let repShapes = [];
  function renderRepertoire(fen) {
    const el = app.querySelector('#rep-panel');
    const hits = lookup(fen);
    repShapes = [];
    if (!hits.length) {
      // dernière position connue du répertoire dans l'historique
      let k = cursor; let lastHits = [];
      while (k > 0 && !lastHits.length) { k--; lastHits = lookup(k ? history[k - 1].fen : startFen); }
      el.innerHTML = `<h3>📘 Répertoire</h3><p class="muted" style="margin:0">Position hors de ton répertoire.${lastHits.length && k < cursor ? ` Tu en es sorti au coup <b>${escapeHtml(movesText([history[k].san], startPly() + k))}</b>${lastHits[0] ? ` (${escapeHtml(lastHits[0].op.short)})` : ''}.` : ''}</p>`;
      return;
    }
    // regroupe par couleur (une même position peut appartenir à plusieurs ouvertures, ex. après 1.e4)
    const byColor = {};
    for (const h of hits) (byColor[h.op.color] ||= []).push(h);
    const parts = Object.entries(byColor).map(([color, hs]) => {
      const userTurn = color === 'white' ? 'w' : 'b';
      const userToMove = fen.split(' ')[1] === userTurn;
      const main = hs.find(h => h.node.c) || hs[0];
      const ops = [...new Map(hs.map(h => [h.op.id, h])).values()];
      let html = `<div style="margin-bottom:.7rem"><div><span class="tag ${color}">${color === 'white' ? 'Blancs' : 'Noirs'}</span> ${ops.map(h => `<a href="#/ouverture/${h.op.id}?tab=explorer&node=${h.node.i}"><b>${escapeHtml(h.op.short)}</b></a>`).join(' · ')}${ops.length === 1 ? ` <span class="muted small">· ${escapeHtml(nameOf(main.node))}</span>` : ''}</div>`;
      if (main.node.c && ops.length === 1) html += `<p class="small" style="margin:.3rem 0">${md(main.node.c)}</p>`;
      const children = [...new Map(hs.flatMap(h => h.node.ch).map(c => [c.u, c])).values()];
      if (children.length) {
        if (userToMove) {
          const mains = [...new Map(hs.filter(h => h.node.ch[0]).map(h => [h.node.ch[0].u, h.node.ch[0]])).values()];
          const others = children.filter(c => !mains.some(m => m.u === c.u));
          html += `<div class="small">Ton coup : ${mains.map(m => `<b style="color:var(--accent-2)">${escapeHtml(san(m.s))}</b>`).join(' / ')}${others.length ? ` <span class="muted">(aussi : ${others.map(c => escapeHtml(san(c.s))).join(', ')})</span>` : ''}</div>`;
          mains.forEach(m => repShapes.push(board.arrow(m.u, 'green')));
        } else {
          const opsOf = (c) => [...new Set(hs.flatMap(h => h.node.ch).filter(x => x.u === c.u).map(x => x.op.short))];
          html += `<div class="small">Réponses prévues : ${children.map(c => `<b>${escapeHtml(san(c.s))}</b>${nagHtml(c.q)}${ops.length > 1 ? ` <span class="muted">(${escapeHtml(opsOf(c).join(', '))})</span>` : ''}`).join(' · ')}</div>`;
        }
      } else html += '<div class="small muted">Fin de la théorie du répertoire : à toi de jouer avec le plan !</div>';
      return html + '</div>';
    });
    el.innerHTML = `<h3>📘 Répertoire</h3>${parts.join('')}`;
  }

  // ---- mes parties dans cette position
  function renderGames(fen) {
    const el = app.querySelector('#games-panel');
    if (!games?.games?.length) { el.innerHTML = `<h3>📊 Mes parties</h3><p class="small muted" style="margin:0">Importe tes parties dans <a href="#/parties">Mes parties</a> pour voir ici les coups que tu joues (et que tes adversaires jouent) dans cette position.</p>`; return; }
    const stats = positionStats(games, orientation);
    const m = stats.get(fenKey(fen));
    if (!m) { el.innerHTML = `<h3>📊 Mes parties (avec les ${orientation === 'white' ? 'Blancs' : 'Noirs'})</h3><p class="small muted" style="margin:0">Cette position n'apparaît dans aucune de tes parties importées.</p>`; return; }
    const rows = [...m.entries()].sort((a, b) => b[1].n - a[1].n);
    el.innerHTML = `<h3>📊 Mes parties (avec les ${orientation === 'white' ? 'Blancs' : 'Noirs'})</h3>
      <table class="data tree-moves"><thead><tr><th>Coup</th><th>Parties</th><th>Résultats (pour toi)</th><th>Score</th></tr></thead><tbody>
      ${rows.map(([u, s]) => `<tr data-u="${u}" style="cursor:pointer"><td>${escapeHtml(san(s.san))}</td><td>${s.n}</td><td><div class="score-bar"><span class="w" style="width:${100 * s.w / s.n}%"></span><span class="d" style="width:${100 * s.d / s.n}%"></span><span class="l" style="width:${100 * s.l / s.n}%"></span></div></td><td>${Math.round(100 * (s.w + s.d / 2) / s.n)} %</td></tr>`).join('')}
      </tbody></table><p class="small muted" style="margin:.4rem 0 0">Clique sur un coup pour le jouer. Retourne l'échiquier pour voir tes parties avec l'autre couleur.</p>`;
    el.querySelectorAll('[data-u]').forEach(tr => tr.addEventListener('click', () => { if (board.play(tr.dataset.u)) { const mv = board.chess.history({ verbose: true }).at(-1); history = history.slice(0, cursor); history.push({ san: mv.san, uci: tr.dataset.u, fen: board.fen }); cursor = history.length; update(); } }));
  }

  // ---- moteur
  let engineOn = true;
  const evalbar = app.querySelector('#evalbar');
  function setBar(e) {
    const v = evalNum(e);
    const pctW = Math.max(3, Math.min(97, 50 + 50 * (2 / (1 + Math.exp(-0.5 * v)) - 1)));
    const fill = evalbar.querySelector('.fill');
    evalbar.classList.toggle('flipped', orientation === 'black');
    fill.style.height = pctW + '%';
    const val = app.querySelector('#evalval');
    val.textContent = fmtEval(e).replace('+', '').replace(/^(−?\d+,\d)\d$/, '$1');
    val.classList.toggle('top', (v < 0) !== (orientation === 'black'));
  }
  let timer = null;
  function analyse(fen) {
    clearTimeout(timer);
    const linesEl = app.querySelector('#engine-lines');
    if (!engineOn) { engine.stop(); linesEl.innerHTML = '<p class="muted small">Moteur désactivé.</p>'; board.setShapes(repShapes); return; }
    const c = new Chess(fen);
    if (c.isGameOver()) { linesEl.innerHTML = `<p class="muted">${c.isCheckmate() ? 'Échec et mat.' : 'Partie nulle.'}</p>`; board.setShapes(repShapes); return; }
    timer = setTimeout(() => {
      const ply = startPly() + cursor;
      engine.analyse(fen, {
        depth: 22, multipv: 3,
        onInfo: ({ depth, lines }) => {
          if (token !== alive || fen !== fenNow()) return;
          app.querySelector('#depth').textContent = `profondeur ${depth}`;
          setBar(lines[0].e);
          linesEl.innerHTML = lines.map((l, i) => `<div class="engine-line" data-pv="${i}"><span class="ev ${evalClass(l.e)}">${fmtEval(l.e)}</span><span class="pv">${escapeHtml(movesText(l.san.slice(0, 8), ply))}</span></div>`).join('');
          linesEl.querySelectorAll('[data-pv]').forEach(d => d.addEventListener('click', () => {
            const l = lines[+d.dataset.pv]; const mv = board.play(l.pv[0]);
            if (mv) { history = history.slice(0, cursor); history.push({ san: mv.san, uci: l.pv[0], fen: board.fen }); cursor = history.length; update(); }
          }));
          const shapes = [...repShapes];
          if (lines[0]?.pv[0]) shapes.push(board.arrow(lines[0].pv[0], 'blue'));
          if (lines[1]?.pv[0] && Math.abs(evalNum(lines[0].e) - evalNum(lines[1].e)) < 0.4) shapes.push(board.arrow(lines[1].pv[0], 'paleBlue'));
          board.setShapes(shapes);
        },
      }).catch(err => { linesEl.innerHTML = `<p class="notice small">Le moteur n'a pas pu démarrer (${escapeHtml(err.message || 'erreur')}). Ouvre le site via un serveur web (GitHub Pages ou <span class="kbd">python3 -m http.server</span>).</p>`; });
    }, 120);
  }
  app.querySelector('#engine-on').addEventListener('change', (e) => { engineOn = e.target.checked; e.target.closest('.chip').classList.toggle('on', engineOn); if (!engineOn) evalbar.querySelector('.fill').style.height = '50%'; analyse(fenNow()); });

  // ---- navigation
  function act(a) {
    if (a === 'start') cursor = 0;
    else if (a === 'prev') cursor = Math.max(0, cursor - 1);
    else if (a === 'next') cursor = Math.min(history.length, cursor + 1);
    else if (a === 'end') cursor = history.length;
    else if (a === 'flip') { orientation = orientation === 'white' ? 'black' : 'white'; board.setOrientation(orientation); renderGames(fenNow()); return; }
    else if (a === 'reset') { startFen = new Chess().fen(); history = []; cursor = 0; }
    update();
  }
  app.querySelectorAll('[data-act]').forEach(b => b.addEventListener('click', () => act(b.dataset.act)));
  keyHandler = (e) => {
    if (e.target.matches('input, textarea, select')) return;
    const map = { ArrowLeft: 'prev', ArrowRight: 'next', ArrowUp: 'start', ArrowDown: 'end', f: 'flip' };
    if (map[e.key]) { e.preventDefault(); act(map[e.key]); }
  };
  document.addEventListener('keydown', keyHandler);

  // ---- import / export
  const msg = app.querySelector('#load-msg');
  app.querySelector('#load').addEventListener('click', () => {
    const t = app.querySelector('#import-text').value.trim();
    if (!t) return;
    try {
      const c = new Chess(t); startFen = c.fen(); history = []; cursor = 0; msg.textContent = 'FEN chargée.';
    } catch {
      try {
        const c = new Chess(); c.loadPgn(t);
        const moves = c.history({ verbose: true });
        const c2 = new Chess(); startFen = c2.fen(); history = [];
        for (const m of moves) { c2.move(m.san); history.push({ san: m.san, uci: m.from + m.to + (m.promotion || ''), fen: c2.fen() }); }
        cursor = history.length; msg.textContent = `PGN chargé (${moves.length} demi-coups).`;
      } catch { msg.textContent = 'FEN ou PGN invalide.'; return; }
    }
    update();
  });
  const copy = (text, label) => navigator.clipboard?.writeText(text).then(() => { msg.textContent = label + ' copiée.'; }, () => { app.querySelector('#import-text').value = text; });
  app.querySelector('#copy-fen').addEventListener('click', () => copy(fenNow(), 'FEN'));
  app.querySelector('#copy-pgn').addEventListener('click', () => {
    const sp = startPly();
    const body = history.slice(0, cursor).map((h, i) => { const ply = sp + i; return (ply % 2 === 0 ? `${ply / 2 + 1}. ` : i === 0 ? `${Math.floor(ply / 2) + 1}... ` : '') + h.san; }).join(' ');
    const headers = startFen !== new Chess().fen() ? `[SetUp "1"]\n[FEN "${startFen}"]\n\n` : '';
    copy(headers + body, 'PGN');
  });

  update();
}
