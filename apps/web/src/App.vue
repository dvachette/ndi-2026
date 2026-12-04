<script setup lang="ts">
import { RouterLink, RouterView } from 'vue-router'
</script>

<template>
  <header>
    <strong>Le labyrinthe des inventions</strong>
    <nav>
      <RouterLink to="/maze">Jouer</RouterLink>
      <RouterLink to="/watch">Parties en direct</RouterLink>
      <RouterLink to="/about">À propos</RouterLink>
    </nav>
  </header>
  <main>
    <RouterView />
  </main>
</template>

<style scoped>
header,
main {
  margin: 0 auto;
  max-width: 48rem;
  font-family: system-ui, sans-serif;
}
header {
  display: flex;
  gap: 2rem;
  padding: 1rem 0;
}
nav {
  display: flex;
  gap: 1rem;
}
nav a.router-link-exact-active {
  font-weight: bold;
}
</style>
