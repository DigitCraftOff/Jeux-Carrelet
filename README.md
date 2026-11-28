# Le Carrelet — Les jeux

Appli de jeux aux couleurs du Carrelet : les clients scannent un QR code à table, choisissent un jeu et jouent **contre l'ordi** ou **en salon privé** avec leurs voisins de table (chacun sur son téléphone).

## Lancer en local

```bash
npm install
npm run dev
```

## Déployer (Vercel)

1. Pousse ce dossier sur un repo GitHub.
2. Sur [vercel.com](https://vercel.com) : **Add New → Project**, importe le repo (Vite détecté : build `npm run build`, sortie `dist`).
3. **Deploy**, puis note l'adresse publique de l'appli.

## Le QR code pour les tables

Ouvre `https://TON-ADRESSE/?affiche` : une affiche à imprimer (ou enregistrer en PDF) s'affiche, avec le QR code qui pointe vers l'appli, le logo et le slogan du Carrelet. Format A5, prête à mettre sur les tables.

## Inviter les voisins de table

Quand on crée un salon, l'écran affiche un **QR code d'invitation**, un bouton « Envoyer l'invitation » et un code à 4 lettres. Scanner le QR (ou ouvrir le lien `?jeu=…&salon=XXXX`) ouvre le bon jeu sur l'écran « Rejoindre », code déjà rempli.

## Jeux (13)

Chaque jeu se joue **contre l'ordi** et **en salon privé** :

- **Dés & cartes** : Yam's, Belote, Tarot, Rami, Président, Uno (+ mode ultra acharné), Skip-Bo (+ mode acharné), Skyjo
- **Plateau** : Puissance 4, Morpion, Dames
- **Ambiance** : Time's Up (3 manches, 18 cartes), Petit Bac

Plusieurs jeux proposent aussi un mode « compteur / fiche de score » pour jouer avec de vraies cartes ou de vrais dés.

## Habillage

Couleurs et polices : `src/theme.js` (crème, vert du logo, terracotta). Logo : `public/logo-carrelet.png` (icônes de l'appli générées à partir de lui). Accueil : `src/Home.jsx`.

## Interface

Style « jeu » : tuiles colorées avec emojis sur l'accueil, boutons à relief, cartes unifiées (`src/components/CardFace.jsx`), polices Fredoka / Nunito. Le CSS est intégré au JavaScript (`src/main.jsx`) : l'appli ne peut pas s'afficher « sans style » même avec un cache périmé.

La scène de terrasse, le titre et les personnages sont l’illustration du Carrelet (`public/illus/`).

## Structure

- `src/games/*Engine.js` : règles pures, partagées par le mode ordi et le mode en ligne (testables sans navigateur).
- `src/components/GenericOnline.jsx` : flux « salon privé » (créer / rejoindre / attendre / jouer) utilisé par Yam's, Président et Time's Up.
- `src/multiplayer/` : connexion pair-à-pair entre téléphones (l'hôte fait autorité), liens d'invitation.
- Pseudo unique par appareil, demandé une seule fois et repris dans tous les jeux.
- Le dictionnaire `public/ods8.txt` sert au Petit Bac.
