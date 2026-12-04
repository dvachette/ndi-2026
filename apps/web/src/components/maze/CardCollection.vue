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
      <h2 id="museum-title">Votre musée</h2>
      <span class="count">{{ ownedCount }} œuvres exposées sur {{ cards.length }}</span>
      <button v-if="ownedCount > 0" type="button" class="reset" @click="reset">Vider</button>
    </header>
    <p class="hint">
      Les cartes trouvées au fil de vos parties, gardées sur cet appareil. Elles ne comptent pas
      pour le classement (chaque partie repart de zéro), mais les monstres peuvent vous interroger
      sur les inventions réelles exposées ici.
    </p>
    <ul>
      <li
        v-for="{ card, owned } in cards"
        :key="card.id"
        :class="['cartel', { locked: !owned, prospective: card.era === 'prospective' }]"
      >
        <span class="year">{{ card.year }}</span>
        <template v-if="owned">
          <h3>{{ card.title }}</h3>
          <p class="field">{{ card.field }}</p>
          <p class="summary">{{ card.summary }}</p>
          <p v-if="card.era === 'prospective'" class="badge">Prospective : fiction</p>
        </template>
        <p v-else class="unknown">Emplacement vide : œuvre à découvrir</p>
      </li>
    </ul>
  </section>
</template>

<style scoped>
header {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 1rem;
  align-items: baseline;
  margin-top: 2.5rem;
}
h2 {
  margin: 0;
}
.count {
  color: var(--brass-light);
  font-family: var(--serif);
  font-style: italic;
}
.reset {
  margin-left: auto;
  border: none;
  background: none;
  color: var(--on-wall-muted);
  text-decoration: underline;
  cursor: pointer;
}
.hint {
  max-width: 44rem;
  margin: 0.5rem 0 1.25rem;
  color: var(--on-wall-muted);
}
ul {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(13rem, 1fr));
  gap: 1rem;
  padding: 0;
  list-style: none;
}
.cartel {
  padding: 0.9rem 1rem 1rem;
  border-radius: 1px;
  background: var(--paper);
  color: var(--ink);
  box-shadow: 0 0.6rem 1.2rem rgb(0 0 0 / 0.35);
}
.cartel.prospective {
  background:
    repeating-linear-gradient(-45deg, transparent 0 10px, rgb(141 109 38 / 0.07) 10px 20px),
    var(--paper);
}
.cartel.locked {
  border: 1px dashed var(--wall-line);
  background: transparent;
  box-shadow: none;
  color: var(--on-wall-muted);
}
.year {
  font-family: var(--serif);
  font-size: 1.6rem;
  font-weight: 600;
  line-height: 1;
  font-variant-numeric: lining-nums;
  color: var(--brass-deep);
}
.locked .year {
  color: var(--wall-line);
}
h3 {
  margin: 0.4rem 0 0.1rem;
  font-size: 1.05rem;
}
p {
  margin: 0;
}
.field {
  color: var(--ink-muted);
  font-size: 0.8rem;
  font-style: italic;
}
.summary {
  margin-top: 0.5rem;
  font-size: 0.85rem;
  line-height: 1.45;
}
.badge {
  margin-top: 0.6rem;
  color: var(--brass-deep);
  font-size: 0.8rem;
  font-weight: 600;
}
.unknown {
  margin-top: 0.5rem;
  font-size: 0.85rem;
  font-style: italic;
}
</style>
