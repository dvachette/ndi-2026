<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import type { LiveRoom, LiveStatus } from '@ndi-2026/shared'
import { watchLobby } from '@/p2p/lobby'

const STATUS_LABEL: Record<LiveStatus, string> = {
  playing: 'En jeu',
  ended: 'Partie finie',
  waiting: 'En pause',
}
// Les parties en cours d'abord
const STATUS_ORDER: Record<LiveStatus, number> = { playing: 0, ended: 1, waiting: 2 }

const rooms = ref<LiveRoom[] | null>(null)
const failed = ref(false)
const search = ref('')
let stop: (() => void) | null = null

const visible = computed(() => {
  const query = search.value.trim().toLocaleLowerCase()
  return (rooms.value ?? [])
    .filter((r) => r.playerName.toLocaleLowerCase().includes(query))
    .sort(
      (a, b) =>
        STATUS_ORDER[a.status] - STATUS_ORDER[b.status] ||
        b.spectators - a.spectators ||
        a.playerName.localeCompare(b.playerName),
    )
})

function sinceLabel(iso: string): string {
  const minutes = Math.floor((Date.now() - new Date(iso).getTime()) / 60_000)
  return minutes < 1 ? 'à l’instant' : `il y a ${minutes} min`
}

onMounted(() => {
  stop = watchLobby(
    (list) => {
      rooms.value = list
      failed.value = false
    },
    () => {
      failed.value = true
    },
  )
})

onUnmounted(() => stop?.())
</script>

<template>
  <h1>Parties en direct</h1>
  <p class="muted">
    Choisissez un joueur à regarder. Le serveur ne sert qu’à vous le présenter : la partie arrive
    ensuite directement depuis son navigateur, en pair-à-pair.
  </p>

  <label class="search">
    Rechercher un joueur
    <input v-model="search" type="search" placeholder="Nom du joueur…" autocomplete="off" />
  </label>

  <p v-if="failed" class="error">Impossible de joindre le serveur de signaling.</p>
  <p v-else-if="rooms === null" class="muted">Chargement…</p>
  <p v-else-if="rooms.length === 0" class="muted">
    Personne ne joue pour l’instant. <RouterLink to="/maze">Lancez une partie !</RouterLink>
  </p>
  <p v-else-if="visible.length === 0" class="muted">
    Aucun joueur ne correspond à « {{ search }} ».
  </p>

  <ul v-if="visible.length > 0" class="rooms">
    <li v-for="r in visible" :key="r.room">
      <RouterLink :to="`/watch/${r.room}`" class="room">
        <strong class="name">{{ r.playerName }}</strong>
        <span :class="['status', r.status]">{{ STATUS_LABEL[r.status] }}</span>
        <span class="muted">
          {{ r.spectators }} spectateur{{ r.spectators > 1 ? 's' : '' }}, {{ sinceLabel(r.since) }}
        </span>
        <span class="cta">Regarder</span>
      </RouterLink>
    </li>
  </ul>
</template>

<style scoped>
.muted {
  color: var(--on-wall-muted);
}
.error {
  color: var(--bad-on-wall);
}
.search {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  max-width: 26rem;
  margin: 1.25rem 0;
  font-weight: 600;
}
.search input {
  padding: 0.5rem 0.6rem;
  border: 1px solid var(--brass-deep);
  border-radius: 2px;
  background: var(--paper);
  color: var(--ink);
}
.rooms {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  padding: 0;
  list-style: none;
}
.room {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1.25rem;
  align-items: baseline;
  padding: 0.8rem 1rem;
  border-left: 3px solid var(--brass);
  border-radius: 1px;
  background: var(--paper);
  color: var(--ink);
  text-decoration: none;
  box-shadow: 0 0.5rem 1rem rgb(0 0 0 / 0.3);
}
.room:hover,
.room:focus-visible {
  border-left-color: var(--brass-light);
  outline: 2px solid var(--brass-light);
}
.room .muted {
  color: var(--ink-muted);
}
.name {
  font-family: var(--serif);
  font-size: 1.2rem;
}
.status {
  font-size: 0.85rem;
  font-weight: 600;
}
.status.playing {
  color: var(--good);
}
.cta {
  margin-left: auto;
  color: var(--brass-deep);
  font-weight: 700;
}
</style>
