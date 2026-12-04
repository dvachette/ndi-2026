<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import type { LiveRoom, LiveStatus } from '@ndi-2026/shared'
import { watchLobby } from '@/p2p/lobby'

const STATUS_LABEL: Record<LiveStatus, string> = {
  playing: '🟢 En jeu',
  ended: '🏁 Partie finie',
  waiting: '⏸ En pause',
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
  <h1>👀 Parties en direct</h1>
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
          {{ r.spectators }} spectateur{{ r.spectators > 1 ? 's' : '' }} ·
          {{ sinceLabel(r.since) }}
        </span>
        <span class="cta">Regarder →</span>
      </RouterLink>
    </li>
  </ul>
</template>

<style scoped>
.muted {
  color: #4a4e63;
}
.error {
  color: #a02a30;
}
.search {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  max-width: 26rem;
  margin: 1rem 0;
  font-weight: 600;
}
.search input {
  padding: 0.45rem 0.6rem;
  border: 2px solid #2c2f45;
  border-radius: 0.4rem;
  font: inherit;
}
.rooms {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding: 0;
  list-style: none;
}
.room {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1.25rem;
  align-items: baseline;
  padding: 0.75rem 1rem;
  border-radius: 0.6rem;
  background: #fbf7ee;
  color: inherit;
  text-decoration: none;
}
.room:hover,
.room:focus-visible {
  outline: 2px solid #1f8a8a;
}
.name {
  font-size: 1.1rem;
}
.status {
  font-size: 0.85rem;
  font-weight: 600;
}
.status.playing {
  color: #1f7a3a;
}
.cta {
  margin-left: auto;
  color: #1f8a8a;
  font-weight: 600;
}
</style>
