<script setup lang="ts">
import { ref, watch } from 'vue'
import type { HudChest } from '@/stores/game'
import ChestOpeningVideo from './ChestOpeningVideo.vue'

/** readonly: spectator view, the chest is shown without the buttons. */
const props = defineProps<{ chest: HudChest; tokens: number; readonly?: boolean }>()
const emit = defineEmits<{
  (e: 'gamble'): void
  (e: 'close'): void
}>()

// The video plays when the chest opens, and again for a gamble
const playing = ref(true)
watch(
  () => props.chest.extraCards,
  (extra, before) => {
    if (extra && !before) playing.value = true
  },
)
</script>

<template>
  <div class="dialog" role="dialog" aria-modal="true" aria-labelledby="chest-title">
    <h2 id="chest-title">{{ chest.extraCards ? 'Pari' : 'Coffre ouvert' }}</h2>
    <ChestOpeningVideo v-if="playing" @ended="playing = false" />

    <template v-else>
      <ul class="cards">
        <li v-for="card in chest.cards" :key="card.id" class="card">
          <span class="year">{{ card.year }}</span> {{ card.title }}
        </li>
        <li v-if="chest.cards.length === 0" class="muted">Aucune nouvelle carte.</li>
      </ul>

      <template v-if="chest.extraCards">
        <p :class="['verdict', chest.extraCards.length ? 'good' : 'bad']">
          {{
            chest.extraCards.length
              ? `Pari gagné : +${chest.extraCards.length} carte(s) !`
              : 'Pari perdu : rien de plus.'
          }}
        </p>
        <ul v-if="chest.extraCards.length" class="cards">
          <li v-for="card in chest.extraCards" :key="card.id" class="card extra">
            <span class="year">{{ card.year }}</span> {{ card.title }}
          </li>
        </ul>
      </template>

      <div v-if="!readonly" class="actions">
        <button
          v-if="chest.canGamble"
          type="button"
          class="gamble"
          :autofocus="chest.canGamble"
          @click="emit('gamble')"
        >
          🪙 Parier un jeton : 0 à 2 cartes en plus ({{ tokens }})
        </button>
        <button type="button" :autofocus="!chest.canGamble" @click="emit('close')">
          Continuer
        </button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.dialog {
  width: min(28rem, 100%);
  padding: 1.25rem;
  border-radius: 0.75rem;
  background: #fbf7ee;
  color: #1d1f2b;
  box-shadow: 0 1rem 3rem rgb(0 0 0 / 0.5);
  text-align: center;
}
h2 {
  margin: 0 0 0.75rem;
}
.cards {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  margin: 0 0 0.75rem;
  padding: 0;
  list-style: none;
}
.card {
  padding: 0.5rem 0.75rem;
  border: 2px solid #d9a521;
  border-radius: 0.5rem;
  background: #fff;
  font-weight: 600;
}
.card.extra {
  border-color: #8e5bd9;
}
.year {
  color: #6b6f85;
  font-variant-numeric: tabular-nums;
}
.muted {
  color: #6b6f85;
}
.verdict {
  font-weight: 700;
}
.good {
  color: #1f7a3a;
}
.bad {
  color: #a02a30;
}
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
  justify-content: center;
}
button {
  padding: 0.5rem 1.1rem;
  border: 2px solid #2c2f45;
  border-radius: 0.5rem;
  background: #fff;
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}
button:hover,
button:focus-visible {
  background: #2c2f45;
  color: #fff;
}
button.gamble {
  border-color: #b8860b;
  background: #fdf0c8;
}
</style>
