# Défi pair-à-pair

- **Production :** https://ndi-2026.dvachette.fr
- **Jouer :** https://ndi-2026.dvachette.fr/maze — **Regarder :** https://ndi-2026.dvachette.fr/watch
- **Code :** https://github.com/dvachette/ndi-2026
- **Équipe Peluchards :** Donatien Vachette, Kylian Gagnon, Alessandro Molina, Aloys Gayet, Nathalie Anquetil, Florian Quillon, Ethan Fayt, Elise Four.

Projet : *Le labyrinthe des inventions*, un jeu de collection d'inventions (2006–2046) pour le sujet
national.

## La partie P2P : regarder un joueur en direct

Le joueur diffuse sa partie (position, monstres, coffres, effets, combats, journal) depuis son
navigateur vers ses spectateurs, par `RTCDataChannel`. Le serveur ne voit pas passer ces données.

Pour essayer : lancer une partie sur `/maze`, puis ouvrir le lien spectateur affiché (ou choisir le
joueur sur `/watch`) dans un autre navigateur.

## Fonctionnement

```
 Joueur (hôte)               Signalisation (WebSocket)            Spectateur
   join, announce  ----->                               <-----  list, join
   <-------------- offre/réponse SDP, candidats ICE -------------->
   ================= RTCDataChannel (P2P, chiffré DTLS) ==========>
     snapshot (début, niveau, arrivée), ~15 frames/s, fin
```

- Une room par joueur, qui en est l'hôte. Chaque spectateur a une connexion directe avec lui
  (étoile).
- Protocole (`apps/web/src/p2p/protocol.ts`) : un `snapshot` complet au début, à chaque niveau et à
  l'arrivée d'un spectateur, puis des `frame` légères (~15/s), puis `end`. Le spectateur redessine
  avec le même moteur de rendu que le joueur.
- WebRTC natif, sans bibliothèque : `apps/web/src/p2p/p2p.ts`, `composables/useBroadcast.ts`,
  `views/WatchView.vue`, `apps/api/src/signaling.ts`.

## Le back-end restant

| Composant | Rôle | Voit les parties ? |
|---|---|---|
| Signalisation WebSocket | échange SDP/ICE, annuaire (pseudo et statut) | non |
| STUN public | découverte de l'adresse publique | non |
| TURN (coturn) | relais quand la connexion directe échoue (NAT symétrique, 4G) | non, flux chiffré |
| API scores + PostgreSQL | classement commun | score final seulement |

Les identifiants TURN sont temporaires (12 h), signés par l'API (`GET /api/ice-servers`) avec un
secret qui reste sur le serveur.

Tout le reste tourne dans le navigateur : génération des labyrinthes, moteur, monstres, quiz,
chrono. La collection de chaque joueur reste dans son stockage local.

## Ce que le P2P économise

- Pas de serveur qui reçoit et rediffuse chaque partie 15 fois par seconde : c'est le navigateur du
  joueur qui envoie.
- Pas de modèle de données côté serveur : l'état diffusé est celui du moteur front, relu par le même
  code de rendu.
- La signalisation fait environ 140 lignes, dans le processus de l'API. Seul le classement exige
  vraiment un back-end ; le reste pourrait être un site statique avec une signalisation publique.

## Pouvoir rendu aux utilisateurs, et limites

Les données restent chez l'utilisateur : collection dans son navigateur, partie envoyée directement
à ses amis, aucun compte.

Limites :
- **Confiance** : le spectateur croit ce que l'hôte envoie, et le score n'est pas vérifié par le
  serveur.
- **Persistance** : la collection disparaît avec les données du navigateur et ne suit pas
  l'utilisateur d'un appareil à l'autre.
- **Échelle** : un flux par spectateur, adapté à quelques amis, pas à des centaines.
- **Réseaux restrictifs** : le relais TURN recentralise le trafic (toujours chiffré).
- **Modération** : l'annuaire n'expose qu'un pseudo et un statut ; le contenu des parties échappe au
  serveur.
