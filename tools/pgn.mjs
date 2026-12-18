// Parseur PGN minimal avec variantes et commentaires, pour les fichiers du répertoire.
// Produit un arbre { san, comment, name, children[] } validé ensuite avec chess.js.

export function tokenize(text) {
  const tokens = [];
  let i = 0;
  // retire les en-têtes [Tag "..."] en début de ligne
  text = text.replace(/^\s*\[[A-Za-z]+\s+"[^"]*"\]\s*$/gm, '');
  while (i < text.length) {
    const ch = text[i];
    if (/\s/.test(ch)) { i++; continue; }
    if (ch === '{') {
      const end = text.indexOf('}', i);
      if (end < 0) throw new Error('Commentaire non fermé à la position ' + i);
      tokens.push({ t: 'comment', v: text.slice(i + 1, end).trim() });
      i = end + 1; continue;
    }
    if (ch === '(' || ch === ')') { tokens.push({ t: ch }); i++; continue; }
    if (ch === ';') { const end = text.indexOf('\n', i); i = end < 0 ? text.length : end; continue; }
    let j = i;
    while (j < text.length && !/[\s{}()]/.test(text[j])) j++;
    const word = text.slice(i, j);
    i = j;
    if (/^\d+\.+$/.test(word)) continue;               // numéro de coup seul
    if (/^(1-0|0-1|1\/2-1\/2|\*)$/.test(word)) continue; // résultat
    if (/^\$\d+$/.test(word)) continue;                // NAG numérique ignoré
    const m = word.match(/^(?:\d+\.+)?(.+?)([!?]{1,2})?$/);
    if (!m || !m[1]) continue;
    tokens.push({ t: 'move', v: m[1], nag: m[2] || '' });
  }
  return tokens;
}

export function parseTree(text) {
  const tokens = tokenize(text);
  const root = { san: null, comment: '', name: '', children: [], parent: null };
  let pos = root;          // nœud dont on part pour le prochain coup
  let last = null;         // dernier coup joué dans la variante courante
  let pending = '';        // commentaire en attente (avant le 1er coup d'une variante)
  const stack = [];
  for (const tok of tokens) {
    if (tok.t === 'move') {
      let child = pos.children.find(c => c.san === tok.v);
      if (!child) {
        child = { san: tok.v, comment: '', name: '', children: [], parent: pos, nag: tok.nag };
        pos.children.push(child);
      }
      if (pending) { addComment(child, pending); pending = ''; }
      last = child; pos = child;
    } else if (tok.t === 'comment') {
      if (last) addComment(last, tok.v); else if (pos === root && stack.length === 0) addComment(root, tok.v); else pending += (pending ? ' ' : '') + tok.v;
    } else if (tok.t === '(') {
      stack.push({ pos, last });
      if (!last) throw new Error('Variante sans coup précédent');
      pos = last.parent; last = null;
    } else if (tok.t === ')') {
      const s = stack.pop();
      if (!s) throw new Error('Parenthèse fermante en trop');
      pos = s.pos; last = s.last;
    }
  }
  if (stack.length) throw new Error('Variante non fermée');
  return root;
}

function addComment(node, text) {
  // directives : [%name Nom de la ligne]
  text = text.replace(/\[%name\s+([^\]]+)\]/g, (_, n) => { node.name = n.trim(); return ''; }).trim();
  if (text) node.comment = node.comment ? node.comment + ' ' + text : text;
}
