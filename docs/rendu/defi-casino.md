# Défi casino

- **Production :** https://ndi-2026.dvachette.fr
- **Jouer :** https://ndi-2026.dvachette.fr/maze
- **Code :** https://github.com/dvachette/ndi-2026
- **Équipe Peluchards :** Donatien Vachette, Kylian Gagnon, Alessandro Molina, Aloys Gayet, Nathalie Anquetil, Florian Quillon, Ethan Fayt, Elise Four.

Projet : *Le labyrinthe des inventions*, un jeu de collection de cartes d'inventions (2006–2046)
pour le sujet national. Aucun argent réel : les jetons se gagnent uniquement en jouant.

## Où la trouver, comment l'utiliser

1. Lancer une partie sur `/maze`.
2. Gagner des jetons : un monstre demande l'année d'une invention réelle déjà découverte. Bonne
   réponse : +1 jeton (solde affiché dans la barre du haut).
3. Ouvrir un coffre : animation d'ouverture, puis la carte obtenue. Le bouton « Parier un jeton :
   0 à 2 cartes en plus » mise un jeton, une fois par coffre.
4. Le résultat s'affiche dans le même écran.

## Mécanique et valeur

- **Jetons gagnés par le savoir** : seule une bonne réponse sur le contenu du musée en rapporte.
  Retenir les dates devient la mise.
- **Pari sans perte de carte** : 0, 1 ou 2 cartes, une chance sur trois chacun, soit une carte en
  moyenne. On ne risque que le jeton.
- **Arbitrage risque/récompense** : le jeu est un speedrun. Affronter un monstre coûte du temps et
  parfois un cœur, le pari peut en faire gagner beaucoup.
- **Collection de cartes** façon TCG, avec le musée comme album. Les probabilités sont affichées
  sur le bouton.

## Composante IA

Aucun modèle ni API d'IA. Le moteur (`apps/web/src/game/engine.ts`) utilise des algorithmes de
décision :
- les questions ne portent que sur des inventions réelles que le joueur connaît (partie ou musée),
  avec deux mauvaises réponses proches (±6 ans) ;
- les monstres poursuivent le joueur à portée et fuient quand ils n'ont rien à demander ;
- le tirage du pari est pondéré (`GAMBLE_WEIGHTS`, `apps/web/src/game/chests.ts`) et ne donne que
  des cartes manquantes.

## Références casino

- Jetons et solde affiché en permanence.
- Vocabulaire du pari : « Parier un jeton », « Pari gagné », « Pari perdu ».
- Ouverture de coffre en écran dédié, comme un tirage.
- Hasard : effets des portails cachés et tirés au sort, labyrinthes générés aléatoirement, contenu
  des coffres.

## Lancer le projet

En ligne : https://ndi-2026.dvachette.fr/maze. En local : `npm install`, `cp .env.example .env`,
`docker compose up -d db`, `npm run dev` (voir le [README principal](../../README.md)).
