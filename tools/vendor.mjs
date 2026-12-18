// Copie les bibliothèques tierces depuis node_modules vers vendor/ (à relancer après npm install).
import fs from 'node:fs';
const copies = [
  ['node_modules/chess.js/dist/esm/chess.js', 'vendor/chess.js'],
  ['node_modules/chess.js/LICENSE', 'vendor/LICENSE-chess.js.txt'],
  ['node_modules/chessground/dist/chessground.min.js', 'vendor/chessground.min.js'],
  ['node_modules/chessground/assets/chessground.base.css', 'vendor/chessground.base.css'],
  ['node_modules/chessground/assets/chessground.brown.css', 'vendor/chessground.brown.css'],
  ['node_modules/chessground/assets/chessground.cburnett.css', 'vendor/chessground.cburnett.css'],
  ['node_modules/chessground/LICENSE', 'vendor/LICENSE-chessground.txt'],
  ['node_modules/stockfish/bin/stockfish-19-lite-single.js', 'vendor/stockfish/stockfish-19-lite-single.js'],
  ['node_modules/stockfish/bin/stockfish-19-lite-single.wasm', 'vendor/stockfish/stockfish-19-lite-single.wasm'],
  ['node_modules/stockfish/Copying.txt', 'vendor/stockfish/COPYING-stockfish.txt'],
];
fs.mkdirSync('vendor/stockfish', { recursive: true });
for (const [from, to] of copies) { fs.copyFileSync(from, to); console.log(to); }
