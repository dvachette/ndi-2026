# Le labyrinthe des inventions — Nuit de l'Info 2026

- **Production :** https://ndi-2026.dvachette.fr
- **Jouer :** https://ndi-2026.dvachette.fr/maze
- **Code :** https://github.com/dvachette/ndi-2026
- **Équipe Peluchards :** Donatien Vachette, Kylian Gagnon, Alessandro Molina, Aloys Gayet, Nathalie Anquetil, Florian Quillon, Ethan Fayt, Elise Four.

Sujet national : le musée des réussites de l'Humanité (2006–2046).

Notre musée est un jeu. On explore un labyrinthe 2D pour collectionner 31 cartes d'inventions,
exposées ensuite dans un musée personnel sous le jeu.

Guides des défis : [labyrinthe](defi-labyrinthe.md), [casino](defi-casino.md),
[pair-à-pair](defi-p2p.md).

## Jouer

Ouvrir `/maze`, saisir un pseudo, cliquer sur **Jouer**. Déplacement : flèches ou ZQSD.

## Le musée

- 20 réussites réelles (2006–2025) : CRISPR-Cas9, boson de Higgs, ondes gravitationnelles,
  vaccins à ARN messager, AlphaFold 2, James-Webb…
- 11 réussites prospectives (2028–2046), marquées « Prospective : fiction » : batteries
  sodium-ion, centrale à fusion sur le réseau, organes imprimés en 3D…
- La collection est gardée dans le navigateur, sans compte.
- Les monstres demandent la date des inventions réelles déjà découvertes : on révise en jouant.

## Technique

Vue 3, TypeScript, canvas 2D : tout le jeu tourne dans le navigateur. Une API Express/PostgreSQL
gère le classement et la signalisation WebRTC. Déploiement Docker Compose sur un VPS via GitHub
Actions.

En local : `npm install`, `cp .env.example .env`, `docker compose up -d db`, `npm run dev`
(détails dans le [README principal](../../README.md)).
