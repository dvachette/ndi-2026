<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { CARDS } from '@/game/cards'
import { useCollectionStore } from '@/stores/collection'

const collection = useCollectionStore()
const { ownedSet } = storeToRefs(collection)

const cards = computed(() =>
  [...CARDS]
    .sort((a, b) => a.year - b.year)
    .map((card) => ({ card, owned: ownedSet.value.has(card.id) })),
)
const ownedCount = computed(() => cards.value.filter((c) => c.owned).length)

function reset(): void {
  if (window.confirm('Vider le musée ? Toutes les cartes trouvées seront perdues.')) {
    collection.reset()
  }
}
</script>

<template>
  <section aria-labelledby="museum-title">
    <header>
      <h2 id="museum-title">Votre musée des réussites</h2>
      <span class="count">{{ ownedCount }} / {{ cards.length }} cartes</span>
      <button v-if="ownedCount > 0" type="button" class="reset" @click="reset">Vider</button>
    </header>
    <p class="hint">
      Toutes les cartes trouvées au fil de vos parties, gardées sur cet appareil. Elles ne comptent
      pas pour le classement (chaque partie repart de zéro), mais les monstres peuvent vous
      interroger sur les inventions réelles qui y sont exposées.
    </p>
    <ul>
      <li
        v-for="{ card, owned } in cards"
        :key="card.id"
        :class="['card', { locked: !owned, prospective: card.era === 'prospective' }]"
      >
        <div class="meta">
          <span class="year">{{ card.year }}</span>
          <span v-if="owned" class="field">{{ card.field }}</span>
        </div>
        <template v-if="owned">
          <h3>{{ card.title }}</h3>
          <p>{{ card.summary }}</p>
          <p v-if="card.era === 'prospective'" class="badge">Prospective : fiction</p>
        </template>
        <p v-else class="unknown">???</p>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.hint {
  margin: 0 0 0.75rem;
  color: #4a4e63;
  font-size: 0.9rem;
}
header {
  display: flex;
  gap: 1rem;
  align-items: baseline;
}
h2 {
  margin: 1.5rem 0 0.75rem;
}
.count {
  color: #6b6f85;
}
.reset {
  margin-left: auto;
  border: none;
  background: none;
  color: #6b6f85;
  text-decoration: underline;
  cursor: pointer;
}
ul {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(11rem, 1fr));
  gap: 0.75rem;
  padding: 0;
  list-style: none;
}
.card {
  padding: 0.75rem;
  border: 2px solid #d9a521;
  border-radius: 0.5rem;
  background: #fbf7ee;
  color: #1d1f2b;
}
.card.prospective {
  border-style: dashed;
  border-color: #8e5bd9;
}
.card.locked {
  border: 2px dashed #b8b2a3;
  background: #f1ede4;
  color: #8a8578;
}
.meta {
  display: flex;
  justify-content: space-between;
  font-size: 0.8rem;
  font-weight: 600;
}
.year {
  font-variant-numeric: tabular-nums;
}
.field {
  color: #6b6f85;
}
h3 {
  margin: 0.35rem 0;
  font-size: 0.95rem;
}
p {
  margin: 0;
  font-size: 0.8rem;
  line-height: 1.35;
}
.badge {
  margin-top: 0.5rem;
  color: #8e5bd9;
  font-weight: 600;
}
.unknown {
  margin-top: 0.35rem;
  font-size: 1.25rem;
  letter-spacing: 0.2em;
}
</style>
