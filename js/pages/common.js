// Morceaux d'interface partagés entre les pages.
import { openings } from '../data.js';
import { getItem, isDue, isMastered } from '../store.js';
import { escapeHtml } from '../util.js';

export function openingProgress(op) {
  const total = op.lines.length;
  let mastered = 0, seen = 0, due = 0;
  for (const l of op.lines) {
    const it = getItem('lines', l.id);
    if (it) { seen++; if (isMastered(it)) mastered++; if (isDue(it)) due++; }
  }
  return { total, mastered, seen, due, pct: total ? Math.round(100 * mastered / total) : 0 };
}

export function opCard(op) {
  const p = openingProgress(op);
  return `<a class="op-card" href="#/ouverture/${op.id}">
    <div class="btn-row" style="justify-content:space-between;align-items:center">
      <span class="tag ${op.color}">${op.color === 'white' ? 'Blancs' : 'Noirs'}</span>
      <span class="muted small">${escapeHtml(op.eco)}</span>
    </div>
    <h3>${escapeHtml(op.name)}</h3>
    <div class="moves">${escapeHtml(op.moves)}</div>
    <p>${escapeHtml(op.tagline)}</p>
    <div class="progress" title="Lignes maîtrisées"><span style="width:${p.pct}%"></span></div>
    <div class="meta"><span>${p.mastered}/${p.total} lignes maîtrisées</span>${p.due ? `<span class="tag bad">${p.due} à réviser</span>` : p.seen ? '<span class="tag good">à jour</span>' : '<span class="tag">nouveau</span>'}</div>
  </a>`;
}

export function openingChips(selected, name = 'op') {
  const sel = new Set(selected);
  const group = (color, label) => `<div class="small muted" style="margin:.3rem 0">${label}</div><div class="chips">${openings.filter(o => o.color === color).map(o =>
    `<label class="chip ${sel.has(o.id) ? 'on' : ''}"><input type="checkbox" name="${name}" value="${o.id}" ${sel.has(o.id) ? 'checked' : ''}> ${escapeHtml(o.short)}</label>`).join('')}</div>`;
  return group('white', 'Avec les Blancs') + group('black', 'Avec les Noirs');
}
export function bindChips(root) {
  root.querySelectorAll('.chip input').forEach(inp => inp.addEventListener('change', () => inp.closest('.chip').classList.toggle('on', inp.checked)));
}
export const checkedValues = (root, name = 'op') => [...root.querySelectorAll(`input[name="${name}"]:checked`)].map(i => i.value);
