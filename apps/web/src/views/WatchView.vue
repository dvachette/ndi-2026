<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, shallowRef, useTemplateRef } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import ChestDialog from '@/components/maze/ChestDialog.vue'
import CombatDialog from '@/components/maze/CombatDialog.vue'
import { CARDS, cardById, type InventionCard } from '@/game/cards'
import { EFFECTS } from '@/game/effects'
import { MAX_HP } from '@/game/engine'
import { formatDuration } from '@/game/format'
import { render } from '@/game/render'
import { joinRoom, type P2P } from '@/p2p/p2p'
import {
  applyFrame,
  fromSnapshot,
  type GameMessage,
  type LogMessage,
  type SpectatorState,
} from '@/p2p/protocol'
import { chestView, type HudChest, type HudCombat, type HudEffect } from '@/stores/game'

/** Entre deux frames (~66 ms), le temps du jeu avance localement pour que les glissements restent fluides. */
const MAX_EXTRAPOLATION_MS = 150

type Status = 'connecting' | 'waiting' | 'live' | 'ended' | 'gone' | 'error'

/** Ce que le joueur voit autour du labyrinthe, recalculé à chaque message (pas à chaque image). */
interface View {
  level: number
  hp: number
  elapsed: number
  chestsLeft: number
  monstersLeft: number
  defeated: number
  effects: HudEffect[]
  combat: HudCombat | null
  chest: HudChest | null
  tokens: number
  /** Cartes de la partie, la plus récente en premier. */
  cards: InventionCard[]
  messages: LogMessage[]
}

const route = useRoute()
const room = String(route.params.room)
const canvas = useTemplateRef<HTMLCanvasElement>('canvas')

const status = ref<Status>('connecting')
const errorText = ref('')
const completed = ref(false)
const view = shallowRef<View | null>(null)
const hearts = computed(() => Array.from({ length: MAX_HP }, (_, i) => i < (view.value?.hp ?? 0)))

let p2p: P2P | null = null
let state: SpectatorState | null = null
let lastSeq = -1
let baseTime = 0 // temps du jeu dans la dernière frame
let receivedAt = 0 // quand on l'a reçue (horloge locale)
let frame = 0
let stopped = false

/** Même calcul que le HUD du joueur (stores/game.ts), à partir de l'état reçu. */
function toView(s: SpectatorState): View {
  const card = s.combat ? cardById(s.combat.cardId) : undefined
  return {
    level: s.level,
    hp: s.hp,
    elapsed: Math.floor(s.elapsed / 1000) * 1000,
    chestsLeft: s.chests.filter((c) => !c.opened).length,
    monstersLeft: s.monsters.length,
    defeated: s.defeated,
    effects: s.effects.map((e) => ({
      ...EFFECTS[e.id],
      secondsLeft: Math.ceil((e.until - s.time) / 1000),
    })),
    combat: s.combat && card ? { card, options: s.combat.options, answer: s.combat.answer } : null,
    chest: chestView(s.chestOpening, s.tokens),
    tokens: s.tokens,
    cards: s.ownedCards
      .map((id) => cardById(id))
      .filter((c): c is InventionCard => c !== undefined)
      .reverse(),
    messages: s.messages,
  }
}

function onGameMessage(message: GameMessage): void {
  // Un message en retard (ancien seq) ne doit pas faire reculer la partie
  if (message.seq <= lastSeq) return
  lastSeq = message.seq

  switch (message.type) {
    case 'snapshot':
      state = fromSnapshot(message)
      status.value = 'live'
      break
    case 'frame':
      if (!state) return // pas encore de snapshot : on attend
      applyFrame(state, message)
      break
    case 'end':
      completed.value = message.completed
      status.value = 'ended'
      return
  }
  baseTime = state.time
  receivedAt = performance.now()
  view.value = toView(state)
}

function tick(now: number): void {
  const ctx = canvas.value?.getContext('2d')
  if (ctx && state) {
    // Le temps s'arrête pendant les combats, comme chez le joueur
    if (state.status === 'playing') {
      state.time = baseTime + Math.min(now - receivedAt, MAX_EXTRAPOLATION_MS)
    }
    render(ctx, state, now)
  }
  frame = requestAnimationFrame(tick)
}

onMounted(async () => {
  frame = requestAnimationFrame(tick)
  try {
    const joined = await joinRoom(room)
    if (stopped) return joined.leave()
    p2p = joined
  } catch (err) {
    errorText.value = err instanceof Error ? err.message : String(err)
    status.value = 'error'
    return
  }

  // Le joueur a créé la room : c'est l'hôte. Les autres pairs sont des spectateurs, on les ignore.
  const playerId = p2p.hostId
  if (playerId === p2p.myId) {
    // Personne dans la room avant nous : le lien est mort ou la partie est finie
    status.value = 'gone'
    return
  }
  if (status.value === 'connecting') status.value = 'waiting'

  p2p.onMessage((from, data) => {
    if (from === playerId) onGameMessage(data as GameMessage)
  })
  p2p.onPeerLeft((peerId) => {
    if (peerId === playerId && status.value !== 'ended') status.value = 'gone'
  })
})

onUnmounted(() => {
  stopped = true
  cancelAnimationFrame(frame)
  p2p?.leave()
})
</script>

<template>
  <p class="back"><RouterLink to="/watch">← Toutes les parties en direct</RouterLink></p>
  <h1>👀 Spectateur</h1>
  <p class="muted">
    Partie <code>{{ room }}</code> — reçue directement depuis le navigateur du joueur, en
    pair-à-pair.
  </p>

  <p v-if="status === 'connecting'" class="muted">Connexion…</p>
  <p v-else-if="status === 'waiting'" class="muted">Connecté au joueur, en attente de la partie…</p>
  <p v-else-if="status === 'gone'" class="error">
    Le joueur n’est plus là (ou ce lien n’existe pas).
  </p>
  <p v-else-if="status === 'error'" class="error">{{ errorText }}</p>

  <div v-if="view" class="hud" aria-live="polite">
    <span>Niveau {{ view.level }}</span>
    <span class="hearts" :aria-label="`${view.hp} cœurs sur ${MAX_HP}`">
      <span v-for="(full, i) in hearts" :key="i" :class="{ empty: !full }">♥</span>
    </span>
    <span class="timer" aria-label="Chrono">⏱ {{ formatDuration(view.elapsed) }}</span>
    <span>🃏 Partie : {{ view.cards.length }}/{{ CARDS.length }}</span>
    <span>Coffres : {{ view.chestsLeft }}</span>
    <span>Monstres : {{ view.monstersLeft }}</span>
    <span
      v-for="effect in view.effects"
      :key="effect.id"
      :class="['effect', effect.kind]"
      :title="effect.description"
    >
      {{ effect.icon }} {{ effect.label }} {{ effect.secondsLeft }}s
    </span>
  </div>

  <div class="stage">
    <canvas ref="canvas" width="720" height="480"></canvas>
    <div v-if="status === 'ended'" class="overlay">
      <div class="gameover">
        <h2>{{ completed ? 'Collection complète !' : 'Partie terminée' }}</h2>
        <p v-if="view">
          {{ view.cards.length }}/{{ CARDS.length }} cartes en {{ formatDuration(view.elapsed) }},
          {{ view.defeated }} monstre(s) vaincu(s).
        </p>
        <p class="muted">Restez là : la prochaine partie du joueur s’affichera ici.</p>
      </div>
    </div>
    <div v-else-if="view?.combat" class="overlay">
      <CombatDialog :combat="view.combat" readonly />
    </div>
    <div v-else-if="view?.chest" class="overlay">
      <ChestDialog :chest="view.chest" :tokens="view.tokens" readonly />
    </div>
  </div>

  <ul v-if="view" class="log">
    <li v-for="msg in view.messages" :key="msg.id" :class="msg.tone">{{ msg.text }}</li>
  </ul>

  <section v-if="view" aria-labelledby="run-cards-title">
    <h2 id="run-cards-title">Cartes trouvées pendant la partie</h2>
    <p v-if="view.cards.length === 0" class="muted">Aucune pour l’instant.</p>
    <ul class="cards">
      <li
        v-for="(card, i) in view.cards"
        :key="card.id"
        :class="['card', { latest: i === 0, prospective: card.era === 'prospective' }]"
      >
        <div class="meta">
          <span class="year">{{ card.year }}</span>
          <span class="field">{{ card.field }}</span>
        </div>
        <h3>{{ card.title }}</h3>
        <p>{{ card.summary }}</p>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.back {
  margin: 0;
  font-size: 0.9rem;
}
.muted {
  color: #4a4e63;
}
.error {
  color: #a02a30;
}
.hud {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1.25rem;
  align-items: center;
  margin-bottom: 0.5rem;
  font-weight: 600;
}
.hearts {
  color: #c8353c;
  font-size: 1.2rem;
  letter-spacing: 0.1em;
}
.hearts .empty {
  color: #cfc8b8;
}
.timer {
  font-variant-numeric: tabular-nums;
}
.effect {
  padding: 0.1rem 0.5rem;
  border-radius: 999px;
  font-size: 0.85rem;
}
.effect.bonus {
  background: #d8f0dd;
  color: #1f7a3a;
}
.effect.malus {
  background: #f8d9da;
  color: #a02a30;
}
.effect.neutral {
  background: #e7defa;
  color: #5a3a96;
}
.stage {
  position: relative;
  width: fit-content;
  max-width: 100%;
}
canvas {
  display: block;
  max-width: 100%;
  border-radius: 0.5rem;
  background: #0d0e14;
}
.overlay {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  padding: 1rem;
  border-radius: 0.5rem;
  background: rgb(13 14 20 / 0.7);
}
.gameover {
  padding: 1.5rem 2rem;
  border-radius: 0.75rem;
  background: #fbf7ee;
  text-align: center;
}
.log {
  min-height: 7.5rem;
  margin: 0.75rem 0 0;
  padding: 0;
  list-style: none;
  font-size: 0.9rem;
}
.log li {
  padding: 0.15rem 0;
}
.log li:not(:first-child) {
  opacity: 0.6;
}
.log .good {
  color: #1f7a3a;
}
.log .bad {
  color: #a02a30;
}
.log .info {
  color: #4a4e63;
}
.cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(14rem, 1fr));
  gap: 0.75rem;
  padding: 0;
  list-style: none;
}
.card {
  padding: 0.75rem 1rem;
  border-radius: 0.6rem;
  background: #fbf7ee;
  border: 2px solid transparent;
}
.card.latest {
  border-color: #d9a521;
}
.card.prospective {
  background: #f1ecfb;
}
.card h3 {
  margin: 0.25rem 0;
  font-size: 1rem;
}
.card p {
  margin: 0;
  font-size: 0.85rem;
  color: #4a4e63;
}
.meta {
  display: flex;
  justify-content: space-between;
  font-size: 0.8rem;
  font-weight: 600;
}
.year {
  color: #1f8a8a;
}
</style>
