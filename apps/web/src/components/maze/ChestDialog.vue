<script setup lang="ts">
import { ref, watch } from 'vue'
import type { HudChest } from '@/stores/game'
import ChestOpening from './ChestOpening.vue'

/** readonly: spectator view, the chest is shown without the buttons. */
const props = defineProps<{ chest: HudChest; tokens: number; readonly?: boolean }>()
const emit = defineEmits<{
  (e: 'gamble'): void
  (e: 'close'): void
}>()

// The opening animation plays when the chest opens, and again for a gamble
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
    <ChestOpening v-if="playing" class="opening" @ended="playing = false" />

    <div v-else class="content">
      <h2 id="chest-title">{{ chest.extraCards ? 'Pari' : 'Coffre ouvert' }}</h2>
      <ul class="cards">
        <li v-for="card in chest.cards" :key="card.id" class="card">
          <span class="year">{{ card.year }}</span>
          <span class="title">{{ card.title }}</span>
        </li>
        <li v-if="chest.cards.length === 0" class="muted">Aucune nouvelle carte.</li>
      </ul>

      <template v-if="chest.extraCards">
        <p :class="['verdict', chest.extraCards.length ? 'good' : 'bad']">
          {{
            chest.extraCards.length
              ? `Pari gagné : ${chest.extraCards.length} carte(s) en plus.`
              : 'Pari perdu : le coffre était vide.'
          }}
        </p>
        <ul v-if="chest.extraCards.length" class="cards">
          <li v-for="card in chest.extraCards" :key="card.id" class="card extra">
            <span class="year">{{ card.year }}</span>
            <span class="title">{{ card.title }}</span>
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
          Parier un jeton : 0 à 2 cartes en plus ({{ tokens }} jeton{{ tokens > 1 ? 's' : '' }})
        </button>
        <button type="button" :autofocus="!chest.canGamble" @click="emit('close')">
          Continuer
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.dialog {
  width: min(30rem, 100%);
  overflow: hidden;
  border: 1px solid var(--brass-deep);
  border-radius: 2px;
  background: var(--paper);
  color: var(--ink);
  box-shadow: 0 1.5rem 3rem rgb(0 0 0 / 0.55);
}
.content {
  padding: 1.25rem 1.5rem 1.5rem;
}
h2 {
  margin: 0 0 0.75rem;
  font-size: 1.4rem;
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
  display: flex;
  gap: 0.75rem;
  align-items: baseline;
  padding: 0.5rem 0.75rem;
  border-left: 3px solid var(--brass);
  background: #fff;
}
.card.extra {
  border-left-color: var(--good);
}
.year {
  color: var(--brass-deep);
  font-family: var(--serif);
  font-size: 1.1rem;
  font-weight: 600;
  font-variant-numeric: lining-nums tabular-nums;
}
.title {
  font-weight: 600;
}
.muted {
  color: var(--ink-muted);
}
.verdict {
  margin: 0.75rem 0 0.5rem;
  font-weight: 700;
}
.good {
  color: var(--good);
}
.bad {
  color: var(--bad);
}
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
  margin-top: 1rem;
}
button {
  padding: 0.5rem 1.1rem;
  border: 1px solid var(--ink);
  border-radius: 2px;
  background: transparent;
  color: var(--ink);
  font-weight: 600;
  cursor: pointer;
}
button:hover,
button:focus-visible {
  background: var(--ink);
  color: var(--paper);
}
button.gamble {
  border-color: var(--brass-deep);
  background: var(--brass);
  color: var(--ink);
}
button.gamble:hover,
button.gamble:focus-visible {
  background: var(--brass-light);
  color: var(--ink);
}
</style>
