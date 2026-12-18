// Page d'une ouverture : plan de jeu, explorateur de lignes, pièges et liste des lignes.
import { getOpening, getNode, pathTo, lineNodes, lineName, puzzles, nameOf } from '../data.js';
import { BoardView, Chess } from '../board.js';
import { getItem, isDue } from '../store.js';
import { escapeHtml, md, san, fmtEval, evalClass, evalNum, movesText, nagHtml, turnOf, qs } from '../util.js';
import { openingProgress } from './common.js';

let board = null; let keyHandler = null;

export function destroy() { board?.destroy(); board = null; if (keyHandler) document.removeEventListener('keydown', keyHandler); keyHandler = null; }

export function render(app, { args, params }) {
  const op = getOpening(args[0]);
  if (!op) { app.innerHTML = '<div class="panel">Ouverture introuvable. <a href="#/ouvertures">Retour</a></div>'; return; }
  const tab = params.tab || 'plan';
  const p = openingProgress(op);
  app.innerHTML = `
  <div class="op-header">
    <span class="tag ${op.color}">${op.color === 'white' ? 'Blancs' : 'Noirs'}</span>
    <h1>${escapeHtml(op.name)}</h1>
    <span class="muted">${escapeHtml(op.moves)}</span>
    <div class="btn-row" style="margin-left:auto">
      <a class="btn primary" href="#/entrainement/lignes?${qs({ o: op.id })}">S'entraîner (${p.due ? p.due + ' à réviser' : p.total + ' lignes'})</a>
      <a class="btn" href="#/entrainement/pieges?${qs({ o: op.id })}">Pièges</a>
    </div>
  </div>
  <div class="tabs">
    ${[['plan', 'Plan et objectifs'], ['explorer', 'Explorer les lignes'], ['pieges', 'Pièges'], ['lignes', 'Toutes les lignes']].map(([k, l]) => `<button data-tab="${k}" class="${k === tab ? 'active' : ''}">${l}</button>`).join('')}
  </div>
  <div id="tab-content"></div>`;
  app.querySelectorAll('.tabs button').forEach(b => b.addEventListener('click', () => { location.hash = `#/ouverture/${op.id}?tab=${b.dataset.tab}`; }));
  const c = app.querySelector('#tab-content');
  if (tab === 'plan') renderPlan(c, op);
  else if (tab === 'explorer') renderExplorer(c, op, params.node);
  else if (tab === 'pieges') renderTraps(c, op);
  else renderLines(c, op);
}

// ---------------------------------------------------------------- plan
function list(items) { return `<ul>${items.map(i => `<li>${md(i)}</li>`).join('')}</ul>`; }
function renderPlan(c, op) {
  c.innerHTML = `
  <div class="panel verdict"><h3>L'avis de l'ordi</h3><p>${md(op.verdict)}</p></div>
  <div class="panel"><h3>L'idée</h3><p>${md(op.intro)}</p></div>
  <div class="plan-grid" style="margin-top:1rem">
    <div class="panel"><h3>🎯 Objectifs</h3>${list(op.objectives)}</div>
    <div class="panel"><h3>⏱️ Plan à court terme (ouverture)</h3>${list(op.planShort)}</div>
    <div class="panel"><h3>🗺️ Plan à moyen terme (milieu de partie)</h3>${list(op.planMedium)}</div>
    <div class="panel"><h3>🧱 Structures et pièces clés</h3>${list(op.structures)}</div>
    <div class="panel"><h3>⚡ Pièges à connaître</h3>${list(op.traps)}</div>
    <div class="panel"><h3>⚠️ Erreurs à éviter</h3>${list(op.mistakes)}</div>
  </div>
  ${op.games ? `<div class="panel" style="margin-top:1rem"><h3>📊 Dans tes parties chess.com <span class="muted small">(${escapeHtml(op.games.summary)})</span></h3>${list(op.games.notes)}<p class="small muted" style="margin:.4rem 0 0">Analyse de tes parties de 2025-2026. Pour des chiffres à jour : <a href="#/parties">Mes parties</a>.</p></div>` : ''}
  <p style="margin-top:1rem"><a class="btn" href="#/ouverture/${op.id}?tab=explorer">Explorer les lignes sur l'échiquier →</a></p>`;
}

// ---------------------------------------------------------------- explorateur
function renderExplorer(c, op, startNodeId) {
  c.innerHTML = `
  <div class="board-layout">
    <div class="board-col">
      <div class="board" id="board"></div>
      <div class="board-tools">
        <div class="btn-row">
          <button class="btn icon" data-act="start" title="Début">⏮</button>
          <button class="btn icon" data-act="prev" title="Coup précédent (←)">◀</button>
          <button class="btn icon" data-act="next" title="Coup suivant (→)">▶</button>
          <button class="btn icon" data-act="end" title="Fin de la ligne">⏭</button>
        </div>
        <div class="btn-row">
          <button class="btn icon" data-act="flip" title="Retourner l'échiquier">⟲</button>
          <a class="btn" id="to-analysis">Analyser avec Stockfish</a>
        </div>
      </div>
    </div>
    <div>
      <div class="comment-box" id="comment"></div>
      <div class="panel engine-box" id="engine"></div>
      <div class="panel"><h3>Arbre des coups</h3><div class="movetree" id="tree"></div>
        <p class="small muted" style="margin:.6rem 0 0">Tes coups sont en gras. Les symboles ?, ?! et ?? sur les coups adverses sont calculés par Stockfish. Tu peux aussi jouer directement sur l'échiquier.</p></div>
    </div>
  </div>`;
  let cur = (startNodeId && getNode(startNodeId)) || op.tree;
  board = new BoardView(c.querySelector('#board'), {
    orientation: op.color, movable: 'both',
    onMove: (mv) => {
      const child = cur.ch.find(ch => ch.u === mv.from + mv.to + (mv.promotion || ''));
      if (child) go(child);
      else {
        const fen = board.fen;
        c.querySelector('#comment').innerHTML = `<div class="where">Hors répertoire</div>${escapeHtml(san(mv.san))} n'est pas dans ce répertoire. <a href="#/analyse?${qs({ fen })}">Analyser cette position →</a>`;
        board.setShapes([]);
      }
    },
  });
  const treeEl = c.querySelector('#tree');
  treeEl.innerHTML = renderTree(op);
  treeEl.addEventListener('click', (e) => { const id = e.target.closest('[data-id]')?.dataset.id; if (id) go(getNode(id)); });

  function go(node) {
    cur = node;
    board.setFen(node.f, node.u);
    treeEl.querySelectorAll('.mv.cur').forEach(x => x.classList.remove('cur'));
    const span = treeEl.querySelector(`[data-id="${node.i}"]`);
    if (span) { span.classList.add('cur'); span.scrollIntoView({ block: 'nearest' }); }
    // commentaire
    const path = pathTo(node);
    const where = path.length ? movesText(path.map(n => n.s)) : 'Position de départ';
    const cm = node.c || (node.parent && !node.isUser && node.q ? autoComment(node) : '');
    c.querySelector('#comment').innerHTML = `<div class="where">${escapeHtml(nameOf(node))} · ${escapeHtml(where)}</div>${cm ? md(cm) : '<span class="muted">Pas de commentaire pour ce coup.</span>'}`;
    c.querySelector('#engine').innerHTML = engineHtml(op, node);
    c.querySelector('#engine').querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => go(getNode(b.dataset.go))));
    c.querySelector('#to-analysis').href = `#/analyse?${qs({ moves: path.map(n => n.u).join(' '), o: op.color })}`;
    // flèches : coup du répertoire (vert) et meilleur coup Stockfish (bleu)
    const shapes = [];
    const userToMove = turnOf(node.f) === op.userTurn;
    if (node.ch.length) {
      if (userToMove) shapes.push(board.arrow(node.ch[0].u, 'green'));
      else node.ch.slice(0, 4).forEach((ch, i) => shapes.push(board.arrow(ch.u, i === 0 ? 'paleGrey' : 'paleGrey')));
    }
    const best = node.t?.[0];
    if (best) {
      const bu = sanToUci(node, best[0]);
      if (bu && !(userToMove && node.ch[0]?.u === bu)) shapes.push(board.arrow(bu, 'blue'));
    }
    board.setShapes(shapes);
  }
  function sanToUci(node, s) {
    const ch = node.ch.find(x => x.s === s); if (ch) return ch.u;
    try { const mv = new Chess(node.f).move(s); return mv.from + mv.to; } catch { return null; }
  }
  c.querySelectorAll('[data-act]').forEach(b => b.addEventListener('click', () => act(b.dataset.act)));
  function act(a) {
    if (a === 'start') go(op.tree);
    else if (a === 'prev' && cur.parent) go(cur.parent);
    else if (a === 'next' && cur.ch[0]) go(cur.ch[0]);
    else if (a === 'end') { let n = cur; while (n.ch[0]) n = n.ch[0]; go(n); }
    else if (a === 'flip') board.flip();
  }
  keyHandler = (e) => {
    if (e.target.matches('input, textarea, select')) return;
    if (e.key === 'ArrowLeft') { act('prev'); e.preventDefault(); }
    else if (e.key === 'ArrowRight') { act('next'); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { act('start'); e.preventDefault(); }
    else if (e.key === 'ArrowDown') { act('end'); e.preventDefault(); }
  };
  document.addEventListener('keydown', keyHandler);
  go(cur);
}

function autoComment(node) {
  const best = node.parent.t?.[0];
  if (!best) return '';
  const label = node.q === '??' ? 'Grosse erreur' : node.q === '?' ? 'Erreur' : node.q === '?!' ? 'Imprécision' : '';
  return label ? `${label} selon Stockfish : il fallait jouer ${san(best[0])}.` : '';
}

export function engineHtml(op, node) {
  if (node.e === undefined) return '<h3>Stockfish</h3><p class="muted">Pas d\'analyse moteur pour cette position.</p>';
  const userToMove = turnOf(node.f) === op.userTurn;
  const best = node.t?.[0];
  let html = `<h3>Stockfish <span class="muted small">(précalculé)</span></h3>
    <div class="best"><span class="ev ${evalClass(node.e)}">${fmtEval(node.e)}</span><span>Meilleur coup : <b>${best ? san(best[0]) : '–'}</b></span></div>`;
  if (node.ch.length) {
    if (userToMove) {
      const mine = node.ch[0];
      if (best && mine.s === best[0]) html += `<p class="small" style="margin:.5rem 0">✅ Ton coup du répertoire (<b>${san(mine.s)}</b>) est aussi le premier choix de l'ordi.</p>`;
      else if (best) html += `<p class="small" style="margin:.5rem 0">Ton coup du répertoire : <b>${san(mine.s)}</b> (${fmtEval(mine.e)})${mine.l >= 0.3 ? `, l'ordi préfère <b>${san(best[0])}</b>` : ', presque aussi bon que le coup de l\'ordi'}.</p>`;
    } else {
      html += `<div class="small muted" style="margin:.5rem 0 .3rem">Réponses adverses prévues :</div><div class="replies">${node.ch.map(ch => `<button class="btn" data-go="${ch.i}">${san(ch.s)}${nagHtml(ch.q)} <span class="muted small">${fmtEval(ch.e)}</span></button>`).join('')}</div>`;
    }
  }
  if (node.t?.length) {
    const ply = node.ply;
    html += `<div style="margin-top:.6rem">${node.t.map(([s, e, pv]) => `<div class="engine-line"><span class="ev ${evalClass(e)}">${fmtEval(e)}</span><span class="pv">${escapeHtml(movesText(pv.split(' '), ply))}</span></div>`).join('')}</div>`;
  }
  return html;
}

function renderTree(op) {
  const root = op.tree;
  const moveSpan = (n, showNum) => {
    const ply = n.ply - 1;
    const white = ply % 2 === 0;
    const num = white ? `${ply / 2 + 1}.` : (showNum ? `${Math.floor(ply / 2) + 1}…` : '');
    const name = n.n ? `<span class="var-name">${escapeHtml(n.n)}</span>` : '';
    return `${name}${num ? `<span class="num">${num}</span>` : ''}<span class="mv ${n.isUser ? 'user' : 'opp'}" data-id="${n.i}">${escapeHtml(san(n.s))}${nagHtml(n.q)}${n.c ? ' <span class="cm">💬</span>' : ''}</span> `;
  };
  const seq = (parent, start) => {
    let html = ''; let prev = parent; let cur = start; let forceNum = true;
    while (cur) {
      html += moveSpan(cur, forceNum); forceNum = false;
      if (prev.ch[0] === cur && prev.ch.length > 1) {
        for (const alt of prev.ch.slice(1)) html += `<span class="var">${seq(prev, alt)}</span>`;
        forceNum = true;
      }
      prev = cur; cur = cur.ch[0];
    }
    return html;
  };
  return root.ch.length ? seq(root, root.ch[0]) : '';
}

// ---------------------------------------------------------------- pièges
function renderTraps(c, op) {
  const ps = puzzles.filter(p => p.o === op.id);
  c.innerHTML = `
  <p class="muted">Positions de cette ouverture où l'adversaire commet une erreur (d'après Stockfish) et où il faut trouver la punition. <a class="btn small primary" href="#/entrainement/pieges?${qs({ o: op.id })}">S'entraîner sur ces ${ps.length} pièges</a></p>
  <div class="panel"><h3>⚡ Les pièges à connaître</h3>${list(op.traps)}</div>
  <div class="panel"><h3>Positions d'exercice</h3>
  <table class="data"><thead><tr><th>Erreur adverse</th><th>Solution</th><th>Gain (Stockfish)</th><th></th></tr></thead><tbody>
  ${ps.map(p => {
    const node = getNode(p.node);
    const path = pathTo(node);
    const solSans = solutionSans(node, p.sol);
    return `<tr><td>${escapeHtml(movesText(path.map(n => n.s)))}${nagHtml(node.q)}</td><td><b>${escapeHtml(movesText(solSans, node.ply))}</b></td><td>${fmtEval(p.gain)}</td><td><a class="btn small" href="#/ouverture/${op.id}?tab=explorer&node=${node.i}">Voir</a></td></tr>`;
  }).join('') || '<tr><td colspan="4" class="muted">Aucun piège calculé pour cette ouverture.</td></tr>'}
  </tbody></table></div>`;
}
export function solutionSans(node, sol) {
  const out = []; let n = node;
  for (const u of sol) { const ch = n?.ch.find(x => x.u === u); if (!ch) break; out.push(ch.s); n = ch; }
  if (out.length < sol.length && node.t?.[0] && !out.length) out.push(node.t[0][0]);
  return out;
}

// ---------------------------------------------------------------- lignes
function renderLines(c, op) {
  const now = Date.now();
  c.innerHTML = `
  <p class="muted">${op.lines.length} lignes à mémoriser. Chaque ligne va du premier coup jusqu'à la fin de la théorie de ton répertoire.</p>
  <div class="panel"><table class="data"><thead><tr><th>Ligne</th><th>Coups</th><th>Statut</th><th></th></tr></thead><tbody>
  ${op.lines.map(l => {
    const ns = lineNodes(l);
    const it = getItem('lines', l.id);
    const status = !it ? '<span class="tag">nouvelle</span>' : isDue(it, now) ? '<span class="tag bad">à réviser</span>' : it.box >= 3 ? '<span class="tag good">maîtrisée</span>' : `<span class="tag">niveau ${it.box}</span>`;
    return `<tr><td>${escapeHtml(lineName(l))}</td><td class="small">${escapeHtml(movesText(ns.map(n => n.s)))}</td><td>${status}</td>
      <td><div class="btn-row"><a class="btn small" href="#/entrainement/lignes?${qs({ line: l.id })}">S'entraîner</a><a class="btn small" href="#/ouverture/${op.id}?tab=explorer&node=${ns[ns.length - 1].i}">Voir</a></div></td></tr>`;
  }).join('')}
  </tbody></table></div>`;
}
