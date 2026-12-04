# Défi casino — guide pour le jury

- **Site :** https://ndi-2026.dvachette.fr/maze
- **Code source :** https://github.com/dvachette/ndi-2026
- **Équipe Peluchards** : Donatien Vachette, Kylian Gagnon, Alessandro Molina, Aloys Gayet, Nathalie Anquetil, Florian Quillon, Ethan Fayt, Elise Four.

Projet principal : *Le labyrinthe des inventions*, un jeu de collection de cartes d'inventions
(2006–2046) pour le sujet national, *le musée des réussites de l'Humanité*. Aucun argent réel
n'intervient, ni aucun achat : les jetons se gagnent uniquement en jouant.

## Où se trouve la fonctionnalité, et comment l'utiliser

1. Lancer une partie sur https://ndi-2026.dvachette.fr/maze (pseudo, puis **Jouer**).
2. **Gagner des jetons 🪙** : un monstre vous défie sur l'année d'une invention réelle de votre
   collection. Bonne réponse : +1 jeton. Le solde est affiché dans la barre du haut.
3. **Miser** : ouvrir un coffre 🧰 lance l'animation d'ouverture, puis montre la carte obtenue. Le
   bouton **« 🪙 Parier un jeton : 0 à 2 cartes en plus »** mise un jeton, une fois par coffre.
4. Le verdict s'affiche dans le même écran : « Pari perdu : le coffre était vide » ou
   « Pari gagné : +N carte(s) », avec les cartes gagnées.

## La mécanique casino retenue, et ce qu'elle apporte

- **Des jetons qui récompensent l'apprentissage** : on ne les gagne qu'en répondant juste à une
  question sur le contenu du musée, c'est-à-dire en retenant la date des inventions qu'on a
  découvertes. Le savoir devient la mise.
- **Un pari à espérance positive, sans perte possible** : la mise rapporte 0, 1 ou 2 cartes (une
  chance sur trois chacun), soit 1 carte en moyenne. On ne perd jamais de carte, au pire le jeton.
- **Un vrai choix de joueur** : le jeu est un speedrun. Affronter un monstre coûte du temps et
  peut coûter un cœur. Miser le jeton peut ensuite faire gagner beaucoup de temps sur la
  collection. Risque contre récompense, comme à une table, mais avec du temps de jeu au lieu de
  l'argent.
- **Collection de cartes** : les 31 inventions forment un jeu de cartes à collectionner, inspiré
  des jeux de cartes à collectionner (TCG), avec le musée comme album.
- **L'ouverture du coffre** fonctionne comme un tirage : animation, suspense, révélation. Les
  probabilités sont affichées sur le bouton, pour rester transparent.

## Composante « IA »

Aucun modèle d'apprentissage ni aucune API d'IA n'est utilisé. Ce qui en tient lieu, ce sont des
algorithmes de décision embarqués dans le moteur du jeu (`apps/web/src/game/engine.ts`) :

- **Des questions adaptées au joueur** : un monstre ne questionne que sur une invention **réelle**
  (2006–2025) que le joueur connaît déjà, trouvée pendant la partie ou dans son musée. Il ne pose
  jamais de question sur une invention inconnue ni sur la fiction prospective. Les deux mauvaises
  réponses sont des années proches de la bonne (à ±6 ans).
- **Des monstres qui chassent** : ils errent au hasard, puis poursuivent le joueur quand il passe à
  moins de 8 cases. Ils fuient quand ils n'ont rien à demander.
- **Le tirage du pari** : il est pondéré (`GAMBLE_WEIGHTS` dans `apps/web/src/game/chests.ts`) et
  ne donne que des cartes que le joueur n'a pas encore.

## Références casino supplémentaires

- 🪙 Les **jetons**, et leur solde affiché en permanence dans la barre de jeu.
- Le vocabulaire du pari dans le jeu : « Parier un jeton », « Pari gagné », « Pari perdu ».
- L'**ouverture du coffre** en écran dédié, avec une animation de tirage, en attendant la vidéo
  finale.
- Le **hasard partout** : effet des portails tiré au sort et caché, labyrinthe généré
  aléatoirement à chaque niveau, contenu des coffres tiré au sort.

## Lancer le projet

- **En ligne** : https://ndi-2026.dvachette.fr/maze
- **En local** : voir le [README principal](../../README.md), avec `npm install`,
  `cp .env.example .env`, `docker compose up -d db`, puis `npm run dev`.
