// Métadonnées et plans de jeu de chaque ouverture du répertoire.
// Notation française dans les textes : R = Roi, D = Dame, T = Tour, F = Fou, C = Cavalier.
// Les lignes (coups) sont dans les fichiers .pgn correspondants (notation anglaise standard).

export const OPENINGS = [
  {
    id: 'tennison', pgn: 'tennison.pgn', color: 'white', eco: 'A06 / B01',
    games: { summary: "68 parties, 57 %", notes: [
      "Tu arrives toujours au Tennison par 1.e4 d5 2.Cf3, jamais par 1.Cf3.",
      "Contre 3...Cf6, tu joues surtout 4.d3 (le piège 5...h6 ?? 6.Cxf7) : l'ordi préfère **4.Fc4 !** (-0,5 au lieu de -1,3). Après 4.d3 exd3 5.Fxd3, la réponse 5...Cc6 t'a posé problème (37 %).",
      "Contre 3...Dd5 4.d3 exd3, tu reprends 5.Fxd3 : joue plutôt **5.Cc3 !** avec tempo sur la dame."
    ] },
    name: 'Gambit Tennison', short: 'Tennison',
    moves: '1.e4 d5 2.Cf3 dxe4 3.Cg5',
    tagline: 'Contre la Scandinave : on offre e4 pour attaquer f7 dès le 3e coup.',
    verdict: "Objectivement douteux (Stockfish donne environ -1 après 2...dxe4 3.Cg5 e5). Mais en blitz, les coups naturels des Noirs (4...Cc6 ?, 4...h6 ?, 4...Ff5 ?) perdent souvent sur le champ. Il faut connaître la seule bonne défense, 4...e6, et ce qu'on fait contre elle.",
    intro: "Le Tennison transforme la Scandinave en partie ouverte où les Blancs attaquent f7 avec Cg5 et Fc4. Le pion e4 donné est presque toujours récupéré (Cc3, Te1, Cgxe4), et pendant que les Noirs s'occupent de le garder, ils oublient leur roi.",
    objectives: [
      "Mettre la pression sur f7 tout de suite avec Cg5 + Fc4.",
      "Récupérer le pion e4 avec Cc3, puis Cgxe4 ou Te1.",
      "Garder l'avance de développement : roquer vite et ouvrir le jeu (d3/d4).",
      "Punir chaque coup passif : Fxf7+ et Ce6 sont les motifs à connaître par cœur.",
    ],
    planShort: [
      "Coups 3 à 6 : Cg5, Fc4, Cc3. Contre 3...Cf6, joue 4.Fc4 : c'est le meilleur coup de l'ordi et il tend plusieurs pièges.",
      "Si les Noirs jouent 4...e6 (la seule bonne défense), joue 5.Cc3 puis 0-0, Te1 et reprends e4 avec un cavalier.",
      "Contre 3...e5 (le meilleur coup des Noirs), reprends tout de suite avec 4.Cxe4 et développe : Fc4, Cec3, d3, 0-0.",
      "Ne recule jamais le Cg5 sans raison : il est ta pièce d'attaque.",
    ],
    planMedium: [
      "Une fois e4 récupéré : d4, Ff4 ou Fg5, De2 et Td1. Tu as des pièces plus actives.",
      "Les Noirs auront souvent un pion e6 un peu passif et un fou c8 enfermé : vise e6 et la case e5 pour un cavalier.",
      "Si les Noirs ont joué ...f5, le pion e6 devient faible : Te1, Cg3 et parfois f4-f5.",
      "En finale, ta structure est saine (aucun pion faible) : tu peux simplifier sans crainte.",
    ],
    structures: [
      "Pièce clé : le fou c4 sur la diagonale a2-g8 (f7 puis e6).",
      "Case clé : e5 pour un cavalier après d4.",
      "Si les Noirs jouent ...e5 : leur pion e5 peut devenir une cible (d3, Fe3, f4).",
    ],
    traps: [
      "4.Fc4 Cc6 ? 5.Fxf7+ Rd7 6.Ce6 ! : la dame noire est piégée.",
      "4.Fc4 h6 ? 5.Fxf7+ Rd7 6.Ce6 ! : même motif.",
      "4.Fc4 Ff5 ? 5.Fxf7+ ! : le roi noir reste coincé au centre.",
      "4.d3 exd3 5.Fxd3 h6 ?? 6.Cxf7 ! Rxf7 7.Fg6+ !! et 8.Dxd8 : le piège classique du Tennison.",
    ],
    mistakes: [
      "Jouer 4.d3 contre un adversaire qui connaît 4...Fg4 ! : les Noirs sont mieux.",
      "Oublier de récupérer le pion : sans e4, le gambit n'a pas de compensation durable.",
      "Lancer Cxf7 sans calcul : contre la défense 4...e6, il faut un plan calme (Cc3, 0-0, Te1).",
    ],
  },
  {
    id: 'smith-morra', pgn: 'smith-morra.pgn', color: 'white', eco: 'B21',
    games: { summary: "102 parties, 46 %", notes: [
      "Score moyen (46 %) : le Smith-Morra demande de connaître les plans (De2, Td1, Tac1) plus que des pièges.",
      "Contre 2...Cc6, tu joues 3.Cf3 cxd4 4.c3 (25 % sur 8 parties) : **3.d5 !** chasse le cavalier avec un gros avantage.",
      "3...Cc6 (14 parties) et 5...e5 (10 parties) reviennent souvent contre toi : ces lignes sont maintenant dans le répertoire.",
      "Tu joues souvent 6.Fb5 au lieu de 6.Fc4 : jouable, mais le fou c4 vise f7 et e6."
    ] },
    name: 'Gambit Smith-Morra', short: 'Smith-Morra',
    moves: '1.e4 c5 2.d4 cxd4 3.c3',
    tagline: 'Contre la Sicilienne : un pion pour le développement et les colonnes c et d.',
    verdict: "Correct en pratique : Stockfish donne environ -0,2 après 4.Cxc3. Le pion est un investissement à long terme : en échange tu as plus de développement, les colonnes c et d ouvertes et des pièges nombreux.",
    intro: "Le Smith-Morra ouvre le jeu dès le 3e coup. Les Blancs placent toujours leurs pièces de la même façon : Cc3, Cf3, Fc4, 0-0, De2, Td1 et Tc1. Les Noirs ont un pion de plus mais un développement en retard et une case d6 faible.",
    objectives: [
      "Toujours le même schéma : Cc3, Cf3, Fc4, 0-0, De2, Td1, Tac1.",
      "Utiliser les colonnes c et d ouvertes pour attaquer d6 et la dame noire.",
      "Jouer pour e5 (rupture centrale) ou Cd5 (sacrifice sur d5) au bon moment.",
      "Ne pas avoir peur de rester avec un pion de moins : la pression compte plus que le matériel.",
    ],
    planShort: [
      "Après 4.Cxc3, développe dans l'ordre : Cf3, Fc4, 0-0, De2, Td1, puis Ff4 ou Fe3.",
      "Contre ...d6 + ...Cf6 trop tôt, frappe avec e5 ! (le pion d6 est cloué par la colonne d).",
      "Contre ...Fg4 ? en début de partie : Fxf7+ ! puis Cg5+ et Dxg4.",
      "Contre ...Cge7 (système e6/a6) : Fg5 ! pour gêner le développement noir.",
      "Contre 2...Cc6 : 3.d5 ! chasse le cavalier (bien mieux que 3.Cf3).",
    ],
    planMedium: [
      "Tours en c1 et d1 : la colonne d vise d6, la colonne c vise la dame noire en c7.",
      "Le sacrifice Cd5 ! (exd5 exd5) ouvre la colonne e contre le roi noir resté au centre.",
      "La rupture e5 ouvre le fou c4 et les tours.",
      "Si les Noirs jouent ...e5, la case d5 est un trou : Fe3, Cd5, Fb3, Tc1.",
      "Si les Noirs consolident, Fb3 + Cd4 + f4-f5 relance l'attaque sur le roi.",
    ],
    structures: [
      "Structure Sicilienne sans pions c et d blancs : e4 seul contre d6/e6.",
      "Cases clés : d5 (cavalier ou rupture) et d6 (faiblesse noire).",
      "Fou c4 sur la diagonale a2-g8 : parfois Fxe6 ou Fxf7+.",
    ],
    traps: [
      "6...Cf6 ?! 7.e5 ! dxe5 ? 8.Dxd8+ Cxd8 9.Cb5 ! : menace Cc7+.",
      "6...Fg4 ? 7.Fxf7+ ! Rxf7 8.Cg5+ et 9.Dxg4.",
      "Piège de Sibérie (contre toi !) : 6...Dc7 7.0-0 Cf6 8.De2 Cg4 9.h3 ?? Cd4 ! et les Noirs gagnent. Joue 9.Td1.",
    ],
    mistakes: [
      "Jouer 9.h3 ?? dans le système ...Dc7/...Cg4 (piège de Sibérie).",
      "Échanger les pièces trop vite : avec un pion de moins, la finale est pour les Noirs.",
      "Pousser e5 sans préparation contre ...Cf6 + ...d6 bien soutenus.",
    ],
  },
  {
    id: 'vienna', pgn: 'vienna.pgn', color: 'white', eco: 'C25-C29',
    games: { summary: "244 parties, 58 %", notes: [
      "Ton ouverture la plus jouée et la plus rentable.",
      "Contre 2...Cc6 3.Fc4 Cf6, tu joues 4.Cf3 (60 %) : c'est maintenant la ligne du répertoire. Évite **4.f4 ?** (35 %) : 4...Cxe4 ! est très fort.",
      "Contre 3...Fc5, 4.Dg4 marche très bien (92 % quand les Noirs répondent 4...Df6 ?).",
      "L'attaque Paulsen ne t'a rapporté que 37,5 % (12 parties) : c'est la ligne à travailler en priorité (5...Cxc3 et 5...f5).",
      "Contre 2...d6, tu joues 3.h3 : jouable, mais **3.d4 !** est plus fort."
    ] },
    name: 'Partie viennoise (attaque Paulsen)', short: 'Viennoise',
    moves: '1.e4 e5 2.Cc3 Cf6 3.f4 d5 4.fxe5 Cxe4 5.Df3',
    tagline: 'Contre 1...e5 : Cc3 puis f4, et l’attaque Paulsen 5.Df3 dans le gambit de Vienne.',
    verdict: "Solide : Stockfish évalue l'attaque Paulsen entre -0,2 et 0,0 : c'est équilibré. Les Blancs gagnent de l'espace avec le pion e5 et jouent sur la colonne f ouverte. Les pièges sont nombreux sur les sorties 3...exf4 et 3...Fc5.",
    intro: "Dans la Viennoise, 2.Cc3 prépare f4 sans risque immédiat. Contre 2...Cf6, le gambit de Vienne 3.f4 ! mène à l'attaque Paulsen 5.Df3 : la dame attaque e4 et le pion e5 enferme les Noirs. Contre 2...Cc6, tu joues 3.Fc4 puis f4.",
    objectives: [
      "Installer un pion en e5 qui prive les Noirs de f6 et d6.",
      "Utiliser la colonne f ouverte (Df3, Tf1, parfois grand roque puis Tf1).",
      "Développer vite : Df3, Fb5 ou Fe2, Ce2, d3, Ff4.",
      "Connaître les sorties tactiques : 3...exf4 4.e5 ! et 3...Fc5 4.fxe5 !.",
    ],
    planShort: [
      "Après 5.Df3 Cc6 : 6.Fb5 ! puis 7.dxc3 (et non bxc3) pour ouvrir le fou c1.",
      "Après 5.Df3 f5 : 6.d3 pour chasser le cavalier e4, puis Ce2/g3/Fg2.",
      "Contre 3...exf4 : 4.e5 ! (le cavalier n'a plus de bonne case : Cg4 ?? et Ch5 ? perdent la pièce).",
      "Contre 2...Cc6 : 3.Fc4. Après 3...Cf6, 4.Cf3 (ton coup) ou 4.d3, puis d3 et Ca4 contre le fou c5. Après 3...Fc5 ou 3...Fb4 : 4.Dg4 ! attaque g7.",
      "Contre 2...Fb4 : 3.Cd5 puis b4 si le fou recule en a5.",
    ],
    planMedium: [
      "Pion e5 + fou en f4 + tour en f1 : la case f7 et le roi noir sont visés.",
      "Après l'échange des dames (7...Dh4+ 8.g3 De4+), la finale est agréable : roi en e2/d2, pion e5 fort, structure saine.",
      "Contre le roque noir : Cf3-g5, Dh5, Fd3 avec des sacrifices sur h7.",
      "Si les Noirs cassent avec ...f6, reprends avec le pion ou la dame pour ouvrir la colonne f.",
    ],
    structures: [
      "Pion e5 avancé (structure type Française inversée).",
      "Colonne f semi-ouverte pour les Blancs.",
      "Après dxc3 : pions doublés c mais fou c1 libre et colonne d ouverte.",
    ],
    traps: [
      "3...exf4 4.e5 Cg4 ?? 5.Dxg4 et 4...Ch5 ? 5.Dxh5 : le cavalier est perdu.",
      "3...Fc5 ? 4.fxe5 ! Cxe4 ? 5.Cxe4 ! (et 4...Cg4 ?? 5.Dxg4) : une pièce de plus.",
      "5.Df3 Cc6 6.Fb5 Fd7 7.Cxe4 dxe4 8.Dxe4 De7 9.Cf3 0-0-0 : surtout pas 10.0-0 ?? Dc5+ qui gagne le fou b5. Joue 10.Fc4.",
      "5.Df3 Cg5 ? 6.Dxd5 : pion gagné et la dame domine.",
      "Contre toi : 5.Df3 Cc6 6.Cxe4 ?? Cd4 ! et les Noirs sont mieux. Joue 6.Fb5.",
    ],
    mistakes: [
      "6.Cxe4 ?? dans la Paulsen (à cause de ...Cd4 !).",
      "7.bxc3 ? au lieu de 7.dxc3 (7...Dh4+ 8.Df2 Dxf2+ et les Noirs sont mieux).",
      "Avancer d4 trop tôt sans soutien : le pion e5 devient une cible.",
    ],
  },
  {
    id: 'caro-bd3', pgn: 'caro-bd3.pgn', color: 'white', eco: 'B12',
    games: { summary: "49 parties, 48 %", notes: [
      "Presque toujours 3...dxe4 4.Fxe4 Cf6 5.Ff3 Ff5 contre toi : ton **6.g4 !** est le premier choix de l'ordi.",
      "Contre 3...e6, ton 4.e5 donne une bonne Française avance (+0,6)."
    ] },
    name: 'Caro-Kann avec 3.Fd3', short: 'Caro-Kann 3.Fd3',
    moves: '1.e4 c6 2.d4 d5 3.Fd3',
    tagline: 'Une arme surprise : le fou défend e4 et l’on joue pour e5 et une attaque sur le roi.',
    verdict: "Jouable : Stockfish donne environ 0,0 après 3...dxe4 4.Fxe4 Cf6 5.Ff3. Contre les coups naturels 3...Cf6 ?! et 3...e6, les Blancs obtiennent une Française avance favorable (+0,6 à +1,4).",
    intro: "3.Fd3 sort la Caro-Kann de sa théorie. Si les Noirs ne prennent pas en e4, les Blancs poussent e5 dans des conditions idéales (le fou d3 vise h7 et le fou c8 noir est enfermé). Si les Noirs prennent, le fou se replace en f3 et les Blancs jouent avec plus d'espace et Ce2/0-0.",
    objectives: [
      "Garder e4 avec le fou et pousser e5 dès que possible.",
      "Contre ...dxe4 : Fxe4, Ff3, Ce2, 0-0, c3 : un jeu simple avec un pion d4 fort.",
      "Viser h7 avec Fd3 + Dh5/Dg4 quand le roi noir roque.",
      "Exploiter le fou c8 noir enfermé dans les structures Française.",
    ],
    planShort: [
      "Contre 3...Cf6 ?! : 4.e5 ! et si 4...Cfd7, 5.e6 ! est un gambit très fort.",
      "Contre 3...dxe4 4.Fxe4 Cf6 : 5.Ff3 (sûr) ; 5.Fd3 Dxd4 6.Cf3 est l'option gambit.",
      "Après 5.Ff3 Ff5 : 6.g4 ! (ton coup, et le premier choix de l'ordi) chasse le fou, puis h4-h5.",
      "Contre 3...e6 : 4.Cf3 puis 0-0, e5 ou exd5 selon la position.",
      "Contre 3...Fg4 ?? : 4.Dxg4 gagne une pièce.",
    ],
    planMedium: [
      "Avec le pion en e5 : f4-f5, Ch3-f4, Dg4 : attaque directe sur le roi.",
      "Après ...dxe4 : c3, Ce2-g3 ou Cd2-c4, Ff4 : jeu d'espace, pion d4 isolé possible mais fort.",
      "Si les Noirs jouent ...c5 : dxc5 et les cases d4/e5 sont pour tes cavaliers.",
    ],
    structures: [
      "Structure Française avance (e5/d4 contre e6/d5) avec le bon fou en d3.",
      "Structure Caro-Kann classique (d4 contre c6/e6) après ...dxe4.",
    ],
    traps: [
      "3...Fg4 ?? 4.Dxg4 : la dame prend le fou qui n'est pas défendu.",
      "3...Cf6 4.e5 Cfd7 5.e6 ! fxe6 6.Dh5+ g6 7.Fxg6+ ! hxg6 8.Dxg6# : échec et mat !",
      "3...Cf6 4.e5 Ce4 ? 5.f3 ! : le cavalier e4 n'a plus de case et il est perdu.",
      "3...Cd7 ? 4.e5 : les Noirs sont très passifs.",
    ],
    mistakes: [
      "Jouer 5.Fd3 dans la ligne 3...dxe4 sans connaître le gambit 5...Dxd4 6.Cf3.",
      "Contre 4...Ff5, reculer avec 5.Ff3 ?! : l'ordi préfère 5.Fxf5 Da5+ 6.c3 Dxf5 7.Db3 ! qui attaque b7.",
      "Pousser e5 quand les Noirs peuvent répondre ...Fg4 ou ...Ff5 facilement.",
    ],
  },
  {
    id: 'orthoschnapp', pgn: 'orthoschnapp.pgn', color: 'white', eco: 'C00',
    games: { summary: "57 parties après 2.c4, 57 % ; 25 parties dans le gambit 4.Db3, 38 %", notes: [
      "Après 2.c4, les Noirs jouent souvent autre chose que 2...d5 (2...c6, 2...c5, 2...b6) et tu marques bien.",
      "Dans le gambit lui-même (4.Db3 dxe4 5.Fc4), ton score n'est que de 38 % : c'est l'ouverture la plus risquée de ton répertoire. Connais bien **5...Df6**, la réponse la plus fréquente contre toi."
    ] },
    name: 'Gambit Orthoschnapp (contre la Française)', short: 'Orthoschnapp',
    moves: '1.e4 e6 2.c4 d5 3.cxd5 exd5 4.Db3',
    tagline: 'Contre la Française : Db3 vise b7 et d5, puis Fc4 vise f7.',
    verdict: "Objectivement risqué (Stockfish donne environ -0,8 après 4...dxe4 5.Fc4 De7). C'est une arme de blitz : les coups naturels 5...Cf6 ?!, 5...Fe6 ? et 3...Dxd5 ?? sont punis tout de suite.",
    intro: "L'Orthoschnapp est un gambit rare contre la Française. Après 3.cxd5 exd5 4.Db3, la dame attaque d5 et b7. Si les Noirs prennent en e4, 5.Fc4 crée une batterie sur f7. Les Blancs développent ensuite Cc3, Cge2 et récupèrent e4.",
    objectives: [
      "Viser f7 avec Db3 + Fc4 (et parfois Cd5).",
      "Récupérer e4 avec Cc3 et Cg3 (après Ce2).",
      "Roquer vite et utiliser l'avance de développement.",
      "Punir les erreurs immédiates : 3...Dxd5 ??, 5...Fe6 ?.",
    ],
    planShort: [
      "4...dxe4 5.Fc4 : menace Fxf7+. Les Noirs jouent 5...De7 (meilleur).",
      "Puis 6.Cc3, 7.Cge2, 8.Cg3 et 0-0 : on encercle le pion e4.",
      "Contre 4...Cf6 : 5.e5 ! et le cavalier est chassé.",
      "Contre 4...De7 : 5.Cc3 en développant avant tout.",
    ],
    planMedium: [
      "Récupérer e4 avec un cavalier puis jouer d4 et Fg5 : le roi noir est souvent encore au centre.",
      "La colonne e ouverte : Te1 contre une dame noire en e7.",
      "Si le pion e4 tient, jouer d3 pour ouvrir le fou c1 et le jeu.",
    ],
    structures: [
      "Pas de pion c blanc : la colonne c est ouverte pour Tc1.",
      "Pion isolé en d (pour l'un ou l'autre camp) selon les lignes.",
    ],
    traps: [
      "3...Dxd5 ?? 4.exd5 : la dame est prise par le pion.",
      "5...Fe6 ? 6.Fxe6 fxe6 7.Dxb7 : la dame rafle l'aile dame.",
      "5...Cf6 ?! 6.Fxf7+ : le roi noir ne peut plus roquer.",
      "4...Cf6 5.e5 Cfd7 ? 6.Dxd5 : le pion d5 n'est plus défendu.",
    ],
    mistakes: [
      "Jouer 7.Cd5 ? dans la ligne 5...De7 6.Cc3 Cf6 : 7...Cxd5 ! et les Noirs sont mieux.",
      "Oublier le développement pour courir après le pion e4.",
    ],
  },
  {
    id: 'englund', pgn: 'englund.pgn', color: 'black', eco: 'A40',
    games: { summary: "172 parties, 47 %", notes: [
      "Ta réponse systématique à 1.d4.",
      "Ligne principale 3.Cf3 De7 4.Ff4 Db4+ 5.Fd2 Dxb2 : beaucoup d'adversaires trouvent 6.Cc3 !. Après 7.Tb1, tu joues souvent 7...Dxc3 ?! (38 %) : **7...Da3** est meilleur.",
      "4.Cc3 Cxe5 5.Cxe5 Dxe5 t'a coûté cher (32 % sur 11 parties) : la position est égale, il faut juste bien se développer (...Fb4, ...Cf6, ...0-0).",
      "Contre 2.c3 (27 %) et 2.e3 (14 %), réponds 2...exd4 : ces lignes sont maintenant dans le répertoire.",
      "Contre 2.d5, ton 2...Fc5 marche très bien (71 %)."
    ] },
    name: 'Gambit Englund', short: 'Englund',
    moves: '1.d4 e5 2.dxe5 Cc6 3.Cf3 De7',
    tagline: 'Contre 1.d4 : le pion e5 est donné pour tendre des pièges dès le 6e coup.',
    verdict: "Objectivement mauvais (Stockfish donne +1,5 pour les Blancs). Mais le piège 6.Fc3 ? Fb4 ! 7.Dd2 Fxc3 8.Dxc3 Dc1# fonctionne très souvent en blitz. Contre la bonne défense 6.Cc3 !, il faut jouer précis et viser la colonne b.",
    intro: "L'Englund attaque immédiatement le pion e5 avec Cc6 et De7. Les Blancs le défendent naturellement avec Ff4 : alors ...Db4+ ! fourchette b2 et f4. Après 5.Fd2 Dxb2, le piège mortel 6.Fc3 ? Fb4 ! est à connaître par cœur.",
    objectives: [
      "Récupérer le pion e5 (ou gagner du matériel sur b2).",
      "Tendre le piège ...Db4+ et ...Dxb2 puis ...Fb4.",
      "Si les Blancs jouent bien : développer vite (Fb4, Cge7, 0-0) et jouer sur la colonne b.",
    ],
    planShort: [
      "3...De7 : attaque e5 une deuxième fois.",
      "Contre 4.Ff4 : 4...Db4+ ! (double attaque sur b2 et f4).",
      "Après 5.Fd2 Dxb2 6.Fc3 ? : 6...Fb4 ! 7.Dd2 Fxc3 8.Dxc3 Dc1# !",
      "Contre 4.Dd5 : 4...f6 ! ouvre le jeu et le fou f8.",
      "Contre 4.Cc3 : 4...Cxe5 récupère le pion.",
      "Contre 2.c3, 2.e3 ou 2.c4 : 2...exd4 et développement rapide. Contre 2.d5 : 2...Fc5 !.",
    ],
    planMedium: [
      "Si les Blancs ont joué 6.Cc3 ! : Fb4, Da3/Da5, Cge7 et grand ou petit roque selon la position.",
      "Pression sur la colonne b et sur le cavalier c3 cloué.",
      "Avec le pion récupéré, la structure est saine : jeu de pièces normal.",
    ],
    structures: [
      "Pas de pion e5 noir : jeu ouvert et pièces actives.",
      "Diagonales a5-e1 et b4-e1 pour la dame et le fou noir.",
    ],
    traps: [
      "Le piège de l'Englund : 4.Ff4 Db4+ 5.Fd2 Dxb2 6.Fc3 ? Fb4 ! 7.Dd2 Fxc3 8.Dxc3 Dc1#.",
      "4.Ff4 Db4+ 5.Cbd2 ? Dxf4 : le fou f4 tombe.",
      "4.Ff4 Db4+ 5.Dd2 ? Dxb2 : la tour a1 tombe.",
    ],
    mistakes: [
      "Jouer ...Dxb2 contre 5.c3 sans calcul (la dame peut se faire enfermer).",
      "Oublier son développement : l'Englund est déjà risqué, il faut sortir les pièces.",
    ],
  },
  {
    id: 'jaenisch', pgn: 'jaenisch.pgn', color: 'black', eco: 'C63',
    games: { summary: "29 parties, 41 %", notes: [
      "Ton score le plus faible avec les Noirs.",
      "Les Blancs jouent rarement 4.Cc3 contre toi : 4.d3 (8 parties, 38 %), 4.Fxc6 et 4.exf5 sont plus fréquents. Révise surtout ces lignes."
    ] },
    name: 'Gambit Jaenisch (Schliemann)', short: 'Jaenisch',
    moves: '1.e4 e5 2.Cf3 Cc6 3.Fb5 f5',
    tagline: 'Contre l’Espagnole : ...f5 ! attaque e4 et ouvre la colonne f.',
    verdict: "Jouable et dangereux : Stockfish donne environ +0,5 pour les Blancs, ce qui est normal pour une défense active. Contre la ligne principale 4.Cc3, il faut connaître la suite forcée 4...fxe4 5.Cxe4 d5 6.Cxe5 dxe4 7.Cxc6 Dg5 !.",
    intro: "Le gambit Jaenisch (ou Schliemann) répond à l'Espagnole par 3...f5, comme un gambit du roi avec les couleurs inversées et un temps de plus pour les Blancs. Les Noirs prennent l'initiative, ouvrent la colonne f et obtiennent souvent un centre de pions mobile (e5/d5).",
    objectives: [
      "Prendre en e4 et ouvrir la colonne f pour la tour (après ...0-0).",
      "Construire un centre ...e5/...d5 et chasser les pièces blanches.",
      "Développer vite : Cf6, Fc5 ou Fd6, 0-0.",
      "Connaître la ligne forcée 4.Cc3 fxe4 5.Cxe4 d5 6.Cxe5 dxe4 7.Cxc6 Dg5 !.",
    ],
    planShort: [
      "Contre 4.Cc3 : 4...fxe4 5.Cxe4 d5 ! puis 6.Cxe5 dxe4 7.Cxc6 Dg5 ! (pas 7...bxc6 ? 8.Fxc6+).",
      "Contre 4.d3 : 4...fxe4 5.dxe4 Cf6 puis Fc5, d6 et 0-0.",
      "Contre 4.d4 : 4...fxe4 5.Cxe5 Cxe5 6.dxe5 c6 ! (le fou b5 est attaqué).",
      "Contre 4.exf5 : 4...e4 ! 5.De2 De7 et le pion f5 tombera.",
    ],
    planMedium: [
      "Tour en f8 (après 0-0) + fou en c5 : pression sur f2.",
      "Le pion e4 noir gêne le développement blanc : soutiens-le avec ...d5 et ...Ff5.",
      "Dans les lignes avec ...Dg5, la dame attaque g2 et les Blancs doivent jouer précis.",
    ],
    structures: [
      "Colonne f ouverte pour les Noirs.",
      "Centre noir e4/d5 (ou e5/d6) contre le pion d blanc.",
    ],
    traps: [
      "Contre toi : 7...bxc6 ? 8.Fxc6+ Fd7 9.Dh5+ Re7 10.De5+ Fe6 11.Fxa8 : joue 7...Dg5 !.",
      "4.0-0 fxe4 5.Fxc6 dxc6 6.Cxe5 Dd4 ! : la dame centralisée attaque e5. Si 7.Dh5+ g6 8.Cxg6, prends : 8...hxg6 ! 9.Dxg6+ Rd8 et les Noirs ont une pièce de plus.",
      "4.exf5 e4 5.De2 De7 6.Fxc6 dxc6 7.Cd4 : les Noirs récupèrent le pion avec un bon jeu.",
    ],
    mistakes: [
      "7...bxc6 ? dans la ligne principale.",
      "Jouer ...Cd4 ou ...Cf6 contre 4.Cc3 au lieu de 4...fxe4 (les Blancs sont nettement mieux).",
      "Retarder le roque : le roi noir est exposé sur la diagonale a2-g8 et la colonne e.",
    ],
  },
  {
    id: 'two-knights', pgn: 'two-knights.pgn', color: 'black', eco: 'C55-C57',
    games: { summary: "96 parties, 58 % ; variante Fritz : 33 parties, 65 %", notes: [
      "La variante Fritz te réussit. Contre 6.d6, ton **6...Dxd6 7.Cxf7 Dc6 !** a gagné 10 parties sur 10.",
      "Contre 6.c3, tu joues 6...Cf5 : jouable, mais **6...b5 !** est le cœur de la Fritz.",
      "Contre 4.d3, ton 4...h6 (66 %) est devenu la ligne du répertoire.",
      "Contre 4.Cc3 Cxe4, le sacrifice 5.Fxf7+ te pose problème (25 %) : **5...Rxf7 6.Cxe4 d5 !** et les Noirs sont mieux."
    ] },
    name: 'Défense des deux cavaliers (variante Fritz)', short: 'Deux cavaliers / Fritz',
    moves: '1.e4 e5 2.Cf3 Cc6 3.Fc4 Cf6 4.Cg5 d5 5.exd5 Cd4',
    tagline: 'Contre l’Italienne : 3...Cf6, et contre 4.Cg5 (tentative de Fried Liver), la variante Fritz 5...Cd4 !.',
    verdict: "Solide : Stockfish donne environ +0,2 à +0,6 dans la variante Fritz, et les positions sont très tactiques. Si les Blancs ne connaissent pas 6.c3 b5 7.Ff1, les Noirs prennent vite l'avantage.",
    intro: "3...Cf6 attaque e4 tout de suite. Contre 4.Cg5, les Noirs évitent le Fried Liver (5...Cxd5 ? 6.Cxf7 !) avec 5...Cd4 ! : le cavalier menace ...Cxc2+ et ...b5 chasse le fou c4. Contre 4.d4, 4.d3, 4.Cc3 ou 4.0-0, les Noirs ont des réponses simples et actives.",
    objectives: [
      "Ne jamais reprendre 5...Cxd5 ? (Fried Liver).",
      "Avec 5...Cd4 : menacer ...Cxc2+ et ...b5 pour gagner du temps sur le fou c4.",
      "Récupérer le pion d5 et jouer avec des pièces actives (Dxg5, Fb7, colonne b).",
      "Contre 4.d3 : 4...h6 (ton coup) puis ...Fc5, ...a6, ...d6 et ...0-0.",
    ],
    planShort: [
      "4.Cg5 d5 5.exd5 Cd4 ! 6.c3 b5 ! 7.Ff1 Cxd5 et maintenant 8.cxd4 Dxg5 ou 8.Ce4 Ce6.",
      "Contre 6.d6 : 6...Dxd6 et si 7.Fxf7+ Re7 8.Fb3 Cxb3 : les deux fous compensent.",
      "Contre 6.Cxf7 ? : 6...Rxf7 et les Noirs ont une pièce de plus.",
      "Contre 4.d4 : 4...exd4 puis 5.e5 d5 ! ou 5.0-0 Cxe4 !.",
      "Contre 4.Cc3 : le coup de fourchette 4...Cxe4 ! 5.Cxe4 d5 récupère la pièce.",
    ],
    planMedium: [
      "Dans la Fritz : roi noir parfois en d8 ou c7, mais tours actives sur b8 et e8 et fou b7 très fort.",
      "Le pion e5 noir est souvent passé ou très mobile : ...e4 gagne de l'espace.",
      "Contre 4.d3 (Giuoco Pianissimo) : ...a6/...Fa7, ...Fe6 pour échanger le fou c4, puis ...d5.",
    ],
    structures: [
      "Partie ouverte : colonnes b et e ouvertes après ...b5 et ...exd4.",
      "Pion e5 noir central contre les pions d blancs.",
    ],
    traps: [
      "6.Cxf7 ? Rxf7 : le sacrifice ne marche pas dans la Fritz.",
      "5.Fxd5 ? Cxd5 6.exd5 Dxg5 : les Noirs gagnent une pièce.",
      "4.0-0 Cxe4 5.Te1 d5 6.Fxd5 ? Dxd5 7.Cc3 Cxc3 ! : une pièce de plus.",
      "6.c3 b5 7.Fb3 ? Cxb3 : les Noirs ont la paire de fous et le pion d5 tombe.",
      "Ligne principale : 10.Df3 exd4 11.Fc6 Cf4 12.g3 ? Ch3 ! : le roque blanc devient impossible.",
    ],
    mistakes: [
      "5...Cxd5 ?? 6.Cxf7 ! (Fried Liver) ou 6.d4 ! : le roi noir prend cher.",
      "Après 8.cxd4 Dxg5 9.Fxb5+, jouer ...c6 ou ...Fd7 au lieu de 9...Rd8 !.",
      "Oublier ...b5 ! : sans lui, le fou c4 et le pion d5 restent gênants.",
    ],
  },
];
