// Profil de jeu tiré des parties chess.com publiques de notkaa (API publique chess.com).
// Mis à jour à la main : la page « Mes parties » du site refait l'analyse en direct.
export const PROFILE = {
  user: 'notkaa',
  period: 'janvier 2025 – décembre 2026',
  games: 1390,
  timeControls: 'surtout du blitz (844 parties) et du rapide (295)',
  ratings: { rapide: 1733, blitz: 1373, bullet: 1231 },
  style: [
    "**Joueur d'attaque** : 1.e4 à chaque partie avec les Blancs, et des gambits dès les premiers coups (Tennison, Smith-Morra, gambit de Vienne, Orthoschnapp).",
    "Avec les Noirs, **1...e5 contre tout**, et l'Englund (1.d4 e5) contre 1.d4 : tu cherches le jeu ouvert même quand l'adversaire l'évite.",
    "**44 % de tes victoires arrivent avant le 25e coup** (305 sur 699) : les pièges d'ouverture sont ta principale arme. Ce site insiste donc sur les pièges… et sur les bonnes défenses de l'adversaire.",
  ],
  strengths: [
    "Partie viennoise : 244 parties, 58 %",
    "Deux cavaliers : 96 parties, 58 % (variante Fritz : 65 %)",
    "Gambit Tennison : 68 parties, 57 %",
  ],
  toWork: [
    "Gambit Orthoschnapp, 4.Db3 : 25 parties, 38 %",
    "Attaque Paulsen (5.Df3) : 12 parties, 37,5 %",
    "Gambit Jaenisch : 29 parties, 41 %",
    "Smith-Morra : 102 parties, 46 %",
    "Englund : 172 parties, 47 %",
  ],
  outside: "Hors de ton répertoire mais fréquent : contre 1...g6 (31 parties), 1...d6 (21) et 1...b6 (18) avec les Blancs ; contre la partie du fou 2.Fc4 (55), l'Écossaise 3.d4 (45) et les quatre cavaliers 3.Cc3 (35) avec les Noirs.",
};
