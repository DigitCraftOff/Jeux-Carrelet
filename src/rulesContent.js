// Rules content shown in the "Règles" modal of each game.
// Each entry: array of { heading?, items: [] }

export const RULES = {
  yams: [
    {
      heading: "But du jeu",
      items: [
        "13 tours. À chaque tour, on lance 5 dés jusqu'à 3 fois (on peut garder les dés voulus entre les lancers).",
        "Après le dernier lancer, on inscrit le résultat dans une case libre de la grille — chaque case ne sert qu'une fois par partie.",
        "Si aucune case ne convient, on peut en barrer une (0 point).",
      ],
    },
    {
      heading: "Section haute (numéros)",
      items: [
        "Un à Six : on additionne uniquement les dés de cette valeur.",
        "Bonus de 35 points si le sous-total de la section haute atteint 63 ou plus.",
      ],
    },
    {
      heading: "Section basse (combinaisons)",
      items: [
        "Brelan / Carré : somme des 5 dés (si 3, resp. 4 dés identiques).",
        "Full (brelan + paire) : 25 points.",
        "Petite suite (4 valeurs qui se suivent) : 30 points.",
        "Grande suite (5 valeurs qui se suivent) : 40 points.",
        "Yam's (5 dés identiques) : 50 points.",
        "Chance : somme des 5 dés, sans condition.",
      ],
    },
  ],

  tarot: [
    {
      heading: "Principe",
      items: [
        "3 à 5 joueurs, jeu de 78 cartes (dont 21 atouts et l'Excuse).",
        "Après les enchères, le preneur annonce un contrat : Petite (×1), Garde (×2), Garde sans le chien (×4) ou Garde contre le chien (×6).",
        "À 4 joueurs, le preneur joue seul contre les 3 défenseurs. À 5 joueurs, il peut appeler un partenaire (le détenteur d'un Roi désigné).",
      ],
    },
    {
      heading: "Décompte",
      items: [
        "Le preneur doit réaliser un total de points qui dépend du nombre de bouts (Excuse, Petit, 21) dans ses plis : 0 bout → 56 pts, 1 → 51, 2 → 41, 3 → 36.",
        "Score = (écart au seuil + 25) × multiplicateur du contrat.",
        "Chelem (tous les plis) : +400 si annoncé et réussi, +200 si réussi sans annonce, -200 si annoncé et raté.",
      ],
    },
  ],

  belote: [
    {
      heading: "Principe",
      items: [
        "4 joueurs en 2 équipes fixes, 32 cartes. Une donne rapporte 162 points au total (152 de cartes + 10 pour le dernier pli).",
        "Une équipe qui remporte tous les plis fait un Capot : 250 points (252 avec la Belote-Rebelote).",
        "La Belote-Rebelote (Roi + Dame d'atout annoncés) rapporte 20 points bonus, quel que soit le résultat de la donne.",
      ],
    },
    {
      heading: "Fin de partie",
      items: ["La première équipe à atteindre l'objectif choisi (501, 1000 ou 2000 points) remporte la partie."],
    },
  ],

  rami: [
    {
      items: [
        "Chaque joueur pose des combinaisons (brelans/carrés, suites) pour se débarrasser de ses cartes.",
        "Le premier à vider sa main marque 0 point pour la manche ; les autres comptent la valeur des cartes qui leur restent en main.",
        "Les scores s'additionnent manche après manche. Le total le plus bas gagne ; la partie s'arrête si quelqu'un atteint le seuil fixé.",
      ],
    },
  ],

  skyjo: [
    {
      heading: "Mise en place",
      items: ["Chaque joueur reçoit 12 cartes face cachée (grille 3×4) et en retourne 2 pour commencer."],
    },
    {
      heading: "Tour de jeu",
      items: [
        "Piocher (pioche ou défausse) puis échanger la carte avec une carte de sa grille — l'ancienne carte part face visible à la défausse.",
        "Ou défausser la carte piochée (uniquement si elle vient de la pioche) et retourner une carte cachée de sa grille.",
        "Dès qu'un joueur a toutes ses cartes visibles, tous les autres jouent un dernier tour.",
      ],
    },
    {
      heading: "Score",
      items: [
        "Une colonne de 3 cartes identiques compte pour 0, sinon on additionne les valeurs.",
        "Si le joueur qui a terminé la manche n'a pas le score le plus bas, son score est doublé.",
        "La partie s'arrête dès qu'un joueur atteint 100 au cumul. Le total le plus bas gagne.",
      ],
    },
  ],

  uno: [
    {
      heading: "But du jeu",
      items: [
        "Vide ta main le premier : pose une carte de même couleur, de même valeur, ou un Joker.",
        "Si tu ne peux pas (ou ne veux pas) jouer, pioche une carte. Si elle est jouable, tu peux la poser tout de suite ou la garder en passant ton tour.",
        "Le gagnant de la manche empoche les points des cartes restantes des autres : chiffres = valeur faciale, +2/Passe/Inversé = 20, Joker/+4 = 50. Premier à 500 points : victoire.",
      ],
    },
    {
      heading: "Cartes spéciales",
      items: [
        "Passe : le joueur suivant saute son tour. Inversé : change le sens de jeu (à 2 joueurs, ça fait rejouer).",
        "+2 : le suivant pioche 2 cartes et passe son tour. +4 (Joker) : tu choisis la couleur, le suivant pioche 4 cartes et passe son tour.",
        "Si la première carte retournée est une carte d'action, son effet s'applique au premier joueur.",
      ],
    },
    {
      heading: "Variantes (au choix à la création)",
      items: [
        "Empilement : un +2 sur un +2 (ou +4 sur +4) ajoute à la pile, qui passe au suivant. Celui qui ne peut pas ajouter pioche toute la pile.",
        "Règle du 7-0 : un 7 échange ta main avec l'adversaire de ton choix (automatique à 2 joueurs) ; un 0 fait tourner toutes les mains dans le sens du jeu.",
        "Dire UNO : à ta dernière carte, annonce « UNO » avant de la jouer (bouton dédié). Si un adversaire te prend sur le fait avant le tour suivant, tu pioches 2 cartes.",
        "🔥 Ultra acharné : empilement total (+2, +4 et +5 s'empilent entre eux), deux nouvelles cartes par couleur — « +5 » et « Passe-tous » (tout le monde saute, tu rejoues) — et quand tu pioches, tu continues jusqu'à obtenir une carte jouable.",
      ],
    },
  ],

  president: [
    {
      heading: "But du jeu",
      items: [
        "Se débarrasser de toutes ses cartes le plus vite possible. Le premier sorti devient Président, le dernier devient Trou du Cul.",
        "Ordre des cartes, du plus faible au plus fort : 3, 4, 5, 6, 7, 8, 9, 10, V, D, R, A, 2.",
      ],
    },
    {
      heading: "Un pli",
      items: [
        "Celui qui ouvre pose 1 carte, une paire, un brelan ou un carré (cartes de même valeur).",
        "Les suivants doivent poser le même nombre de cartes, d'une valeur strictement plus forte — ou passer.",
        "Quand tout le monde passe, le dernier qui a joué ramasse le pli et rouvre.",
        "Un 2 est la carte la plus forte : il coupe le pli et son joueur rouvre aussitôt.",
      ],
    },
    {
      heading: "Manches suivantes",
      items: [
        "Le Trou du Cul donne ses 2 meilleures cartes au Président, qui lui rend 2 cartes de son choix. Vice-Président et Vice-Trou du Cul s'échangent 1 carte (à 4 joueurs ou plus).",
        "Points par manche : Président +2, Vice-Président +1, Neutre 0, Vice-Trou -1, Trou du Cul -2.",
      ],
    },
  ],

  timesup: [
    {
      heading: "Principe",
      items: [
        "18 cartes (personnages, lieux, objets…) sont jouées 3 fois de suite : on retient donc les cartes d'une manche à l'autre !",
        "Manche 1 : décris librement la carte, sans dire son nom. Manche 2 : un seul mot. Manche 3 : mime, sans parler (contre l'ordi, tu reçois des emojis à la place).",
        "Chaque tour dure 30 secondes : on enchaîne un maximum de cartes.",
      ],
    },
    {
      heading: "Contre l'ordi",
      items: [
        "L'ordi te donne un indice, tu tapes ta réponse. Les fautes de frappe légères sont tolérées. Tu peux passer une carte.",
        "Ensuite l'ordi joue son tour. À la fin des 3 manches, celui qui a trouvé le plus de cartes gagne.",
      ],
    },
    {
      heading: "En salon privé",
      items: [
        "À chaque tour, un joueur fait deviner (à voix haute ou en écrivant son indice) et les autres tapent leur réponse sur leur téléphone.",
        "Le premier qui trouve marque 1 point, et celui qui décrit aussi.",
      ],
    },
    {
      heading: "Minuteur + score",
      items: ["Avec de vraies cartes : un minuteur de 60 secondes et un compteur de points par équipe."],
    },
  ],

  petitbac: [
    {
      heading: "But du jeu",
      items: [
        "À chaque manche, une lettre est tirée au sort. Chaque joueur doit trouver un mot commençant par cette lettre pour chacune des 8 catégories (Prénom, Animal, Pays, Ville, Fruit ou légume, Métier, Objet, Couleur/matière), avant la fin du temps imparti.",
        "Un joueur qui a rempli toutes les catégories peut crier « Stop ! » pour déclencher un compte à rebours final de 5 secondes plutôt que d'attendre la fin du temps normal.",
      ],
    },
    {
      heading: "Score",
      items: [
        "Réponse invalide ou vide : 0 point.",
        "Réponse valide mais trouvée par plusieurs joueurs (même mot) : 1 point chacun.",
        "Réponse valide et unique (personne d'autre n'a trouvé le même mot) : 2 points.",
        "À la fin du temps, toutes les réponses sont affichées : n'importe qui peut contester ou revalider une réponse en la touchant, comme au vrai jeu où le groupe tranche les cas litigieux.",
        "Après le nombre de manches choisi, le classement final s'affiche — le plus de points gagne.",
      ],
    },
  ],

  skipbo: [
    {
      heading: "But du jeu",
      items: [
        "Être le premier à vider sa pile de réserve (Stock Pile), posée face cachée devant soi (30 cartes à 2 joueurs).",
        "162 cartes : les nombres 1 à 12 (12 exemplaires chacun) + 18 cartes Skip-Bo, jokers utilisables comme n'importe quel numéro.",
      ],
    },
    {
      heading: "Déroulement d'un tour",
      items: [
        "Complète ta main à 5 cartes si besoin, puis pose des cartes sur les 4 piles de construction communes, dans l'ordre croissant de 1 à 12.",
        "Une pile de construction ne peut être commencée que par un 1 ou une carte Skip-Bo.",
        "Tu peux jouer depuis le dessus de ta pile de réserve, ta main, ou le dessus de tes piles de défausse personnelles — autant de cartes que tu veux, dans l'ordre que tu veux, tant qu'elles respectent la séquence.",
        "Si ta main se vide en jouant, tu repioches immédiatement 5 cartes et continues ton tour.",
        "Une pile de construction qui atteint 12 est retirée du jeu (remise dans la pioche une fois celle-ci épuisée).",
        "Tu dois terminer ton tour en défaussant une carte de ta main sur l'une de tes 4 piles de défausse (visibles de tous, un seul type de carte par tour de défausse).",
      ],
    },
    {
      heading: "🔥 Mode ultra acharné",
      items: [
        "Moins de jokers : 8 cartes Skip-Bo au lieu de 18 — il faut vraiment construire.",
        "Défausses décroissantes : tu ne peux poser une carte que sur une pile vide ou sur une carte de valeur égale ou supérieure (le Skip-Bo compte 12). Si aucune pile ne convient, tu peux choisir n'importe laquelle.",
        "Rafale : si tu poses 5 cartes (ou 10…) pendant un même tour, tous tes adversaires démarrent leur prochain tour avec 1 carte de moins en main (cumulable, jamais sous 3 cartes).",
        "Aucun chrono, et personne ne touche aux piles des autres.",
      ],
    },
  ],

  puissance4: [
    { items: ["À tour de rôle, chaque joueur laisse tomber un jeton dans une colonne.", "Le premier à aligner 4 jetons de sa couleur (horizontalement, verticalement ou en diagonale) gagne la manche."] },
  ],
  morpion: [
    { items: ["À tour de rôle, chaque joueur place un symbole (X ou O) dans une grille 3×3.", "Le premier à aligner 3 symboles gagne la manche ; si la grille se remplit sans alignement, c'est match nul."] },
  ],
  dames: [
    {
      heading: "Règles françaises (plateau 10×10)",
      items: [
        "Les pions se déplacent en diagonale vers l'avant uniquement, d'une case.",
        "La prise est obligatoire dès qu'elle est possible, dans les 4 directions (y compris vers l'arrière) — et si plusieurs prises sont possibles, celle qui capture le plus de pièces est obligatoire (prise majoritaire).",
        "Une prise peut enchaîner plusieurs pièces en une seule fois (rafle) tant que d'autres captures sont possibles avec le même pion.",
        "Un pion qui atteint la dernière rangée devient une dame : elle se déplace et capture à distance sur toute la diagonale (« dame volante »), tant que les cases traversées sont vides.",
        "La partie se gagne en bloquant ou en capturant tous les pions adverses.",
      ],
    },
  ],};
