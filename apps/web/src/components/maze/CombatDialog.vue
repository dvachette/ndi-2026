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
    <p class="kicker">Un monstre vous barre la route !</p>
    <h2 id="combat-title">En quelle année ?</h2>
    <p class="card-title">« {{ combat.card.title }} »</p>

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
        {{ correct ? 'Bonne réponse !' : `Raté : c’était en ${combat.card.year}.` }}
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
  max-width: 26rem;
  padding: 1.5rem;
  border-radius: 0.75rem;
  background: #fbf7ee;
  color: #1d1f2b;
  box-shadow: 0 1rem 3rem rgb(0 0 0 / 0.5);
  text-align: center;
}
.kicker {
  margin: 0;
  color: #c8353c;
  font-size: 0.85rem;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}
h2 {
  margin: 0.25rem 0;
}
.card-title {
  font-size: 1.1rem;
  font-style: italic;
}
.options {
  display: flex;
  gap: 0.75rem;
  justify-content: center;
}
button {
  padding: 0.5rem 1.25rem;
  border: 2px solid #2c2f45;
  border-radius: 0.5rem;
  background: #fff;
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}
button:not(:disabled):hover,
button:focus-visible {
  background: #2c2f45;
  color: #fff;
}
button:disabled {
  color: inherit;
  cursor: default;
}
.verdict {
  font-weight: 700;
}
.good {
  color: #1f7a3a;
}
.bad {
  color: #c8353c;
}
.summary {
  font-size: 0.95rem;
  line-height: 1.4;
}
</style>
