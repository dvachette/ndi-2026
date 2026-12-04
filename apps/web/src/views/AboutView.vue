<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { CARDS, REAL_CARDS } from '@/game/cards'

const REPO_URL = 'https://github.com/dvachette/ndi-2026'
const TEAM = [
  'Donatien Vachette',
  'Kylian Gagnon',
  'Alessandro Molina',
  'Aloys Gayet',
  'Nathalie Anquetil',
  'Florian Quillon',
  'Ethan Fayt',
  'Elise Four',
]
</script>

<template>
  <h1>À propos</h1>

  <p>
    <strong>Le labyrinthe des inventions</strong> est notre réponse au sujet de la Nuit de l’Info
    2026 : <em>le musée des réussites de l’Humanité</em>. Ce musée se visite en jouant. On explore
    un labyrinthe pour retrouver les grandes inventions, découvertes et innovations de 2006 à 2046,
    et chaque carte trouvée rejoint votre musée personnel.
  </p>

  <h2>Le musée</h2>
  <ul>
    <li>
      {{ CARDS.length }} cartes : {{ REAL_CARDS.length }} réussites réelles (2006–2025) et
      {{ CARDS.length - REAL_CARDS.length }} réussites prospectives (2028–2046), entrevues lors de
      notre voyage en 2046. Ces dernières portent le badge <em>Prospective : fiction</em>.
    </li>
    <li>
      Les monstres vous interrogent sur la date des inventions réelles que vous avez déjà
      découvertes : on apprend en jouant.
    </li>
    <li>Votre musée est gardé dans votre navigateur : aucun compte, aucune donnée personnelle.</li>
  </ul>

  <h2>Jouer</h2>
  <ul>
    <li>
      <RouterLink to="/maze">Jouer</RouterLink> : réunir les {{ CARDS.length }} cartes le plus vite
      possible. Coffres, portails aux effets cachés, monstres-quiz, jetons à parier.
    </li>
    <li>
      <RouterLink to="/watch">Parties en direct</RouterLink> : regarder un joueur en temps réel. La
      partie arrive directement depuis son navigateur, en pair-à-pair (WebRTC).
    </li>
    <li>Classement anonyme : seul le pseudo est enregistré avec le score.</li>
  </ul>

  <h2>L’équipe Peluchards</h2>
  <p>{{ TEAM.join(', ') }}.</p>

  <h2>Sous le capot</h2>
  <p>
    Vue 3, TypeScript et canvas 2D : tout le jeu tourne dans le navigateur. Une petite API (Express,
    PostgreSQL) garde le classement et présente les joueurs à leurs spectateurs, sans jamais voir
    passer les parties.
  </p>
  <p>
    Code source :
    <a :href="REPO_URL" target="_blank" rel="noopener">{{ REPO_URL }}</a>
  </p>
</template>

<style scoped>
p,
ul {
  max-width: 44rem;
}
p,
li {
  line-height: 1.6;
}
h2 {
  margin-top: 2rem;
  color: var(--brass-light);
}
</style>
