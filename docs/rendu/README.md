# Le labyrinthe des inventions — Nuit de l'Info 2026

- **Jouer :** https://ndi-2026.dvachette.fr/maze
- **Code source :** https://github.com/dvachette/ndi-2026
- **Équipe Peluchards** : Donatien Vachette, Kylian Gagnon, Alessandro Molina, Aloys Gayet, Nathalie Anquetil, Florian Quillon, Ethan Fayt, Elise Four.

Sujet national : *le musée des réussites de l'Humanité (2006–2046)*.

Notre musée prend la forme d'un jeu : on explore un labyrinthe en 2D pour retrouver les grandes
réussites de l'Humanité, de 2006 à 2046, sous forme de cartes à collectionner. Chaque carte
trouvée est exposée dans **votre musée** personnel, sous le jeu.

| Document | Pour |
|---|---|
| [Ce fichier](README.md) | le sujet national, la présentation et la prise en main |
| [defi-labyrinthe.md](defi-labyrinthe.md) | le défi du labyrinthe : règles, portails, actions cachées, classement |
| [defi-casino.md](defi-casino.md) | le défi casino : jetons, pari sur les coffres |
| [defi-p2p.md](defi-p2p.md) | le défi pair-à-pair : le mode spectateur en WebRTC |

## Lancer une partie (30 secondes)

1. Ouvrir https://ndi-2026.dvachette.fr/maze
2. Saisir un pseudo (affiché dans le classement, aucun compte), cliquer sur **Jouer**.
3. Se déplacer avec les **flèches** ou **ZQSD**. Deux touches à la fois : la plus récente
   l'emporte, sans blocage dans les virages.

Pendant la partie, **↻ Recommencer** et **Quitter** sont dans la barre du haut.

## Le musée

- **31 cartes**, triées par année :
  - **20 réussites réelles** (2006–2025) : vaccin contre le papillomavirus, CRISPR-Cas9, boson de
    Higgs, ondes gravitationnelles, vaccins à ARN messager, AlphaFold 2, James-Webb, ignition de la
    fusion, déviation d'un astéroïde, etc. ;
  - **11 réussites prospectives** (2028–2046), celles que nous avons « vues » en 2046 : batteries
    sodium-ion, dépistage du cancer par prise de sang, ciment bas carbone, centrale à fusion sur le
    réseau, organes imprimés en 3D, céréales qui fixent l'azote… Elles portent le badge
    *Prospective : fiction*, pour ne jamais confondre faits et anticipation.
- Chaque carte a un domaine, une année et un court texte de vulgarisation.
- **Votre musée**, en bas de la page, garde toutes les cartes trouvées au fil des parties (stockage
  local du navigateur, rien sur le serveur). Les cartes encore inconnues restent des « ??? ».
- Les monstres du labyrinthe vous interrogent sur la **date** d'une invention réelle que vous
  connaissez déjà : on apprend en jouant, et on révise ce qu'on a découvert.

## Fonctionnement technique, en bref

- **Front** : Vue 3, TypeScript, Pinia, canvas 2D. Tout le jeu tourne dans le navigateur (moteur
  pur et testé : `apps/web/src/game/`).
- **API minimale** : Express et PostgreSQL pour le classement, et un serveur de signalisation
  WebSocket qui présente les pairs WebRTC les uns aux autres.
- **Hébergement** : Docker Compose sur un VPS, déployé par GitHub Actions à chaque tag de version.

Lancer le projet en local : voir le [README principal](../../README.md) (`npm install`,
`cp .env.example .env`, `docker compose up -d db`, `npm run dev`).
