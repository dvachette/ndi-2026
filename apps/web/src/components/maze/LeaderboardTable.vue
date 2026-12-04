<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import type { ScoreEntry } from '@ndi-2026/shared'
import { fetchScores } from '@/api/scores'
import { CARDS } from '@/game/cards'
import { formatDuration } from '@/game/format'

const props = defineProps<{
  /** Entry to highlight (the run just submitted); a new value reloads the table. */
  highlightId?: number | null
}>()

const scores = ref<ScoreEntry[]>([])
const error = ref(false)

async function load(): Promise<void> {
  try {
    scores.value = await fetchScores(10)
    error.value = false
  } catch {
    error.value = true
  }
}

watch(() => props.highlightId, load)
onMounted(load)
</script>

<template>
  <section aria-labelledby="leaderboard-title">
    <h2 id="leaderboard-title">Classement</h2>
    <p v-if="error" class="muted">Classement indisponible.</p>
    <p v-else-if="scores.length === 0" class="muted">Aucune partie pour l’instant.</p>
    <table v-else>
      <thead>
        <tr>
          <th scope="col">#</th>
          <th scope="col">Nom</th>
          <th scope="col" class="num">Cartes</th>
          <th scope="col" class="num">Chrono</th>
          <th scope="col" class="num">Niveau</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(entry, i) in scores" :key="entry.id" :class="{ me: entry.id === highlightId }">
          <td>{{ i + 1 }}</td>
          <td>{{ entry.name }}</td>
          <td class="num">
            <span v-if="entry.completed" class="complete" title="Collection complète">✓</span>
            {{ entry.cards }}/{{ CARDS.length }}
          </td>
          <td class="num">{{ formatDuration(entry.durationMs) }}</td>
          <td class="num">{{ entry.level }}</td>
        </tr>
      </tbody>
    </table>
  </section>
</template>

<style scoped>
h2 {
  margin: 1.5rem 0 0.5rem;
}
.muted {
  color: #6b6f85;
}
table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.9rem;
}
th,
td {
  padding: 0.3rem 0.5rem;
  border-bottom: 1px solid #e3dccb;
  text-align: left;
}
.num {
  text-align: right;
  font-variant-numeric: tabular-nums;
}
.complete {
  color: #1f7a3a;
  font-weight: 700;
}
tr.me {
  background: #fdf0c8;
  font-weight: 700;
}
</style>
