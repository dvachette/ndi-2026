# Défi pair-à-pair — nos choix

- **Site :** https://ndi-2026.dvachette.fr/maze (jouer) et https://ndi-2026.dvachette.fr/watch (regarder)
- **Code source :** https://github.com/dvachette/ndi-2026
- **Équipe Peluchards** : Donatien Vachette, Kylian Gagnon, Alessandro Molina, Aloys Gayet, Nathalie Anquetil, Florian Quillon, Ethan Fayt, Elise Four.

Projet : *Le labyrinthe des inventions*, un jeu de collection d'inventions (2006–2046) pour le sujet
national, *le musée des réussites de l'Humanité*.

## La partie collaborative en P2P : regarder la partie d'un ami

Pendant qu'il joue, le joueur **diffuse sa partie en direct** à ses spectateurs, depuis son
navigateur : position, monstres, coffres, effets en cours, combats, ouvertures de coffre, journal.
**Le serveur ne voit jamais passer ces données** : elles circulent dans des canaux de données
WebRTC (`RTCDataChannel`), de navigateur à navigateur.

Pour l'essayer :
1. Ouvrir https://ndi-2026.dvachette.fr/maze et lancer une partie. Le lien spectateur s'affiche
   au-dessus du jeu, avec le nombre de spectateurs.
2. Dans un autre navigateur ou sur un autre appareil, ouvrir ce lien, ou choisir le joueur dans la
   liste de https://ndi-2026.dvachette.fr/watch.

## Comment ça marche

```
 Joueur (hôte)                     Serveur de signalisation          Spectateur
      |  join room, announce  ----->  (WebSocket, /signal)  <-----  list, join room
      |  <----- offre / réponse SDP, candidats ICE (relayés une fois) ----->  |
      |                                                                       |
      |  ==================  RTCDataChannel (P2P, chiffré DTLS)  ===========>  |
      |   snapshot au début et à chaque niveau, puis ~15 frames/s, fin        |
```

- **Une room par joueur** : il la crée en arrivant sur `/maze` et en est l'hôte. Chaque spectateur
  ouvre une connexion WebRTC directe avec lui (topologie en étoile).
- **Protocole** (`apps/web/src/p2p/protocol.ts`) :
  - un `snapshot` complet (labyrinthe compris) au début de la partie, à chaque niveau et à
    l'arrivée d'un spectateur ;
  - des `frame` légères environ 15 fois par seconde, avec seulement ce qui bouge ;
  - un message `end` en fin de partie.
  Le spectateur reconstruit l'état et le dessine avec **le même moteur de rendu** que le joueur.
  Aucune logique n'est dupliquée côté serveur.
- **Code** : `apps/web/src/p2p/p2p.ts` (WebRTC natif, sans bibliothèque),
  `apps/web/src/composables/useBroadcast.ts` (diffusion), `apps/web/src/views/WatchView.vue`
  (spectateur), `apps/api/src/signaling.ts` (signalisation).

## Le back-end, et pourquoi il reste

| Composant | Rôle | Voit-il les données de jeu ? |
|---|---|---|
| Signalisation WebSocket (`/signal`) | Présenter les pairs : échange des offres SDP et des candidats ICE, puis annuaire des parties en direct (pseudo et statut seulement) | Non |
| STUN public (Google) | Permettre à chaque navigateur de connaître son adresse publique | Non |
| TURN (coturn, sur notre serveur) | Relais de secours quand une connexion directe est impossible (NAT symétrique, réseaux mobiles). Il transporte des paquets **chiffrés de bout en bout** (DTLS) qu'il ne peut pas lire | Non (chiffré) |
| API `/api/scores` et PostgreSQL | Le classement : seule donnée qui doit survivre et être commune à tous | Score final uniquement |

Les identifiants TURN sont **temporaires** (12 h), signés par l'API avec un secret qui reste sur le
serveur (`GET /api/ice-servers`). Aucun mot de passe n'est écrit dans le code du front.

**Tout le reste est côté client** : génération des labyrinthes, moteur de jeu, monstres, quiz,
coffres, chrono. **Le musée** (la collection de cartes de chaque joueur) reste dans le stockage
local de son navigateur. Il n'existe sur aucun serveur.

## Ce que le P2P nous a économisé

- **Pas de serveur de jeu** : sans P2P, la vue visiteur aurait demandé un serveur qui reçoit
  l'état de chaque partie 15 fois par seconde et le rediffuse à chaque spectateur, avec la
  bande passante et la charge qui vont avec. Ici, c'est le navigateur du joueur qui envoie, et le
  serveur ne gère que quelques messages par connexion.
- **Pas de double implémentation** : l'état diffusé est directement l'état du moteur du front, et
  le spectateur le relit avec le même code de rendu. Aucun modèle de données à maintenir côté
  serveur pour les parties.
- **Coût** : la signalisation tient dans environ 140 lignes, dans le même processus que l'API. Elle
  pourrait être remplacée par un service public de signalisation, et le front servi comme site
  statique. Seul le classement demande un back-end.

## Ce que ça rend aux utilisateurs, et les limites

**Pour l'utilisateur**
- Ses données restent chez lui : sa collection n'est stockée que dans son navigateur, sa partie va
  directement à ses amis, et le serveur n'en garde aucune trace.
- Pas de compte : un pseudo suffit pour le classement.

**Limites, honnêtement**
- **Confiance** : le spectateur croit ce que le navigateur du joueur lui envoie. Un joueur pourrait
  modifier sa diffusion, et le score envoyé au classement n'est pas vérifié par le serveur.
- **Persistance** : le musée vit dans le navigateur. Vider ses données de navigation le vide, et il
  ne suit pas l'utilisateur d'un appareil à l'autre.
- **Passage à l'échelle** : l'hôte envoie un flux par spectateur (topologie en étoile). Ça convient
  à quelques amis, pas à des centaines de spectateurs. Il faudrait alors faire relayer le flux par
  les spectateurs eux-mêmes.
- **Réseaux restrictifs** : derrière certains NAT, la connexion directe échoue. Le relais TURN prend
  alors le relais, ce qui recentralise le trafic (toujours chiffré).
- **Modération** : l'annuaire n'affiche qu'un pseudo et un statut. Le contenu des parties, lui,
  n'est pas modérable, puisqu'il ne passe pas par nous.
