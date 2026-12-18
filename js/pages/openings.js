import { openings } from '../data.js';
import { opCard } from './common.js';

export function render(app) {
  app.innerHTML = `
  <h1>Les ouvertures</h1>
  <p class="muted">Clique sur une ouverture pour voir son plan de jeu, explorer ses lignes sur l'échiquier et t'entraîner.</p>
  <div class="section-title"><h2>Avec les Blancs</h2></div>
  <div class="grid cols-3">${openings.filter(o => o.color === 'white').map(opCard).join('')}</div>
  <div class="section-title"><h2>Avec les Noirs</h2></div>
  <div class="grid cols-3">${openings.filter(o => o.color === 'black').map(opCard).join('')}</div>`;
}
