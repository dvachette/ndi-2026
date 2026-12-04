# Défi « Labyrinthe » — guide pour le jury

- **Jouer :** https://ndi-2026.dvachette.fr/maze
- **Code source :** https://github.com/dvachette/ndi-2026
- **Équipe Peluchards** : Donatien Vachette, Kylian Gagnon, Alessandro Molina, Aloys Gayet, Nathalie Anquetil, Florian Quillon, Ethan Fayt, Elise Four.

Un labyrinthe 2D au thème du sujet national, *le musée des réussites de l'Humanité* : on y
collectionne les inventions de 2006 à 2046, contre la montre.

## Activer la partie

1. Ouvrir https://ndi-2026.dvachette.fr/maze
2. Saisir un pseudo, cliquer sur **Jouer**. Les règles sont résumées au-dessus du formulaire.
3. Flèches ou ZQSD pour se déplacer. **↻ Recommencer** et **Quitter** sont dans la barre du haut.

## Le but

**Speedrun de la collection complète** : réunir les 31 cartes d'inventions le plus vite possible.
Le chrono tourne dès le premier pas.

- La partie s'arrête quand la collection est complète (victoire) ou quand les cœurs tombent à 0.
- Chaque partie repart de zéro : seules les cartes trouvées pendant la partie comptent.

## Ce qu'on trouve dans le labyrinthe

| Élément | Effet |
|---|---|
| 🧰 **Coffre** | Donne une carte que vous n'avez pas encore. Une courte animation d'ouverture, puis la carte. Le chrono est en pause pendant cet écran. |
| 🟣 **Portail** | Un effet **caché** : tous les portails se ressemblent, l'effet n'est révélé qu'en le franchissant. Usage unique. |
| 👾 **Monstre** | Il erre, puis vous **poursuit** quand vous êtes proche. Au contact : un quiz. |
| 🚪 **Sortie** | Niveau suivant : un labyrinthe plus grand, avec plus de coffres, de portails et de monstres. |

Le labyrinthe est dans le brouillard : on ne voit que les couloirs autour de soi, et la carte se
dévoile au fur et à mesure de l'exploration.

## Résumé des actions et effets cachés

**Les 8 effets possibles d'un portail** (tirés au hasard à la création du niveau) :

| Effet | Type | Durée |
|---|---|---|
| 🔄 Commandes inversées : haut ↔ bas, gauche ↔ droite | malus | 10 s |
| 🌑 Aveuglement : la vision tombe à 1 case | malus | 10 s |
| 🐢 Ralentissement | malus | 10 s |
| ⚡ Vitesse | bonus | 10 s |
| 🔦 Lumière : tout le labyrinthe est révélé | bonus | 6 s |
| ❄️ Gel : les monstres sont figés | bonus | 8 s |
| 🌀 Téléportation vers une autre case du labyrinthe | neutre | instantané |
| ❤️ Soin : +1 cœur (5 au maximum) | bonus | instantané |

Vitesse et ralentissement s'annulent : le dernier franchi remplace l'autre.

**Combat contre un monstre : un quiz sur le musée**
- Le monstre demande **l'année** d'une invention réelle (2006–2025) que vous connaissez déjà,
  trouvée pendant la partie ou présente dans votre musée. Trois années sont proposées.
- **Bonne réponse** : le monstre disparaît et vous gagnez **un jeton 🪙**.
- **Mauvaise réponse** : vous perdez un cœur, et le monstre s'enfuit loin de vous.
- **Rien à vous demander** (aucune carte réelle connue) : « Vous avez de la chance : le monstre
  n'a rien à vous demander. Il s'enfuit ! ». Il réapparaît ailleurs dans le labyrinthe.

**Jetons et pari sur les coffres**
- À l'ouverture d'un coffre, on peut **parier un jeton**, une seule fois par coffre, pour gagner
  **0, 1 ou 2 cartes supplémentaires** (une chance sur trois chacun).
- Stratégie : battre des monstres coûte du temps mais rapporte des jetons, et les jetons peuvent
  faire gagner beaucoup de temps sur la collection.

**Astuces**
- Les coffres sont placés en priorité dans les **culs-de-sac**.
- Les cartes prospectives (2028–2046) ne tombent jamais dans un quiz : seules les réussites
  réelles sont datées.

## Classement

Classement global sur le serveur, anonyme : seul le pseudo est enregistré.

1. **Nombre de cartes** de la partie (décroissant) ;
2. **Chrono** (croissant) : il départage les collections complètes ;
3. on garde aussi le niveau atteint et le nombre de monstres vaincus.

À la fin de la partie, le jeu affiche votre rang, et le classement surligne votre ligne.

## Vue visiteur

Pendant une partie, un **lien spectateur** est affiché au-dessus du jeu. La page
https://ndi-2026.dvachette.fr/watch liste les parties en direct. Le spectateur voit la partie en
temps réel : déplacements, combats, coffres, effets, journal. La partie lui arrive **directement
depuis le navigateur du joueur**, en pair-à-pair WebRTC (voir [defi-p2p.md](defi-p2p.md)).

## Ce que nous n'avons pas fait

Pour gagner du temps à la lecture, voici les pistes du sujet que nous n'avons pas implémentées : le
tir et les murs destructibles, les séquences de portes, la bande son, et le multijoueur jouable (la
vue visiteur existe, en lecture seule).
