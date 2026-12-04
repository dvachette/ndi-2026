<script setup lang="ts">
import { RouterLink, RouterView } from 'vue-router'
import { SITE_NAME } from './router'
</script>

<template>
  <header class="facade">
    <RouterLink to="/maze" class="brand">
      <span class="name">{{ SITE_NAME }}</span>
      <span class="tagline">Musée des réussites de l’Humanité, de 2006 à 2046</span>
    </RouterLink>
    <nav aria-label="Salles du musée">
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
.facade,
main {
  width: min(62rem, 100% - 2rem);
  margin: 0 auto;
}
.facade {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem 2rem;
  align-items: flex-end;
  justify-content: space-between;
  padding: 1.75rem 0 1rem;
  border-bottom: 1px solid var(--brass-deep);
}
.brand {
  display: flex;
  flex-direction: column;
  color: var(--on-wall);
  text-decoration: none;
}
.name {
  font-family: var(--serif);
  font-size: 1.9rem;
  font-weight: 600;
  line-height: 1.1;
  letter-spacing: 0.01em;
}
.tagline {
  color: var(--brass-light);
  font-family: var(--serif);
  font-style: italic;
}
nav {
  display: flex;
  gap: 1.5rem;
}
nav a {
  padding-bottom: 0.2rem;
  border-bottom: 2px solid transparent;
  color: var(--on-wall-muted);
  text-decoration: none;
}
nav a:hover {
  color: var(--on-wall);
}
nav a.router-link-active {
  border-bottom-color: var(--brass);
  color: var(--on-wall);
}
main {
  padding-bottom: 4rem;
}
</style>
