// Routeur (hash) et initialisation.
import { getSetting, setSetting } from './store.js';
import * as home from './pages/home.js';
import * as openingsPage from './pages/openings.js';
import * as opening from './pages/opening.js';
import * as train from './pages/train.js';
import * as analysis from './pages/analysis.js';
import * as games from './pages/games.js';

const app = document.getElementById('app');
let current = null;

const routes = [
  [/^\/?$/, home, 'home'],
  [/^\/ouvertures$/, openingsPage, 'ouvertures'],
  [/^\/ouverture\/([\w-]+)$/, opening, 'ouvertures'],
  [/^\/entrainement(?:\/([\w-]+))?$/, train, 'entrainement'],
  [/^\/analyse$/, analysis, 'analyse'],
  [/^\/parties$/, games, 'parties'],
];

function parseHash() {
  const h = location.hash.replace(/^#/, '') || '/';
  const [path, query = ''] = h.split('?');
  const params = Object.fromEntries(new URLSearchParams(query));
  return { path, params };
}

async function render() {
  const { path, params } = parseHash();
  try { current?.destroy?.(); } catch (e) { console.error(e); }
  current = null;
  window.scrollTo(0, 0);
  for (const [re, page, nav] of routes) {
    const m = path.match(re);
    if (m) {
      document.querySelectorAll('.nav a').forEach(a => a.classList.toggle('active', a.dataset.route === nav));
      app.innerHTML = '';
      current = page;
      try { await page.render(app, { args: m.slice(1), params }); }
      catch (e) { console.error(e); app.innerHTML = `<div class="panel"><h2>Oups</h2><p>Une erreur est survenue : ${e.message}</p></div>`; }
      return;
    }
  }
  app.innerHTML = '<div class="panel"><h2>Page introuvable</h2><p><a href="#/">Retour à l\'accueil</a></p></div>';
}

window.addEventListener('hashchange', render);

// menu mobile
const toggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('.nav');
toggle.addEventListener('click', () => { const open = nav.classList.toggle('open'); toggle.setAttribute('aria-expanded', open); });
nav.addEventListener('click', (e) => { if (e.target.tagName === 'A') nav.classList.remove('open'); });

// notation française / anglaise
const nt = document.getElementById('notation-toggle');
const refreshNt = () => { nt.textContent = getSetting('notation') === 'en' ? 'anglaise (N, B, R, Q, K)' : 'française (C, F, T, D, R)'; };
nt.addEventListener('click', () => { setSetting('notation', getSetting('notation') === 'en' ? 'fr' : 'en'); refreshNt(); render(); });
refreshNt();

if (!window.REPERTOIRE) app.innerHTML = '<div class="panel"><h2>Données manquantes</h2><p>Le fichier <code>data/repertoire.js</code> est introuvable. Lance <code>npm run build</code>.</p></div>';
else render();
