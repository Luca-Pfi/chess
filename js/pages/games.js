// Mes parties : import chess.com et comparaison avec le répertoire (façon openingtree).
import { fetchGames, analyseGames, openingLabel } from '../games-data.js';
import { loadGames, saveGames } from '../store.js';
import { escapeHtml, san, movesText, qs } from '../util.js';
import { Chess } from '../board.js';

const DEFAULT_USER = 'notkaa';
let tcFilter = 'all';

export function render(app) {
  const data = loadGames();
  app.innerHTML = `
  <h1>Mes parties chess.com</h1>
  <p class="muted">Importe tes parties publiques depuis chess.com pour voir où tu quittes ta théorie, quelles réponses adverses tu n'as pas encore préparées, et ton score par ouverture. Les données restent dans ton navigateur.</p>
  <div class="panel">
    <div class="btn-row" style="align-items:flex-end">
      <label class="field small muted" style="display:flex;flex-direction:column;gap:.3rem">Pseudo chess.com<input type="text" id="user" value="${escapeHtml(data?.user || DEFAULT_USER)}"></label>
      <label class="field small muted" style="display:flex;flex-direction:column;gap:.3rem">Période
        <select id="months">${[[1, '1 mois'], [3, '3 mois'], [6, '6 mois'], [12, '12 mois'], [24, '2 ans']].map(([v, l]) => `<option value="${v}" ${(data?.months || 3) === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <button class="btn primary" id="import">${data ? 'Mettre à jour' : 'Importer mes parties'}</button>
    </div>
    <div id="import-status" class="small muted" style="margin-top:.6rem">${data ? `${data.games.length} parties de ${escapeHtml(data.user)} importées le ${new Date(data.fetched).toLocaleString('fr-FR')}.` : ''}</div>
  </div>
  <div id="results"></div>`;
  app.querySelector('#import').addEventListener('click', () => doImport(app));
  if (data) renderResults(app.querySelector('#results'), data);
}

async function doImport(app) {
  const user = app.querySelector('#user').value.trim();
  const months = +app.querySelector('#months').value;
  const st = app.querySelector('#import-status');
  const btn = app.querySelector('#import');
  if (!user) return;
  btn.disabled = true;
  st.textContent = 'Connexion à chess.com…';
  try {
    const data = await fetchGames(user, months, (i, n) => { st.textContent = `Téléchargement des archives : ${i}/${n}…`; });
    const saved = saveGames(data);
    st.textContent = `${data.games.length} parties importées.${saved ? '' : ' (Trop de données pour les sauvegarder : elles seront perdues au rechargement.)'}`;
    renderResults(app.querySelector('#results'), data);
  } catch (e) {
    st.innerHTML = `<span class="notice" style="display:inline-block">Import impossible : ${escapeHtml(e.message)}. Vérifie le pseudo et ta connexion (l'API publique de chess.com doit être accessible).</span>`;
  } finally { btn.disabled = false; }
}

const pct = (s) => s.n ? Math.round(100 * (s.w + s.d / 2) / s.n) : 0;
const scoreBar = (s) => `<div class="score-bar" title="${s.w} V · ${s.d} N · ${s.l} D"><span class="w" style="width:${100 * s.w / s.n}%"></span><span class="d" style="width:${100 * s.d / s.n}%"></span><span class="l" style="width:${100 * s.l / s.n}%"></span></div>`;
const analysisLink = (moves, color) => `#/analyse?${qs({ moves: moves.join(' '), o: color })}`;

function renderResults(el, data) {
  const tcs = [...new Set(data.games.map(g => g.tc))];
  const res = analyseGames(data, { tc: tcFilter });
  const rows = Object.entries(res.byOpening).sort((a, b) => b[1].n - a[1].n);
  const devs = [...res.deviations.values()].sort((a, b) => b.count - a.count);
  const novs = [...res.novelties.values()].sort((a, b) => b.count - a.count);
  const novIn = novs.filter(n => n.op); const novOut = novs.filter(n => !n.op);
  const total = res.games.length;
  const devIds = [...new Set(devs.filter(d => d.node).map(d => d.node.i))];
  el.innerHTML = `
  <div class="btn-row" style="margin:1rem 0">
    <span class="muted small" style="align-self:center">Cadence :</span>
    ${['all', ...tcs].map(t => `<button class="btn small ${t === tcFilter ? 'primary' : ''}" data-tc="${t}">${{ all: 'Toutes', bullet: 'Bullet', blitz: 'Blitz', rapid: 'Rapide', daily: 'Par jour' }[t] || t}</button>`).join('')}
  </div>
  <div class="panel"><h3>Score par ouverture (${total} parties)</h3>
    <table class="data"><thead><tr><th>Ouverture</th><th>Parties</th><th>Résultats</th><th>Score</th><th>Profondeur moyenne dans la théorie</th><th>Écarts</th></tr></thead><tbody>
    ${rows.map(([k, s]) => `<tr><td>${k.startsWith('_') ? `<span class="muted">${escapeHtml(openingLabel(k))}</span>` : `<a href="#/ouverture/${k}">${escapeHtml(openingLabel(k))}</a>`}</td><td>${s.n}</td><td>${scoreBar(s)}</td><td>${pct(s)} %</td><td>${(s.depth / s.n / 2).toFixed(1).replace('.', ',')} coups</td><td>${s.dev || ''}</td></tr>`).join('')}
    </tbody></table></div>

  <div class="panel"><h3>❌ Tes écarts par rapport au répertoire</h3>
    <p class="small muted">Positions de ton répertoire où tu as joué un autre coup que celui prévu.${devIds.length ? ` <a class="btn small primary" href="#/entrainement/positions?${qs({ ids: devIds.join(',') })}">Entraîner ces ${devIds.length} positions</a>` : ''}</p>
    ${devs.length ? `<table class="data"><thead><tr><th>Position</th><th>Tu as joué</th><th>Répertoire</th><th>Fois</th><th>Score</th><th></th></tr></thead><tbody>
    ${devs.slice(0, 40).map(d => `<tr><td class="small">${escapeHtml(movesText(sansOf(d.moves)) || 'départ')}</td><td><b>${escapeHtml(san(d.played))}</b></td><td><b style="color:var(--accent-2)">${escapeHtml(san(d.expected || '?'))}</b></td><td>${d.count}</td><td>${Math.round(100 * d.score / d.count)} %</td>
      <td><div class="btn-row"><a class="btn small" href="${analysisLink(d.moves, d.color)}">Analyser</a>${d.op ? `<a class="btn small" href="#/ouverture/${d.op.id}?tab=explorer&node=${d.node?.i || ''}">Théorie</a>` : ''}</div></td></tr>`).join('')}
    </tbody></table>` : '<p class="muted">Aucun écart : tu joues ton répertoire à la perfection 👏</p>'}</div>

  <div class="panel"><h3>🧭 Réponses adverses non prévues dans tes ouvertures</h3>
    <p class="small muted">L'adversaire est sorti de ta théorie : ce sont les lignes à préparer en priorité.</p>
    ${novIn.length ? novTable(novIn) : '<p class="muted">Rien à signaler.</p>'}</div>

  <div class="panel"><h3>🚪 Ouvertures adverses non couvertes</h3>
    <p class="small muted">Parties sorties du répertoire avant d'entrer dans une de tes ouvertures (par exemple 1.e4 g6 ou 1.c4 avec les Noirs).</p>
    ${novOut.length ? novTable(novOut) : '<p class="muted">Rien à signaler.</p>'}</div>

  <div class="panel"><h3>Dernières parties</h3>
    <table class="data"><thead><tr><th>Date</th><th>Couleur</th><th>Adversaire</th><th>Résultat</th><th>Ouverture</th><th>Sortie de théorie</th><th></th></tr></thead><tbody>
    ${res.games.slice(0, 30).map(g => `<tr><td class="small">${new Date(g.t * 1000).toLocaleDateString('fr-FR')}</td><td><span class="tag ${g.c === 'w' ? 'white' : 'black'}">${g.c === 'w' ? 'Blancs' : 'Noirs'}</span></td><td>${escapeHtml(g.opp)} <span class="muted small">${g.oe || ''}</span></td>
      <td>${g.r === 1 ? '<span class="tag good">victoire</span>' : g.r === 0.5 ? '<span class="tag">nulle</span>' : '<span class="tag bad">défaite</span>'}</td>
      <td class="small">${escapeHtml(g.op ? openingLabel(g.op) : '–')}</td>
      <td class="small">${eventText(g)}</td>
      <td><div class="btn-row"><a class="btn small" href="${analysisLink(g.m.split(' ').slice(0, 30), g.c === 'w' ? 'white' : 'black')}">Analyser</a><a class="btn small" href="${escapeHtml(g.url)}" target="_blank" rel="noopener">chess.com</a></div></td></tr>`).join('')}
    </tbody></table></div>`;
  el.querySelectorAll('[data-tc]').forEach(b => b.addEventListener('click', () => { tcFilter = b.dataset.tc; renderResults(el, data); }));
}

function novTable(list) {
  return `<table class="data"><thead><tr><th>Position</th><th>Coup adverse</th><th>Fois</th><th>Ton score</th><th></th></tr></thead><tbody>
    ${list.slice(0, 30).map(n => `<tr><td class="small">${escapeHtml(movesText(sansOf(n.moves)) || 'départ')}</td><td><b>${escapeHtml(san(n.played))}</b></td><td>${n.count}</td><td>${Math.round(100 * n.score / n.count)} %</td>
      <td><a class="btn small" href="${analysisLink([...n.moves, n.playedUci], n.color)}">Analyser</a></td></tr>`).join('')}
  </tbody></table>`;
}

function eventText(g) {
  const e = g.event;
  const num = (ply) => `${Math.floor(ply / 2) + 1}${ply % 2 ? '…' : '.'}`;
  if (!e) return `<span class="muted">fin de théorie au coup ${Math.floor(g.depth / 2) + 1}</span>`;
  if (e.type === 'deviation') return `<span style="color:#f08a7e">${num(e.ply)}${escapeHtml(san(e.played))}</span> au lieu de ${escapeHtml(san(e.expected || '?'))}`;
  return `adversaire : ${num(e.ply)}${escapeHtml(san(e.played))}`;
}

function sansOf(ucis) {
  const c = new Chess(); const out = [];
  for (const u of ucis) { try { out.push(c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san); } catch { break; } }
  return out;
}
