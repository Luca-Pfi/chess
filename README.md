# ♞ Mon répertoire d'ouvertures

Un site pour **apprendre et réviser mon répertoire d'ouvertures aux échecs** (pseudo chess.com : `notkaa`).
C'est un site statique hébergé sur GitHub Pages : pas de compte, pas de serveur. La progression est enregistrée dans le navigateur.

👉 **Le site : <https://luca-pfi.github.io/chess/>**

## Le répertoire

| Couleur | Ouverture | Coups |
|---|---|---|
| Blancs | Gambit Tennison | 1.e4 d5 2.Cf3 dxe4 3.Cg5 (ou 1.Cf3 d5 2.e4) |
| Blancs | Gambit Smith-Morra | 1.e4 c5 2.d4 cxd4 3.c3 |
| Blancs | Partie viennoise, gambit de Vienne (attaque Paulsen) | 1.e4 e5 2.Cc3 Cf6 3.f4 d5 4.fxe5 Cxe4 5.Df3 |
| Blancs | Caro-Kann avec 3.Fd3 | 1.e4 c6 2.d4 d5 3.Fd3 |
| Blancs | Gambit Orthoschnapp (contre la Française) | 1.e4 e6 2.c4 d5 3.cxd5 exd5 4.Db3 |
| Noirs | Gambit Englund | 1.d4 e5 2.dxe5 Cc6 3.Cf3 De7 |
| Noirs | Gambit Jaenisch (Schliemann) contre l'Espagnole | 1.e4 e5 2.Cf3 Cc6 3.Fb5 f5 |
| Noirs | Défense des deux cavaliers, variante Fritz contre le Fried Liver | 1.e4 e5 2.Cf3 Cc6 3.Fc4 Cf6 4.Cg5 d5 5.exd5 Cd4 |

## Ce que fait le site

- **Ouvertures** : pour chaque ouverture, une fiche avec les objectifs, le plan à court terme (les premiers coups) et à moyen terme (le milieu de partie), les structures de pions, les pièges à connaître et les erreurs à éviter. Elle donne aussi l'avis honnête de l'ordi sur la ligne.
- **Explorateur** : l'arbre complet des lignes sur un échiquier, avec les commentaires. Chaque position a été analysée par Stockfish 16 (profondeur 18, 3 meilleurs coups). La flèche verte montre le coup du répertoire, la bleue le meilleur coup de l'ordi. Les erreurs adverses sont repérées automatiquement (?!, ?, ??).
- **Entraînement**, en 5 modes :
  1. 🧠 **Lignes** : l'ordi joue les coups adverses, tu joues les tiens. Les lignes ratées reviennent plus souvent (répétition espacée, boîtes de Leitner).
  2. 🎯 **Quiz de positions** : une position au hasard, retrouve ton coup.
  3. ⚡ **Pièges** : l'adversaire vient de faire une erreur (selon Stockfish), trouve la punition.
  4. 🤖 **Meilleur coup de l'ordi** : trouve le coup que Stockfish préfère. Ce n'est pas toujours celui du répertoire !
  5. 🗂️ **Cartes** : révise les plans et les objectifs de tête.
- **Analyse** : un échiquier libre avec Stockfish 19 qui tourne dans le navigateur (WebAssembly). Il indique si la position fait partie de ton répertoire et ce que tu y as joué dans tes parties.
- **Ton profil** : sur l'accueil, ton style et tes résultats par ouverture, tirés de tes 1 390 parties chess.com (2025-2026). Chaque fiche d'ouverture a aussi un encart « Dans tes parties » avec tes écarts les plus fréquents.
- **Mes parties** : importe tes parties chess.com (API publique) pour voir ton score par ouverture, les moments où tu sors de la théorie et les réponses adverses que le répertoire ne couvre pas encore. Tu peux ensuite t'entraîner sur ces positions.

La notation est en français (R, D, T, F, C), avec un bouton en bas de page pour passer en notation anglaise.

## Lancer le site en local

Les modules ES ne marchent pas en `file://`, il faut donc un petit serveur :

```bash
python3 -m http.server 8000
```

Puis ouvrir <http://localhost:8000>.

## Modifier le répertoire

Les lignes sont dans `repertoire/*.pgn`, les textes (plans, objectifs, pièges…) dans `repertoire/openings.mjs`.

Règles d'écriture des PGN :
- Les coups sont en notation anglaise (`Nf3`, `Bc4`, `O-O`). Les commentaires `{...}` sont en français.
- **À ton tour de jouer, le premier coup écrit est celui du répertoire.** Les variantes `( ... )` sur tes coups sont des alternatives : elles apparaissent dans l'explorateur mais pas dans les exercices.
- Les variantes sur les coups adverses sont les réponses que tu dois connaître. Chacune devient une ligne d'entraînement.
- `{[%name Nom de la variante]}` donne un nom à une variante.
- Pas besoin d'écrire `!` ou `?` : les symboles sont calculés par Stockfish.

Puis, pour régénérer `data/repertoire.js` (il faut Node.js 18+ et Stockfish installé, par exemple avec `sudo apt install stockfish` ou `brew install stockfish`) :

```bash
npm install
```

```bash
npm run check
```

```bash
npm run build
```

- `npm run check` vérifie la légalité de tous les coups, sans moteur (quelques secondes).
- `npm run build` analyse toutes les positions avec Stockfish. Les analyses sont gardées dans `tools/engine-cache.json`, donc seules les nouvelles positions sont calculées. Options : `node tools/build.mjs --depth 20`, et `STOCKFISH_PATH=/chemin/vers/stockfish`.
- `npm run vendor` recopie chessground, chess.js et Stockfish WASM depuis `node_modules` vers `vendor/` (seulement pour changer de version).

Le build signale aussi les coups du répertoire que Stockfish juge nettement moins bons que son meilleur coup.

Ensuite, commite et pousse sur `main` : le site en ligne se met à jour tout seul en une minute environ, grâce à `.github/workflows/pages.yml`.

## Structure

```
index.html            page unique (routeur par hash)
css/style.css
js/                   application (modules ES, sans build)
  pages/              accueil, ouvertures, entraînement, analyse, mes parties
data/repertoire.js    répertoire généré + analyses Stockfish
repertoire/           sources : PGN, textes des plans, profil de jeu
tools/                build (parseur PGN, analyse Stockfish)
vendor/               chessground, chess.js, Stockfish 19 (WASM)
.github/workflows/    déploiement automatique sur GitHub Pages
```

## Crédits et licence

- [chessground](https://github.com/lichess-org/chessground) (GPL-3.0) : l'échiquier de lichess.
- [chess.js](https://github.com/jhlywa/chess.js) (BSD-2-Clause) : les règles du jeu.
- [Stockfish](https://stockfishchess.org/) et [stockfish.js](https://github.com/nmrugg/stockfish.js) (GPL-3.0) : le moteur.
- Pièces « cburnett » (CC BY-SA 3.0).

Comme chessground et Stockfish sont sous GPL, ce projet est distribué sous **GPL-3.0-or-later** (voir `LICENSE`).
