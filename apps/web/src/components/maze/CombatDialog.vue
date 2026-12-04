<script setup lang="ts">
import { computed } from 'vue'
import type { HudCombat } from '@/stores/game'

/** readonly : vue spectateur, on voit les choix sans pouvoir répondre. */
const props = defineProps<{ combat: HudCombat; readonly?: boolean }>()
const emit = defineEmits<{
  (e: 'answer', year: number): void
  (e: 'close'): void
}>()

const correct = computed(() => props.combat.answer === props.combat.card.year)
</script>

<template>
  <div class="dialog" role="dialog" aria-modal="true" aria-labelledby="combat-title">
    <p class="kicker">Un monstre vous barre la route</p>
    <h2 id="combat-title">En quelle année ?</h2>
    <p class="card-title">{{ combat.card.title }}</p>

    <div v-if="combat.answer === null" class="options">
      <button
        v-for="year in combat.options"
        :key="year"
        type="button"
        :disabled="readonly"
        @click="emit('answer', year)"
      >
        {{ year }}
      </button>
    </div>

    <template v-else>
      <p :class="['verdict', correct ? 'good' : 'bad']">
        {{ correct ? 'Bonne réponse : un jeton gagné.' : `Raté : c’était en ${combat.card.year}.` }}
      </p>
      <p class="summary">{{ combat.card.summary }}</p>
      <button v-if="!readonly" type="button" class="continue" autofocus @click="emit('close')">
        Continuer
      </button>
    </template>
  </div>
</template>

<style scoped>
.dialog {
  width: min(28rem, 100%);
  padding: 1.5rem 1.75rem;
  border: 1px solid var(--brass-deep);
  border-top: 4px solid var(--bad);
  border-radius: 2px;
  background: var(--paper);
  color: var(--ink);
  box-shadow: 0 1.5rem 3rem rgb(0 0 0 / 0.55);
  text-align: center;
}
.kicker {
  margin: 0;
  color: var(--bad);
  font-size: 0.9rem;
  font-weight: 600;
}
h2 {
  margin: 0.25rem 0 0.5rem;
  font-size: 1.6rem;
}
.card-title {
  margin: 0 0 1.25rem;
  font-family: var(--serif);
  font-size: 1.2rem;
  font-style: italic;
}
.options {
  display: flex;
  gap: 0.75rem;
  justify-content: center;
}
button {
  padding: 0.5rem 1.25rem;
  border: 1px solid var(--ink);
  border-radius: 2px;
  background: transparent;
  color: var(--ink);
  font-family: var(--serif);
  font-size: 1.15rem;
  font-weight: 600;
  font-variant-numeric: lining-nums;
  cursor: pointer;
}
button:not(:disabled):hover,
button:focus-visible {
  background: var(--ink);
  color: var(--paper);
}
button:disabled {
  cursor: default;
}
button.continue {
  font-family: var(--sans);
  font-size: 1rem;
}
.verdict {
  font-weight: 700;
}
.good {
  color: var(--good);
}
.bad {
  color: var(--bad);
}
.summary {
  font-size: 0.95rem;
  line-height: 1.5;
  text-align: left;
}
</style>
