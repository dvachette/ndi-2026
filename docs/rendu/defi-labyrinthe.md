# Défi labyrinthe

- **Production :** https://ndi-2026.dvachette.fr
- **Jouer :** https://ndi-2026.dvachette.fr/maze
- **Code :** https://github.com/dvachette/ndi-2026
- **Équipe Peluchards :** Donatien Vachette, Kylian Gagnon, Alessandro Molina, Aloys Gayet, Nathalie Anquetil, Florian Quillon, Ethan Fayt, Elise Four.

Un labyrinthe 2D sur le thème du musée des réussites de l'Humanité : collectionner les 31 cartes
d'inventions (2006–2046) le plus vite possible.

## Lancer une partie

Ouvrir `/maze`, saisir un pseudo, cliquer sur **Jouer**. Les règles sont résumées au-dessus du
formulaire. Flèches ou ZQSD. Recommencer et Quitter sont dans la barre du haut.

## Règles

- Le chrono démarre au premier pas. La partie se termine à la collection complète (victoire) ou à
  0 cœur.
- Le labyrinthe est dans le brouillard et se dévoile en explorant.
- **Coffre** : une carte encore absente de la partie. Chrono en pause pendant l'écran d'ouverture.
- **Portail** : effet caché, tous les portails se ressemblent. Usage unique.
- **Monstre** : erre, poursuit le joueur à moins de 8 cases, lance un quiz au contact.
- **Sortie** : niveau suivant, plus grand, avec plus de coffres, portails et monstres.

## Actions et effets cachés

Effets des portails, tirés au hasard :

| Effet | Durée |
|---|---|
| Commandes inversées | 10 s |
| Aveuglement (vision d'une case) | 10 s |
| Ralentissement | 10 s |
| Vitesse (annule le ralentissement, et inversement) | 10 s |
| Lumière : labyrinthe entièrement révélé | 6 s |
| Gel des monstres | 8 s |
| Téléportation | instantané |
| Soin : +1 cœur, 5 au maximum | instantané |

Quiz des monstres :
- Question : l'année d'une invention réelle déjà connue (partie en cours ou musée), parmi trois
  propositions.
- Bonne réponse : le monstre disparaît, +1 jeton.
- Mauvaise réponse : -1 cœur, le monstre s'enfuit.
- Aucune carte réelle connue : le monstre s'enfuit sans combat et réapparaît ailleurs.

Jetons : à l'ouverture d'un coffre, miser un jeton (une fois par coffre) donne 0, 1 ou 2 cartes en
plus, une chance sur trois chacun.

Astuces : les coffres sont placés en priorité dans les culs-de-sac. Les cartes prospectives ne
tombent jamais dans un quiz.

## Classement

Anonyme, seul le pseudo est enregistré. Tri : nombre de cartes, puis chrono (qui départage les
collections complètes). Le niveau atteint et les monstres vaincus sont aussi enregistrés. Le rang
s'affiche en fin de partie.

## Vue visiteur

Un lien spectateur s'affiche pendant la partie, et `/watch` liste les parties en direct. Le
spectateur suit la partie en temps réel, reçue en pair-à-pair depuis le navigateur du joueur (voir
[defi-p2p.md](defi-p2p.md)).

## Non réalisé

Tir et murs destructibles, séquences de portes, bande son, multijoueur jouable (la vue visiteur est
en lecture seule).
