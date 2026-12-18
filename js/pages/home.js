import { openings, allLines, puzzles, engineInfo, generated, profile } from '../data.js';
import { md, escapeHtml } from '../util.js';
import { allItems, isDue, stats } from '../store.js';
import { opCard } from './common.js';

export function render(app) {
  const lines = allLines();
  const items = allItems('lines');
  const due = lines.filter(l => isDue(items[l.id])).length;
  const fresh = lines.filter(l => !items[l.id]).length;
  const mastered = lines.filter(l => items[l.id]?.box >= 3).length;
  const st = stats();
  app.innerHTML = `
  <section class="hero">
    <div>
      <h1>Ton répertoire d'ouvertures</h1>
      <p>Gambits et pièges vérifiés par Stockfish. Révise tes lignes avec la répétition espacée, trouve le meilleur coup de l'ordi et relis le plan de chaque ouverture.</p>
      <div class="btn-row">
        <a class="btn primary" href="#/entrainement/lignes">${due ? `Réviser ${due} ligne${due > 1 ? 's' : ''}` : 'Apprendre des lignes'}</a>
        <a class="btn" href="#/entrainement/pieges">Pièges et coups de l'ordi</a>
        <a class="btn" href="#/analyse">Échiquier d'analyse</a>
      </div>
    </div>
    <div class="panel">
      <div class="stats">
        <div class="stat"><b>${mastered}/${lines.length}</b><span>lignes maîtrisées</span></div>
        <div class="stat"><b>${due}</b><span>à réviser</span></div>
        <div class="stat"><b>${fresh}</b><span>jamais vues</span></div>
        <div class="stat"><b>${st.reviewsToday}</b><span>exercices aujourd'hui${st.reviewsToday ? ` (${Math.round(100 * st.successToday / st.reviewsToday)} % réussis)` : ''}</span></div>
      </div>
      <p class="small muted" style="margin:.8rem 0 0">${puzzles.length} exercices tactiques · ${engineInfo ? 'Analyse : ' + engineInfo : 'Analyse moteur non générée'}${generated ? ' · mis à jour le ' + new Date(generated).toLocaleDateString('fr-FR') : ''}</p>
    </div>
  </section>

  ${profile ? `<div class="section-title"><h2>Ton profil</h2><span class="tag">${profile.games} parties chess.com · ${escapeHtml(profile.period)}</span></div>
  <div class="plan-grid two">
    <div class="panel"><h3>♟️ Ton style</h3><ul>${profile.style.map(t => `<li>${md(t)}</li>`).join('')}</ul>
      <p class="small muted" style="margin:.4rem 0 0">Elo : rapide ${profile.ratings.rapide} · blitz ${profile.ratings.blitz} · bullet ${profile.ratings.bullet} (${escapeHtml(profile.timeControls)}).</p></div>
    <div class="panel"><h3>💪 Points forts</h3><ul>${profile.strengths.map(t => `<li>${md(t)}</li>`).join('')}</ul>
      <h3 style="margin-top:.8rem">🔧 À travailler en priorité</h3><ul>${profile.toWork.map(t => `<li>${md(t)}</li>`).join('')}</ul>
      <p class="small muted" style="margin:.4rem 0 0">${md(profile.outside)}</p></div>
  </div>` : ''}

  <div class="section-title"><h2>Avec les Blancs</h2><span class="tag white">1.e4</span></div>
  <div class="grid cols-3">${openings.filter(o => o.color === 'white').map(opCard).join('')}</div>

  <div class="section-title"><h2>Avec les Noirs</h2><span class="tag black">1...e5 / contre 1.d4</span></div>
  <div class="grid cols-3">${openings.filter(o => o.color === 'black').map(opCard).join('')}</div>

  <div class="section-title"><h2>Modes d'entraînement</h2></div>
  <div class="grid cols-3">
    <a class="mode-card" href="#/entrainement/lignes"><span class="ico">🧠</span><h3>Mémoire : les lignes</h3><p>L'ordi joue les coups adverses, tu joues ton répertoire. Les lignes ratées reviennent plus souvent.</p></a>
    <a class="mode-card" href="#/entrainement/positions"><span class="ico">🎯</span><h3>Quiz de positions</h3><p>Une position au hasard de ton répertoire : retrouve ton coup.</p></a>
    <a class="mode-card" href="#/entrainement/pieges"><span class="ico">⚡</span><h3>Pièges : punis l'erreur</h3><p>L'adversaire vient de se tromper dans ton ouverture : trouve la réfutation.</p></a>
    <a class="mode-card" href="#/entrainement/ordi"><span class="ico">🤖</span><h3>Meilleur coup de l'ordi</h3><p>Trouve le coup de Stockfish dans les positions de tes ouvertures, même quand il diffère du répertoire.</p></a>
    <a class="mode-card" href="#/entrainement/cartes"><span class="ico">🗂️</span><h3>Cartes : plans et objectifs</h3><p>Révise les plans à court et moyen terme et les objectifs de chaque ouverture.</p></a>
    <a class="mode-card" href="#/parties"><span class="ico">📊</span><h3>Mes parties chess.com</h3><p>Importe tes parties (notkaa) : où tu sors de ta théorie, et quelles lignes adverses il te manque.</p></a>
  </div>`;
}
