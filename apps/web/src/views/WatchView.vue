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
  <h1>Spectateur</h1>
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
    <span class="timer" aria-label="Chrono">{{ formatDuration(view.elapsed) }}</span>
    <span>Cartes {{ view.cards.length }}/{{ CARDS.length }}</span>
    <span>Coffres : {{ view.chestsLeft }}</span>
    <span>Monstres : {{ view.monstersLeft }}</span>
    <span
      v-for="effect in view.effects"
      :key="effect.id"
      :class="['effect', effect.kind]"
      :title="effect.description"
    >
      {{ effect.icon }} {{ effect.label }} {{ effect.secondsLeft }} s
    </span>
  </div>

  <div class="stage">
    <canvas ref="canvas" width="960" height="560"></canvas>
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
  margin: 1.25rem 0 0;
  font-size: 0.9rem;
}
.muted {
  color: var(--on-wall-muted);
}
.error {
  color: var(--bad-on-wall);
}
.hud {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem 1.5rem;
  align-items: center;
  margin-top: 1rem;
  padding: 0.6rem 1rem;
  border: 1px solid var(--brass-deep);
  border-radius: 2px;
  background: var(--wall-deep);
  font-weight: 600;
}
.hearts {
  color: #e0565e;
  font-size: 1.2rem;
  letter-spacing: 0.1em;
}
.hearts .empty {
  color: var(--wall-line);
}
.timer {
  color: var(--brass-light);
  font-family: var(--serif);
  font-size: 1.25rem;
  font-variant-numeric: lining-nums tabular-nums;
}
.effect {
  padding: 0.1rem 0.6rem;
  border-radius: 2px;
  font-size: 0.85rem;
}
.effect.bonus {
  background: #cfe9d7;
  color: #1f5c35;
}
.effect.malus {
  background: #f3d2d4;
  color: #8a2730;
}
.effect.neutral {
  background: #e4dcf3;
  color: #4d3480;
}
.stage {
  position: relative;
  margin-top: 0.75rem;
  padding: 6px;
  border-radius: 3px;
  background: linear-gradient(145deg, var(--brass-light), var(--brass-deep) 55%, var(--brass));
  box-shadow: 0 1.5rem 3rem rgb(0 0 0 / 0.5);
}
canvas {
  display: block;
  width: 100%;
  height: auto;
  background: #0f1a18;
}
.overlay {
  position: absolute;
  inset: 6px;
  display: grid;
  place-items: center;
  padding: 1rem;
  overflow: auto;
  background: rgb(10 18 16 / 0.7);
}
.gameover {
  padding: 1.5rem 2rem;
  border: 1px solid var(--brass-deep);
  border-radius: 2px;
  background: var(--paper);
  color: var(--ink);
  text-align: center;
}
.gameover .muted {
  color: var(--ink-muted);
}
.log {
  min-height: 7.5rem;
  margin: 0.75rem 0 0;
  padding: 0;
  list-style: none;
  font-size: 0.95rem;
}
.log li {
  padding: 0.15rem 0;
}
.log li:not(:first-child) {
  opacity: 0.6;
}
.log .good {
  color: var(--good-on-wall);
}
.log .bad {
  color: var(--bad-on-wall);
}
.log .info {
  color: var(--on-wall-muted);
}
.cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(14rem, 1fr));
  gap: 1rem;
  padding: 0;
  list-style: none;
}
.card {
  padding: 0.9rem 1rem;
  border-top: 3px solid transparent;
  border-radius: 1px;
  background: var(--paper);
  color: var(--ink);
  box-shadow: 0 0.6rem 1.2rem rgb(0 0 0 / 0.35);
}
.card.latest {
  border-top-color: var(--brass);
}
.card.prospective {
  background:
    repeating-linear-gradient(-45deg, transparent 0 10px, rgb(141 109 38 / 0.07) 10px 20px),
    var(--paper);
}
.card h3 {
  margin: 0.25rem 0;
  font-size: 1.05rem;
}
.card p {
  margin: 0;
  font-size: 0.85rem;
  color: var(--ink-muted);
}
.meta {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  font-size: 0.8rem;
  font-style: italic;
}
.year {
  color: var(--brass-deep);
  font-family: var(--serif);
  font-size: 1.3rem;
  font-style: normal;
  font-weight: 600;
  font-variant-numeric: lining-nums;
}
</style>
