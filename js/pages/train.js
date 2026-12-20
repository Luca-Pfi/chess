// Entraînement : lignes (répétition espacée), quiz de positions, pièges, meilleur coup de l'ordi, cartes de plans.
import { openings, getOpening, getNode, getLine, lineNodes, lineName, userPositions, puzzles, pathTo, nameOf } from '../data.js';
import { BoardView, Chess } from '../board.js';
import { engine } from '../engine.js';
import { getItem, review, isDue, getSetting, setSetting } from '../store.js';
import { escapeHtml, md, san, fmtEval, evalNum, evalClass, movesText, nagHtml, shuffle, weightedPick, sleep, qs, colorName } from '../util.js';
import { openingChips, bindChips, checkedValues } from './common.js';
import { solutionSans } from './opening.js';

const MODES = {
  lignes: { title: 'Mémoire : les lignes', ico: '🧠', desc: "L'ordi joue les coups adverses de ton répertoire ; tu dois jouer les tiens. Les lignes ratées reviennent plus souvent (répétition espacée)." },
  positions: { title: 'Quiz de positions', ico: '🎯', desc: 'Une position au hasard de ton répertoire : retrouve le coup prévu. Les positions ratées reviennent plus souvent.' },
  pieges: { title: "Pièges : punis l'erreur", ico: '⚡', desc: "L'adversaire vient de se tromper (selon Stockfish). Trouve la suite qui le punit." },
  ordi: { title: "Meilleur coup de l'ordi", ico: '🤖', desc: "Trouve le coup que Stockfish préfère dans les positions de tes ouvertures. Parfois, ce n'est pas le coup du répertoire !" },
  cartes: { title: 'Cartes : plans et objectifs', ico: '🗂️', desc: "Révise de tête le plan de chaque ouverture, puis retourne la carte et note-toi." },
};

let board = null; let alive = 0; let keyHandler = null;
export function destroy() { alive++; board?.destroy(); board = null; engine.stop(); if (keyHandler) document.removeEventListener('keydown', keyHandler); keyHandler = null; }

export function render(app, { args, params }) {
  const mode = args[0];
  if (!mode || !MODES[mode]) return renderHub(app);
  if (params.line) return startSession(app, 'lignes', { lineId: params.line });
  if (params.ids) return startSession(app, 'positions', { nodeIds: params.ids.split(','), size: 999 });
  if (params.go) {
    const ops = (params.o || '').split(',').filter(id => getOpening(id));
    return startSession(app, mode, { ops: ops.length ? ops : openings.map(o => o.id), size: +params.n || 10 });
  }
  renderSetup(app, mode, params);
}

function renderHub(app) {
  app.innerHTML = `<h1>Entraînement</h1><p class="muted">Choisis un mode. Ta progression est sauvegardée dans ce navigateur.</p>
  <div class="grid cols-3">${Object.entries(MODES).map(([k, m]) => `<a class="mode-card" href="#/entrainement/${k}"><span class="ico">${m.ico}</span><h3>${m.title}</h3><p>${m.desc}</p></a>`).join('')}</div>`;
}

function renderSetup(app, mode, params) {
  const m = MODES[mode];
  const pre = params.o ? params.o.split(',') : openings.map(o => o.id);
  const sizes = mode === 'cartes' ? [5, 10, 20] : [5, 10, 20, 40];
  app.innerHTML = `<h1>${m.ico} ${m.title}</h1><p class="muted">${m.desc}</p>
  <div class="panel setup">
    <div><h3>Ouvertures</h3>${openingChips(pre)}
      <div class="btn-row" style="margin-top:.5rem"><button class="btn small" data-sel="all">Tout</button><button class="btn small" data-sel="white">Blancs</button><button class="btn small" data-sel="black">Noirs</button><button class="btn small" data-sel="none">Aucune</button></div></div>
    <label class="field">Nombre d'exercices
      <select id="size">${sizes.map(s => `<option value="${s}" ${s === 10 ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
    ${mode !== 'cartes' ? `<label class="chip ${getSetting('comments') ? 'on' : ''}" style="width:max-content"><input type="checkbox" id="comments" ${getSetting('comments') ? 'checked' : ''}> Afficher les explications pendant l'exercice</label>` : ''}
    <div><button class="btn primary" id="go">Commencer</button></div>
  </div>
  <div id="counts" class="small muted" style="margin-top:.6rem"></div>`;
  bindChips(app);
  const counts = () => {
    const ops = checkedValues(app);
    const n = countItems(mode, ops);
    app.querySelector('#counts').textContent = n;
  };
  app.querySelectorAll('[data-sel]').forEach(b => b.addEventListener('click', () => {
    app.querySelectorAll('.chip input[name=op]').forEach(i => {
      const op = getOpening(i.value);
      i.checked = b.dataset.sel === 'all' || op.color === b.dataset.sel;
      i.closest('.chip').classList.toggle('on', i.checked);
    });
    counts();
  }));
  app.querySelectorAll('.chip input[name=op]').forEach(i => i.addEventListener('change', counts));
  app.querySelector('#comments')?.addEventListener('change', (e) => { setSetting('comments', e.target.checked); e.target.closest('.chip').classList.toggle('on', e.target.checked); });
  app.querySelector('#go').addEventListener('click', () => {
    const ops = checkedValues(app);
    if (!ops.length) { alert('Choisis au moins une ouverture.'); return; }
    location.hash = `#/entrainement/${mode}?${qs({ go: 1, o: ops.join(','), n: app.querySelector('#size').value })}`;
  });
  counts();
}

function countItems(mode, ops) {
  const sel = openings.filter(o => ops.includes(o.id));
  if (mode === 'lignes') {
    const lines = sel.flatMap(o => o.lines);
    const due = lines.filter(l => isDue(getItem('lines', l.id))).length;
    const fresh = lines.filter(l => !getItem('lines', l.id)).length;
    return `${lines.length} lignes · ${due} à réviser · ${fresh} jamais vues`;
  }
  if (mode === 'positions' || mode === 'ordi') return `${userPositions(ops).length} positions disponibles`;
  if (mode === 'pieges') return `${puzzles.filter(p => ops.includes(p.o)).length} pièges disponibles`;
  return `${sel.length * CARD_FIELDS.length} cartes`;
}

// =============================================================== session
function layout(app, mode, withBoard = true) {
  const m = MODES[mode];
  app.innerHTML = `
  <div class="op-header"><h1 style="font-size:1.4rem">${m.ico} ${m.title}</h1>
    <div class="btn-row" style="margin-left:auto"><a class="btn small" href="#/entrainement/${mode}">Changer les réglages</a><a class="btn small" href="#/entrainement">Quitter</a></div></div>
  <div class="session-bar"><span id="count"></span><div class="progress"><span id="bar" style="width:0%"></span></div><span id="score"></span></div>
  ${withBoard ? `<div class="board-layout train">
    <div class="board-col"><div class="board" id="board"></div>
      <div class="board-tools"><div class="btn-row"><button class="btn small" id="flip">⟲ Retourner</button></div><div class="btn-row" id="tools"></div></div></div>
    <div><div class="train-status" id="status"></div>
      <div class="panel"><div id="title" class="small muted"></div><h3 id="subtitle" style="margin:.2rem 0 .5rem"></h3><div class="history-moves" id="moves"></div></div>
      <div class="panel" id="info"></div>
      <div class="btn-row" id="actions" style="margin-top:1rem"></div>
    </div></div>` : '<div id="card-area"></div>'}`;
  if (withBoard) {
    board = new BoardView(app.querySelector('#board'), { movable: 'none' });
    app.querySelector('#flip').addEventListener('click', () => board.flip());
  }
  const $ = (s) => app.querySelector(s);
  return {
    $,
    status(kind, html) { const el = $('#status'); el.className = 'train-status ' + (kind || ''); el.innerHTML = `<span class="ico">${{ ok: '✅', ko: '❌', info: '💡', turn: '♟' }[kind] || '♟'}</span><span>${html}</span>`; },
    progress(done, total, okCount) { $('#count').textContent = `${Math.min(done + 1, total)} / ${total}`; $('#bar').style.width = `${Math.round(100 * done / total)}%`; $('#score').textContent = `${okCount} réussi${okCount > 1 ? 's' : ''}`; },
    actions(buttons) { const el = $('#actions'); el.innerHTML = ''; for (const [label, fn, cls] of buttons) { const b = document.createElement('button'); b.className = 'btn ' + (cls || ''); b.textContent = label; b.addEventListener('click', fn); el.appendChild(b); } },
    tools(buttons) { const el = $('#tools'); if (!el) return; el.innerHTML = ''; for (const [label, fn] of buttons) { const b = document.createElement('button'); b.className = 'btn small'; b.textContent = label; b.addEventListener('click', fn); el.appendChild(b); } },
    info(html) { $('#info').innerHTML = html; $('#info').classList.toggle('hidden', !html); },
  };
}

function summary(ui, results, mode, again) {
  const ok = results.filter(r => r.ok).length;
  ui.$('#bar').style.width = '100%';
  const area = ui.$('#card-area') || ui.$('.board-layout');
  area.outerHTML = `<div class="panel" style="max-width:720px">
    <h2>Session terminée : ${ok}/${results.length} ${ok === results.length ? '🎉' : ''}</h2>
    <ul class="summary-list">${results.map(r => `<li><span>${r.label}</span><span class="tag ${r.ok ? 'good' : 'bad'}">${r.ok ? 'réussi' : 'à revoir'}</span></li>`).join('')}</ul>
    <div class="btn-row" style="margin-top:1rem"><button class="btn primary" id="again">Nouvelle session</button><a class="btn" href="#/entrainement">Autre mode</a><a class="btn" href="#/">Accueil</a></div></div>`;
  document.getElementById('again').addEventListener('click', again);
}

function startSession(app, mode, opts) {
  const token = ++alive;
  const isAlive = () => token === alive;
  const again = () => { destroy(); startSession(app, mode, opts); };
  if (mode === 'cartes') return runCards(app, opts, isAlive, again);
  const ui = layout(app, mode);
  if (mode === 'lignes') return runLines(ui, opts, isAlive, again);
  if (mode === 'positions') return runPositions(ui, opts, isAlive, again);
  if (mode === 'pieges') return runPuzzles(ui, opts, isAlive, again);
  if (mode === 'ordi') return runEngine(ui, opts, isAlive, again);
}

function setKeys(map) {
  if (keyHandler) document.removeEventListener('keydown', keyHandler);
  keyHandler = (e) => { if (e.target.matches('input, textarea, select')) return; const f = map[e.key]; if (f) { e.preventDefault(); f(); } };
  document.addEventListener('keydown', keyHandler);
}

// --------------------------------------------------------------- 1. lignes
function buildLineQueue(ops, size) {
  const lines = openings.filter(o => ops.includes(o.id)).flatMap(o => o.lines);
  const now = Date.now();
  const due = lines.filter(l => isDue(getItem('lines', l.id), now)).sort((a, b) => getItem('lines', a.id).due - getItem('lines', b.id).due);
  const fresh = lines.filter(l => !getItem('lines', l.id));
  const rest = lines.filter(l => { const it = getItem('lines', l.id); return it && !isDue(it, now); }).sort((a, b) => getItem('lines', a.id).box - getItem('lines', b.id).box || getItem('lines', a.id).due - getItem('lines', b.id).due);
  return [...due, ...fresh, ...shuffle(rest)].slice(0, size);
}

async function runLines(ui, opts, isAlive, again) {
  const queue = opts.lineId ? [getLine(opts.lineId)].filter(Boolean) : buildLineQueue(opts.ops, opts.size);
  if (!queue.length) { ui.status('info', 'Aucune ligne à travailler.'); return; }
  const results = []; const retried = new Set();
  for (let qi = 0; qi < queue.length; qi++) {
    if (!isAlive()) return;
    const line = queue[qi];
    ui.progress(qi, queue.length, results.filter(r => r.ok).length);
    const r = await drillLine(ui, line, isAlive);
    if (!r) return;
    const grade = r.errors ? 'ko' : r.hints ? 'hard' : 'ok';
    const it = review('lines', line.id, grade);
    if (!results.find(x => x.id === line.id)) results.push({ id: line.id, ok: grade !== 'ko', label: `${escapeHtml(line.op.short)} · ${escapeHtml(lineName(line))}` });
    if (grade === 'ko' && !retried.has(line.id)) { retried.add(line.id); queue.push(line); }
    const last = lineNodes(line).at(-1);
    ui.status(grade === 'ko' ? 'ko' : 'ok', grade === 'ok' ? 'Ligne parfaite ! Prochaine révision dans ' + nextIn(it) : grade === 'hard' ? 'Ligne réussie avec de l\'aide.' : `Ligne terminée avec ${r.errors} erreur${r.errors > 1 ? 's' : ''} : elle reviendra à la fin de la session.`);
    ui.info(`<div class="small muted">Fin de la ligne · Stockfish : <span class="ev ${evalClass(last.e)}">${fmtEval(last.e)}</span></div>${last.c ? `<p style="margin:.4rem 0 0">${md(last.c)}</p>` : ''}`);
    const next = await new Promise(res => {
      ui.actions([['Ligne suivante →', () => res(true), 'primary'], ['Voir dans l\'explorateur', () => { location.hash = `#/ouverture/${line.op.id}?tab=explorer&node=${last.i}`; }]]);
      ui.tools([]);
      setKeys({ Enter: () => res(true), ' ': () => res(true) });
    });
    if (!next || !isAlive()) return;
  }
  summary(ui, results, 'lignes', again);
}
function nextIn(it) {
  const ms = it.due - Date.now();
  if (ms < 3600000) return Math.round(ms / 60000) + ' min';
  return Math.round(ms / 86400000) + ' jour' + (Math.round(ms / 86400000) > 1 ? 's' : '');
}

function drillLine(ui, line, isAlive) {
  const op = line.op; const ns = lineNodes(line);
  return new Promise((resolve) => {
    let idx = 0, errors = 0, hints = 0, hintLevel = 0;
    board.setOrientation(op.color);
    board.setMovable('none');
    board.setFen(op.tree.f);
    ui.$('#title').textContent = `${op.name} · avec les ${colorName(op.color)}`;
    ui.$('#subtitle').textContent = lineName(line);
    ui.$('#moves').textContent = '';
    ui.info('');
    ui.actions([]);
    const showMoves = () => { ui.$('#moves').textContent = movesText(ns.slice(0, idx).map(n => n.s)); };
    const parentOf = (i) => (i === 0 ? op.tree : ns[i - 1]);
    const tools = () => ui.tools([['💡 Indice', hint], ['Voir le coup', reveal]]);
    function hint() {
      const exp = ns[idx]; if (!exp || !exp.isUser) return;
      hintLevel++; hints++;
      if (hintLevel === 1) board.setShapes([{ orig: exp.u.slice(0, 2), brush: 'green' }]);
      else reveal();
    }
    function reveal() {
      const exp = ns[idx]; if (!exp || !exp.isUser) return;
      if (hintLevel < 2) { hints++; errors++; }
      hintLevel = 2;
      board.setShapes([board.arrow(exp.u, 'green')]);
      ui.status('info', `Le coup du répertoire est <b>${escapeHtml(san(exp.s))}</b>. Joue-le pour continuer.`);
    }
    async function advance() {
      while (idx < ns.length && !ns[idx].isUser) {
        await sleep(idx === 0 ? 350 : 450);
        if (!isAlive()) return;
        const n = ns[idx];
        board.setFen(n.f, n.u); idx++; showMoves();
        if (getSetting('comments') && n.c) ui.info(`<div class="small muted">${escapeHtml(colorName(op.color === 'white' ? 'black' : 'white'))} : ${escapeHtml(san(n.s))}${nagHtml(n.q)}</div><p style="margin:.3rem 0 0">${md(n.c)}</p>`);
      }
      if (idx >= ns.length) { board.setMovable('none'); ui.tools([]); resolve({ errors, hints }); return; }
      hintLevel = 0;
      board.setMovable(op.color);
      const mvNum = Math.floor(idx / 2) + 1;
      ui.status('turn', `À toi de jouer (${mvNum}${op.color === 'white' ? '.' : '…'}) : quel est ton coup ?`);
      tools();
      setKeys({ h: hint });
    }
    board.opts.onMove = (mv) => {
      const exp = ns[idx]; const uci = mv.from + mv.to + (mv.promotion && exp.u.length > 4 ? mv.promotion : '');
      if (uci === exp.u || mv.san === exp.s) {
        board.flash('ok'); idx++; showMoves();
        board.setMovable('none'); board.setFen(exp.f, exp.u);
        ui.status('ok', `Bien joué : ${escapeHtml(san(exp.s))}`);
        if (getSetting('comments') && exp.c) ui.info(`<div class="small muted">Ton coup : ${escapeHtml(san(exp.s))}</div><p style="margin:.3rem 0 0">${md(exp.c)}</p>`);
        advance();
        return;
      }
      const parent = parentOf(idx);
      const alt = parent.ch.slice(1).find(c => c.u === mv.from + mv.to || c.s === mv.san);
      board.setMovable('none');
      if (alt) {
        hints++;
        ui.status('info', `${escapeHtml(san(mv.san))} est jouable (variante secondaire), mais ton répertoire joue <b>${escapeHtml(san(exp.s))}</b>. Rejoue.`);
      } else {
        errors++; board.flash('ko');
        ui.status('ko', `Non : ${escapeHtml(san(mv.san))} n'est pas ton coup. Le répertoire joue <b>${escapeHtml(san(exp.s))}</b>.`);
      }
      setTimeout(() => { if (!isAlive()) return; board.setFen(parent.f, parent.u); board.setShapes([board.arrow(exp.u, 'green')]); hintLevel = 2; board.setMovable(op.color); }, 650);
    };
    advance();
  });
}

// --------------------------------------------------------------- 2. positions
async function runPositions(ui, opts, isAlive, again) {
  let pool = opts.nodeIds ? opts.nodeIds.map(getNode).filter(Boolean) : userPositions(opts.ops);
  if (!pool.length) { ui.status('info', 'Aucune position disponible.'); return; }
  const size = Math.min(opts.size, opts.nodeIds ? pool.length : opts.size);
  const results = []; let last = null;
  for (let k = 0; k < size; k++) {
    if (!isAlive()) return;
    ui.progress(k, size, results.filter(r => r.ok).length);
    let node;
    if (opts.nodeIds) node = pool[k];
    else {
      const cands = pool.filter(n => n !== last);
      node = weightedPick(cands, n => { const it = getItem('positions', n.i); return !it ? 2 : isDue(it) ? 4 : 1 / (1 + it.box); });
    }
    last = node;
    const ok = await askPosition(ui, node, isAlive);
    if (ok === null) return;
    results.push({ ok, label: `${escapeHtml(node.op.short)} · ${escapeHtml(movesText(pathTo(node).map(n => n.s)) || 'départ')}` });
    const go = await waitNext(ui, node);
    if (!go || !isAlive()) return;
  }
  summary(ui, results, 'positions', again);
}

function waitNext(ui, node) {
  return new Promise(res => {
    ui.actions([['Suivant →', () => res(true), 'primary'], ['Voir dans l\'explorateur', () => { location.hash = `#/ouverture/${node.op.id}?tab=explorer&node=${(node.ch[0] || node).i}`; }]]);
    ui.tools([]);
    setKeys({ Enter: () => res(true), ' ': () => res(true) });
  });
}

function askPosition(ui, node, isAlive) {
  const op = node.op; const exp = node.ch[0];
  return new Promise(resolve => {
    board.setOrientation(op.color);
    board.setFen(node.f, node.u);
    board.setMovable(op.color);
    ui.$('#title').textContent = `${op.name} · ${nameOf(node)}`;
    ui.$('#subtitle').textContent = 'Quel est ton coup ?';
    const path = pathTo(node);
    ui.$('#moves').textContent = path.length ? movesText(path.map(n => n.s)) : 'Position de départ';
    ui.info(''); ui.actions([]);
    ui.status('turn', `Trait aux ${colorName(op.color)} : joue le coup de ton répertoire.`);
    let hinted = false;
    ui.tools([['💡 Indice', () => { hinted = true; board.setShapes([{ orig: exp.u.slice(0, 2), brush: 'green' }]); }], ['Voir le coup', () => finish(false, null)]]);
    setKeys({ h: () => { hinted = true; board.setShapes([{ orig: exp.u.slice(0, 2), brush: 'green' }]); } });
    function finish(ok, played) {
      board.setMovable('none');
      board.setFen(exp.f, exp.u);
      board.setShapes([]);
      const grade = ok ? (hinted ? 'hard' : 'ok') : 'ko';
      review('positions', node.i, grade);
      ui.status(ok ? 'ok' : 'ko', ok ? `Exact : <b>${escapeHtml(san(exp.s))}</b>` : `${played ? escapeHtml(san(played)) + ' : non. ' : ''}Le coup du répertoire est <b>${escapeHtml(san(exp.s))}</b>.`);
      const best = node.t?.[0];
      ui.info(`${exp.c ? `<p style="margin:0 0 .4rem">${md(exp.c)}</p>` : ''}<div class="small muted">Stockfish : ${best ? `meilleur coup <b>${escapeHtml(san(best[0]))}</b> <span class="ev ${evalClass(best[1])}">${fmtEval(best[1])}</span>` : '–'}${best && best[0] !== exp.s ? ` · ton coup ${fmtEval(exp.e)}` : ''}</div>`);
      resolve(ok);
    }
    board.opts.onMove = (mv) => {
      if (!isAlive()) return;
      if (mv.from + mv.to === exp.u.slice(0, 4)) { board.flash('ok'); finish(true, mv.san); return; }
      const alt = node.ch.slice(1).find(c => c.u.slice(0, 4) === mv.from + mv.to);
      if (alt) {
        hinted = true;
        ui.status('info', `${escapeHtml(san(mv.san))} est jouable, mais ton répertoire préfère un autre coup. Réessaie.`);
        board.setMovable('none');
        setTimeout(() => { board.setFen(node.f, node.u); board.setMovable(op.color); }, 600);
        return;
      }
      board.flash('ko'); finish(false, mv.san);
    };
  });
}

// --------------------------------------------------------------- 3. pièges
async function runPuzzles(ui, opts, isAlive, again) {
  const all = puzzles.filter(p => opts.ops.includes(p.o));
  if (!all.length) { ui.status('info', 'Aucun piège pour ces ouvertures.'); return; }
  const now = Date.now();
  const due = shuffle(all.filter(p => isDue(getItem('puzzles', p.id), now)));
  const fresh = shuffle(all.filter(p => !getItem('puzzles', p.id)));
  const rest = shuffle(all.filter(p => { const it = getItem('puzzles', p.id); return it && !isDue(it, now); })).sort((a, b) => getItem('puzzles', a.id).box - getItem('puzzles', b.id).box);
  const queue = [...due, ...fresh, ...rest].slice(0, opts.size);
  const results = [];
  for (let k = 0; k < queue.length; k++) {
    if (!isAlive()) return;
    ui.progress(k, queue.length, results.filter(r => r.ok).length);
    const p = queue[k];
    const ok = await solvePuzzle(ui, p, isAlive);
    if (ok === null) return;
    review('puzzles', p.id, ok ? 'ok' : 'ko');
    const node = getNode(p.node);
    results.push({ ok, label: `${escapeHtml(getOpening(p.o).short)} · après ${escapeHtml(san(node.s))}${node.q}` });
    const go = await waitNext(ui, node);
    if (!go || !isAlive()) return;
  }
  summary(ui, results, 'pieges', again);
}

function solvePuzzle(ui, p, isAlive) {
  const node = getNode(p.node); const op = node.op;
  return new Promise(resolve => {
    board.setOrientation(op.color);
    board.setFen(p.fen, p.last);
    board.setMovable(op.color);
    const path = pathTo(node);
    ui.$('#title').textContent = `${op.name} · ${nameOf(node)}`;
    ui.$('#subtitle').innerHTML = `Les ${colorName(op.color === 'white' ? 'black' : 'white')} viennent de jouer ${escapeHtml(san(node.s))}${nagHtml(node.q)}`;
    ui.$('#moves').textContent = movesText(path.map(n => n.s));
    ui.info(''); ui.actions([]);
    ui.status('turn', `Trouve le meilleur coup pour les ${colorName(op.color)} !${p.sol.length > 1 ? ` (${Math.ceil(p.sol.length / 2)} coups)` : ''}`);
    let k = 0; let cur = node; let failed = false; let hinted = false;
    const solSans = solutionSans(node, p.sol);
    ui.tools([['💡 Indice', () => { failed = true; hinted = true; board.setShapes([{ orig: p.sol[k].slice(0, 2), brush: 'green' }]); }], ['Voir la solution', () => end(false)]]);
    function end(ok) {
      board.setMovable('none');
      const best = node.t?.[0];
      ui.status(ok ? 'ok' : 'ko', ok ? (hinted ? 'Trouvé, avec un indice.' : failed ? 'Trouvé, après une erreur.' : 'Bravo, tu as trouvé !') : `La solution : <b>${escapeHtml(movesText(solSans, node.ply))}</b>`);
      if (!ok) board.setShapes([board.arrow(p.sol[k] || p.sol[0], 'green')]);
      const after = getNode(p.node).ch.find(c => c.u === p.sol[0]);
      ui.info(`${after?.c ? `<p style="margin:0 0 .4rem">${md(after.c)}</p>` : ''}<div class="small muted">Stockfish après l'erreur : <span class="ev ${evalClass(p.gain)}">${fmtEval(p.gain)}</span>${best ? ` · ligne : ${escapeHtml(movesText(best[2].split(' ').slice(0, 6), node.ply))}` : ''}</div>`);
      resolve(ok && !failed);
    }
    board.opts.onMove = async (mv) => {
      if (!isAlive()) return;
      const uci = mv.from + mv.to;
      const target = p.sol[k];
      let good = uci === target.slice(0, 4);
      if (!good && k === 0 && node.t?.length) {
        // accepte un autre coup presque aussi fort que le meilleur (selon Stockfish)
        const sign = op.color === 'white' ? 1 : -1;
        const bestV = evalNum(node.t[0][1]) * sign;
        const mine = node.t.find(t => t[0] === mv.san);
        if (mine && bestV - evalNum(mine[1]) * sign <= 0.3 && evalNum(mine[1]) * sign >= 1) good = true;
      }
      if (!good) {
        board.flash('ko'); failed = true;
        board.setMovable('none');
        ui.status('ko', `${escapeHtml(san(mv.san))} n'est pas le bon coup. Réessaie ou regarde la solution.`);
        setTimeout(() => { if (!isAlive()) return; board.setFen(cur.f, cur.u); board.setMovable(op.color); }, 700);
        return;
      }
      board.flash('ok');
      const nextNode = cur.ch.find(c => c.u.slice(0, 4) === uci) || null;
      k++;
      if (k >= p.sol.length || !nextNode) { end(true); return; }
      board.setMovable('none');
      await sleep(450);
      if (!isAlive()) return;
      const reply = nextNode.ch.find(c => c.u === p.sol[k]);
      if (!reply) { end(true); return; }
      board.setFen(reply.f, reply.u); k++; cur = reply;
      if (k >= p.sol.length) { end(true); return; }
      ui.status('turn', `${escapeHtml(san(reply.s))} : continue !`);
      board.setMovable(op.color);
    };
  });
}

// --------------------------------------------------------------- 4. meilleur coup de l'ordi
async function runEngine(ui, opts, isAlive, again) {
  const pool = userPositions(opts.ops).filter(n => n.t?.length);
  if (!pool.length) { ui.status('info', 'Aucune position analysée.'); return; }
  const results = []; let last = null;
  for (let k = 0; k < opts.size; k++) {
    if (!isAlive()) return;
    ui.progress(k, opts.size, results.filter(r => r.ok).length);
    const node = weightedPick(pool.filter(n => n !== last), n => {
      const it = getItem('engine', n.i);
      const differs = n.ch[0] && n.t[0][0] !== n.ch[0].s ? 2 : 1; // positions où l'ordi diffère du répertoire : plus instructives
      return (!it ? 2 : isDue(it) ? 4 : 1 / (1 + it.box)) * differs;
    });
    last = node;
    const ok = await askEngine(ui, node, isAlive);
    if (ok === null) return;
    results.push({ ok, label: `${escapeHtml(node.op.short)} · ${escapeHtml(movesText(pathTo(node).map(n => n.s)) || 'départ')}` });
    const go = await waitNext(ui, node);
    if (!go || !isAlive()) return;
  }
  summary(ui, results, 'ordi', again);
}

function askEngine(ui, node, isAlive) {
  const op = node.op; const sign = op.color === 'white' ? 1 : -1;
  const best = node.t[0]; const bestV = evalNum(best[1]) * sign;
  return new Promise(resolve => {
    board.setOrientation(op.color);
    board.setFen(node.f, node.u);
    board.setMovable(op.color);
    ui.$('#title').textContent = `${op.name} · ${nameOf(node)}`;
    ui.$('#subtitle').textContent = 'Quel coup Stockfish préfère-t-il ?';
    const path = pathTo(node);
    ui.$('#moves').textContent = path.length ? movesText(path.map(n => n.s)) : 'Position de départ';
    ui.info(''); ui.actions([]);
    ui.status('turn', `Trait aux ${colorName(op.color)} : trouve le meilleur coup de l'ordi.`);
    ui.tools([['Voir la réponse', () => done(null, null)]]);
    const table = (extra) => `<table class="data"><thead><tr><th>Coup</th><th>Éval</th><th>Suite</th></tr></thead><tbody>${node.t.map(([s, e, pv]) => `<tr><td><b>${escapeHtml(san(s))}</b>${node.ch[0]?.s === s ? ' <span class="tag good">répertoire</span>' : ''}</td><td>${fmtEval(e)}</td><td class="small muted">${escapeHtml(movesText(pv.split(' ').slice(1, 6), node.ply + 1))}</td></tr>`).join('')}${extra || ''}</tbody></table>`;
    async function done(playedSan, playedFen) {
      board.setMovable('none');
      let ok = false; let extra = '';
      if (playedSan) {
        const inTop = node.t.find(t => t[0] === playedSan);
        let v;
        if (inTop) v = evalNum(inTop[1]) * sign;
        else {
          ui.status('info', `Stockfish évalue ${escapeHtml(san(playedSan))}…`);
          const r = await engine.analyse(playedFen, { depth: 14, multipv: 1 }).catch(() => null);
          if (!isAlive()) return;
          if (r?.lines?.[0]) { v = evalNum(r.lines[0].e) * sign; extra = `<tr><td><b>${escapeHtml(san(playedSan))}</b> <span class="tag">ton coup</span></td><td>${fmtEval(r.lines[0].e)}</td><td class="small muted">${escapeHtml(movesText(r.lines[0].san.slice(0, 5), node.ply + 1))}</td></tr>`; }
        }
        const loss = v === undefined ? 9 : bestV - v;
        ok = loss <= 0.25;
        const msg = playedSan === best[0] ? `Parfait : <b>${escapeHtml(san(best[0]))}</b> est le coup de Stockfish !` : ok ? `Très bien : ${escapeHtml(san(playedSan))} est presque aussi fort que ${escapeHtml(san(best[0]))} (écart ${loss.toFixed(2).replace('.', ',')}).` : `${escapeHtml(san(playedSan))} perd ${loss >= 9 ? 'beaucoup' : loss.toFixed(2).replace('.', ',') + ' pion' + (loss >= 2 ? 's' : '')}. Stockfish joue <b>${escapeHtml(san(best[0]))}</b>.`;
        ui.status(ok ? 'ok' : 'ko', msg);
      } else ui.status('info', `Stockfish joue <b>${escapeHtml(san(best[0]))}</b>.`);
      review('engine', node.i, ok ? 'ok' : 'ko');
      board.setFen(node.f, node.u);
      const bu = new Chess(node.f).move(best[0]);
      board.setShapes([board.arrow(bu.from + bu.to, 'blue'), ...(node.ch[0] && node.ch[0].s !== best[0] ? [board.arrow(node.ch[0].u, 'green')] : [])]);
      const rep = node.ch[0];
      ui.info(`${table(extra)}${rep ? `<p class="small" style="margin:.6rem 0 0">${rep.s === best[0] ? '✅ Le coup de ton répertoire est aussi celui de l\'ordi.' : `📘 Ton répertoire joue <b>${escapeHtml(san(rep.s))}</b> (flèche verte, ${fmtEval(rep.e)}) : un choix pratique${rep.l >= 0.5 ? ', mais objectivement moins fort' : ' presque aussi bon'}.`}</p>` : ''}`);
      resolve(ok);
    }
    board.opts.onMove = (mv) => { if (isAlive()) done(mv.san, board.fen); };
  });
}

// --------------------------------------------------------------- 5. cartes
const CARD_FIELDS = [
  ['objectives', 'Quels sont les objectifs de cette ouverture ?'],
  ['planShort', 'Quel est le plan à court terme (les premiers coups) ?'],
  ['planMedium', 'Quel est le plan à moyen terme (milieu de partie) ?'],
  ['traps', 'Quels pièges faut-il connaître ?'],
  ['mistakes', 'Quelles erreurs faut-il éviter ?'],
];
async function runCards(app, opts, isAlive, again) {
  const ui = layout(app, 'cartes', false);
  const cards = openings.filter(o => opts.ops.includes(o.id)).flatMap(o => CARD_FIELDS.map(([f, q]) => ({ id: `${o.id}:${f}`, op: o, f, q })));
  const now = Date.now();
  const due = shuffle(cards.filter(c => isDue(getItem('cards', c.id), now)));
  const fresh = shuffle(cards.filter(c => !getItem('cards', c.id)));
  const rest = shuffle(cards.filter(c => { const it = getItem('cards', c.id); return it && !isDue(it, now); }));
  const queue = [...due, ...fresh, ...rest].slice(0, opts.size);
  const results = [];
  const area = ui.$('#card-area');
  if (!queue.length) { area.innerHTML = '<p class="muted">Aucune carte à réviser.</p>'; return; }
  for (let k = 0; k < queue.length; k++) {
    if (!isAlive()) return;
    ui.progress(k, queue.length, results.filter(r => r.ok).length);
    const c = queue[k];
    const grade = await new Promise(res => {
      area.innerHTML = `<div class="panel flashcard" style="max-width:760px">
        <div><span class="tag ${c.op.color}">${c.op.color === 'white' ? 'Blancs' : 'Noirs'}</span> <b>${escapeHtml(c.op.name)}</b> <span class="muted small">${escapeHtml(c.op.moves)}</span></div>
        <div class="q">${escapeHtml(c.q)}</div>
        <p class="muted small">Réponds de tête (ou à voix haute), puis retourne la carte.</p>
        <div id="back" class="hidden"><ul>${c.op[c.f].map(i => `<li>${md(i)}</li>`).join('')}</ul></div>
        <div class="btn-row" id="btns"><button class="btn primary" id="flipc">Retourner la carte</button></div></div>`;
      const show = () => {
        area.querySelector('#back').classList.remove('hidden');
        const btns = area.querySelector('#btns'); btns.innerHTML = '';
        for (const [label, g, cls] of [['Je savais ✅', 'ok', 'primary'], ['À moitié', 'hard', ''], ['À revoir ❌', 'ko', '']]) {
          const b = document.createElement('button'); b.className = 'btn ' + cls; b.textContent = label; b.addEventListener('click', () => res(g)); btns.appendChild(b);
        }
        setKeys({ 1: () => res('ok'), 2: () => res('hard'), 3: () => res('ko') });
      };
      area.querySelector('#flipc').addEventListener('click', show);
      setKeys({ ' ': show, Enter: show });
    });
    if (!isAlive()) return;
    review('cards', c.id, grade);
    results.push({ ok: grade !== 'ko', label: `${escapeHtml(c.op.short)} · ${escapeHtml(c.q)}` });
  }
  summary(ui, results, 'cartes', again);
}
