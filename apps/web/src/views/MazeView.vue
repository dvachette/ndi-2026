<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import { PLAYER_NAME_MAX, playerNameSchema } from '@ndi-2026/shared'
import CardCollection from '@/components/maze/CardCollection.vue'
import ChestDialog from '@/components/maze/ChestDialog.vue'
import CombatDialog from '@/components/maze/CombatDialog.vue'
import LeaderboardTable from '@/components/maze/LeaderboardTable.vue'
import { useBroadcast } from '@/composables/useBroadcast'
import { useMazeGame } from '@/composables/useMazeGame'
import { formatDuration } from '@/game/format'

const NAME_KEY = 'ndi-2026:player-name'

const canvas = useTemplateRef<HTMLCanvasElement>('canvas')
const { hud, messages, scoreStatus, start, quit, answer, closeFight, gamble, closeChest } =
  useMazeGame(canvas)
const { watchUrl, spectators, error: broadcastError } = useBroadcast()

const name = ref(localStorage.getItem(NAME_KEY) ?? '')
const nameError = ref<string | null>(null)

const hearts = computed(() =>
  Array.from({ length: hud.value?.maxHp ?? 0 }, (_, i) => i < (hud.value?.hp ?? 0)),
)
const submittedId = computed(() =>
  scoreStatus.value.state === 'sent' ? scoreStatus.value.result.entry.id : null,
)

/** Restart or quit from the HUD: confirmed while the run is still going (it is not scored). */
function leave(action: 'restart' | 'quit', event: Event): void {
  ;(event.currentTarget as HTMLElement).blur()
  const running = hud.value && hud.value.status !== 'gameover'
  if (running && !window.confirm('Abandonner la partie en cours ? Elle ne sera pas classée.')) {
    return
  }
  if (action === 'restart') start(name.value)
  else quit()
}

function play(): void {
  const parsed = playerNameSchema.safeParse(name.value)
  if (!parsed.success) {
    nameError.value = `Choisissez un nom de 1 à ${PLAYER_NAME_MAX} caractères.`
    return
  }
  nameError.value = null
  name.value = parsed.data
  localStorage.setItem(NAME_KEY, parsed.data)
  start(parsed.data)
}
</script>

<template>
  <h1>Le labyrinthe des inventions</h1>
  <p class="intro">
    Speedrun : ouvrez les coffres pour réunir toutes les grandes réussites de l’humanité (2006–2046)
    le plus vite possible. Chaque partie repart de zéro : seules les cartes trouvées pendant la
    partie comptent pour le classement, qui départage les collections complètes au chrono. Elles
    rejoignent aussi votre musée (en bas de page), qui garde tout ce que vous avez trouvé au fil des
    parties. Les monstres vous interrogent sur une invention réelle que vous connaissez déjà :
    chaque victoire rapporte un jeton, à parier sur un coffre pour 0 à 2 cartes en plus. Méfiez-vous
    des portails. Déplacement : flèches ou ZQSD.
  </p>

  <p class="watch">
    <template v-if="broadcastError">
      <span class="error">Mode spectateur indisponible : {{ broadcastError }}</span>
    </template>
    <template v-else>
      👀 Lien spectateur (en pair-à-pair) :
      <a :href="watchUrl" target="_blank" rel="noopener">{{ watchUrl }}</a>
      — {{ spectators }} spectateur{{ spectators > 1 ? 's' : '' }}
    </template>
  </p>

  <form v-if="!hud" class="start" @submit.prevent="play">
    <label>
      Votre nom (affiché dans le classement)
      <input
        v-model="name"
        type="text"
        :maxlength="PLAYER_NAME_MAX"
        autocomplete="nickname"
        required
        :aria-invalid="nameError !== null"
        aria-describedby="name-help"
      />
    </label>
    <p id="name-help" :class="nameError ? 'error' : 'muted'">
      {{ nameError ?? 'Aucun compte : seul ce nom est enregistré avec votre score.' }}
    </p>
    <button type="submit">Jouer</button>
  </form>

  <template v-else>
    <div class="hud" aria-live="polite">
      <span>Niveau {{ hud.level }}</span>
      <span class="hearts" :aria-label="`${hud.hp} cœurs sur ${hud.maxHp}`">
        <span v-for="(full, i) in hearts" :key="i" :class="{ empty: !full }">♥</span>
      </span>
      <span class="timer" aria-label="Chrono">⏱ {{ formatDuration(hud.elapsed) }}</span>
      <span title="Cartes trouvées pendant cette partie : elles seules comptent pour le classement">
        🃏 Partie : {{ hud.cards }}/{{ hud.totalCards }}
      </span>
      <span title="Gagnés contre les monstres, à parier sur un coffre">🪙 {{ hud.tokens }}</span>
      <span>Coffres : {{ hud.chestsLeft }}</span>
      <span>Monstres : {{ hud.monstersLeft }}</span>
      <span
        v-for="effect in hud.effects"
        :key="effect.id"
        :class="['effect', effect.kind]"
        :title="effect.description"
      >
        {{ effect.icon }} {{ effect.label }} {{ effect.secondsLeft }}s
      </span>
      <span class="hud-actions">
        <button type="button" class="small" @click="leave('restart', $event)">↻ Recommencer</button>
        <button type="button" class="small secondary" @click="leave('quit', $event)">
          Quitter
        </button>
      </span>
    </div>

    <div class="stage">
      <canvas ref="canvas" width="720" height="480"></canvas>
      <div v-if="hud.combat" class="overlay">
        <CombatDialog :combat="hud.combat" @answer="answer" @close="closeFight" />
      </div>
      <div v-else-if="hud.chest" class="overlay">
        <ChestDialog :chest="hud.chest" :tokens="hud.tokens" @gamble="gamble" @close="closeChest" />
      </div>
      <div v-else-if="hud.status === 'gameover'" class="overlay">
        <div class="gameover" role="dialog" aria-modal="true" aria-labelledby="gameover-title">
          <h2 id="gameover-title">
            {{ hud.completed ? 'Collection complète !' : 'Plus de cœurs…' }}
          </h2>
          <p class="final-score">
            {{
              hud.completed
                ? `⏱ ${formatDuration(hud.elapsed)}`
                : `${hud.cards}/${hud.totalCards} cartes dans la partie`
            }}
          </p>
          <p v-if="!hud.completed" class="muted">
            En {{ formatDuration(hud.elapsed) }}. Seules les collections complètes se départagent au
            chrono.
          </p>
          <p>Niveau {{ hud.level }}, {{ hud.defeated }} monstre(s) vaincu(s).</p>
          <p v-if="scoreStatus.state === 'sending'" class="muted">Envoi du score…</p>
          <p v-else-if="scoreStatus.state === 'sent'">
            {{ scoreStatus.result.rank === 1 ? 'Nouveau record ! ' : '' }}Vous êtes
            <strong>{{ scoreStatus.result.rank }}<sup>e</sup></strong> du classement.
          </p>
          <p v-else-if="scoreStatus.state === 'error'" class="error">
            Le score n’a pas pu être enregistré.
          </p>
          <div class="actions">
            <button type="button" autofocus @click="start(name)">Rejouer</button>
            <button type="button" class="secondary" @click="quit">Changer de nom</button>
          </div>
        </div>
      </div>
    </div>

    <ul class="log">
      <li v-for="msg in messages" :key="msg.id" :class="msg.tone">{{ msg.text }}</li>
    </ul>
  </template>

  <LeaderboardTable :highlight-id="submittedId" />

  <CardCollection />
</template>

<style scoped>
.intro,
.muted {
  color: #4a4e63;
}
.error {
  color: #a02a30;
}
.watch {
  margin: 0 0 0.75rem;
  font-size: 0.9rem;
  color: #4a4e63;
}
.start {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  max-width: 26rem;
  padding: 1.25rem;
  border-radius: 0.75rem;
  background: #fbf7ee;
}
.start label {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  font-weight: 600;
}
.start input[type='text'] {
  padding: 0.45rem 0.6rem;
  border: 2px solid #2c2f45;
  border-radius: 0.4rem;
  font: inherit;
}
.start p {
  margin: 0;
  font-size: 0.85rem;
}
button {
  padding: 0.5rem 1.5rem;
  border: none;
  border-radius: 0.5rem;
  background: #1f8a8a;
  color: #fff;
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}
.start button {
  align-self: flex-start;
}
button.small {
  padding: 0.25rem 0.75rem;
  font-size: 0.85rem;
}
.hud-actions {
  display: flex;
  gap: 0.5rem;
  margin-left: auto;
}
button.secondary {
  background: #e3dccb;
  color: #1d1f2b;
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
.final-score {
  margin: 0.25rem 0;
  font-size: 1.6rem;
  font-weight: 700;
}
.actions {
  display: flex;
  gap: 0.75rem;
  justify-content: center;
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
</style>
