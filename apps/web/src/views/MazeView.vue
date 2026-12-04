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
  <template v-if="!hud">
    <section class="entrance" aria-labelledby="entrance-title">
      <div class="rules">
        <h1 id="entrance-title">Retrouvez les réussites de l’Humanité</h1>
        <p class="lede">
          31 inventions, de 2006 à 2046, sont cachées dans le labyrinthe. Réunissez-les toutes le
          plus vite possible : le chrono départage les collections complètes.
        </p>
        <dl>
          <dt>Coffres</dt>
          <dd>Chacun contient une carte que vous n’avez pas encore.</dd>
          <dt>Monstres</dt>
          <dd>
            Ils vous demandent la date d’une invention réelle que vous connaissez. Bonne réponse :
            un jeton. Mauvaise : un cœur en moins.
          </dd>
          <dt>Jetons</dt>
          <dd>À parier sur un coffre ouvert : 0, 1 ou 2 cartes en plus.</dd>
          <dt>Portails</dt>
          <dd>Leur effet reste caché jusqu’à ce que vous les franchissiez.</dd>
          <dt>Sortie</dt>
          <dd>Un labyrinthe plus grand, avec de nouveaux coffres.</dd>
        </dl>
        <p class="keys">Déplacement : flèches ou ZQSD.</p>
      </div>

      <form class="ticket" @submit.prevent="play">
        <h2>Billet d’entrée</h2>
        <label for="player-name">Votre nom, affiché dans le classement</label>
        <input
          id="player-name"
          v-model="name"
          type="text"
          :maxlength="PLAYER_NAME_MAX"
          autocomplete="nickname"
          required
          :aria-invalid="nameError !== null"
          aria-describedby="name-help"
        />
        <p id="name-help" :class="nameError ? 'error' : 'muted'">
          {{ nameError ?? 'Aucun compte : seul ce nom est enregistré avec votre score.' }}
        </p>
        <button type="submit">Entrer dans le labyrinthe</button>
      </form>
    </section>
  </template>

  <template v-else>
    <div class="plaque" aria-live="polite">
      <span>Niveau {{ hud.level }}</span>
      <span class="hearts" :aria-label="`${hud.hp} cœurs sur ${hud.maxHp}`">
        <span v-for="(full, i) in hearts" :key="i" :class="{ empty: !full }">♥</span>
      </span>
      <span class="timer" aria-label="Chrono">{{ formatDuration(hud.elapsed) }}</span>
      <span title="Cartes trouvées pendant cette partie : elles seules comptent pour le classement">
        Cartes {{ hud.cards }}/{{ hud.totalCards }}
      </span>
      <span title="Gagnés contre les monstres, à parier sur un coffre">
        {{ hud.tokens }} jeton{{ hud.tokens > 1 ? 's' : '' }}
      </span>
      <span class="muted">{{ hud.chestsLeft }} coffres, {{ hud.monstersLeft }} monstres</span>
      <span class="actions">
        <button type="button" class="small" @click="leave('restart', $event)">Recommencer</button>
        <button type="button" class="small secondary" @click="leave('quit', $event)">
          Quitter
        </button>
      </span>
    </div>
    <div v-if="hud.effects.length" class="effects" aria-live="polite">
      <span
        v-for="effect in hud.effects"
        :key="effect.id"
        :class="['effect', effect.kind]"
        :title="effect.description"
      >
        {{ effect.icon }} {{ effect.label }} {{ effect.secondsLeft }} s
      </span>
    </div>

    <div class="showcase">
      <canvas ref="canvas" width="960" height="560"></canvas>
      <div v-if="hud.combat" class="overlay">
        <CombatDialog :combat="hud.combat" @answer="answer" @close="closeFight" />
      </div>
      <div v-else-if="hud.chest" class="overlay">
        <ChestDialog :chest="hud.chest" :tokens="hud.tokens" @gamble="gamble" @close="closeChest" />
      </div>
      <div v-else-if="hud.status === 'gameover'" class="overlay">
        <div class="gameover" role="dialog" aria-modal="true" aria-labelledby="gameover-title">
          <h2 id="gameover-title">
            {{ hud.completed ? 'Collection complète' : 'Plus de cœurs' }}
          </h2>
          <p class="final-score">
            {{
              hud.completed
                ? formatDuration(hud.elapsed)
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
            {{ scoreStatus.result.rank === 1 ? 'Nouveau record. ' : '' }}Vous êtes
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

  <p class="watch">
    <template v-if="broadcastError">
      <span class="error">Mode spectateur indisponible : {{ broadcastError }}</span>
    </template>
    <template v-else>
      Faites suivre votre partie en direct :
      <a :href="watchUrl" target="_blank" rel="noopener">{{ watchUrl }}</a>
      ({{ spectators }} spectateur{{ spectators > 1 ? 's' : '' }})
    </template>
  </p>

  <LeaderboardTable :highlight-id="submittedId" />

  <CardCollection />
</template>

<style scoped>
.muted {
  color: var(--on-wall-muted);
}
.error {
  color: var(--bad-on-wall);
}

/* Entrance: the rules on the wall, the ticket on paper */
.entrance {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(16rem, 20rem);
  gap: 2rem 3rem;
  align-items: start;
  margin-top: 1.5rem;
}
.rules h1 {
  margin-top: 0;
}
.lede {
  max-width: 36rem;
  font-family: var(--serif);
  font-size: 1.2rem;
  line-height: 1.55;
}
dl {
  display: grid;
  grid-template-columns: max-content 1fr;
  gap: 0.5rem 1.25rem;
  max-width: 38rem;
  margin: 1.5rem 0;
}
dt {
  color: var(--brass-light);
  font-family: var(--serif);
  font-weight: 600;
}
dd {
  margin: 0;
  color: var(--on-wall);
}
.keys {
  color: var(--on-wall-muted);
}
.ticket {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding: 1.5rem;
  border: 1px solid var(--brass-deep);
  border-radius: 2px;
  background: var(--paper);
  color: var(--ink);
  box-shadow: 0 1rem 2rem rgb(0 0 0 / 0.4);
}
.ticket h2 {
  margin: 0 0 0.5rem;
  padding-bottom: 0.5rem;
  border-bottom: 1px dashed var(--paper-line);
}
.ticket label {
  font-weight: 600;
}
.ticket input {
  padding: 0.5rem 0.6rem;
  border: 1px solid var(--ink);
  border-radius: 2px;
  background: #fff;
  color: var(--ink);
}
.ticket p {
  margin: 0;
  font-size: 0.85rem;
}
.ticket .muted {
  color: var(--ink-muted);
}
.ticket .error {
  color: var(--bad);
}
.ticket button {
  margin-top: 0.5rem;
}

button {
  padding: 0.55rem 1.25rem;
  border: 1px solid var(--brass);
  border-radius: 2px;
  background: var(--brass);
  color: var(--wall-deep);
  font-weight: 700;
  cursor: pointer;
}
button:hover {
  border-color: var(--brass-light);
  background: var(--brass-light);
}
button.secondary {
  background: transparent;
  color: var(--brass-light);
}
button.secondary:hover {
  background: rgb(201 162 74 / 0.15);
}
button.small {
  padding: 0.25rem 0.75rem;
  font-size: 0.85rem;
}

/* In-game plaque */
.plaque {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem 1.5rem;
  align-items: center;
  margin-top: 1.5rem;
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
.plaque .actions {
  display: flex;
  gap: 0.5rem;
  margin-left: auto;
}
.effects {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 0.5rem;
}
.effect {
  padding: 0.1rem 0.6rem;
  border-radius: 2px;
  font-size: 0.85rem;
  font-weight: 600;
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

/* The game, in a brass-framed showcase */
.showcase {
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
  width: min(26rem, 100%);
  padding: 1.5rem 2rem;
  border: 1px solid var(--brass-deep);
  border-radius: 2px;
  background: var(--paper);
  color: var(--ink);
  text-align: center;
}
.gameover h2 {
  margin: 0;
}
.gameover .muted {
  color: var(--ink-muted);
}
.gameover .error {
  color: var(--bad);
}
.final-score {
  margin: 0.25rem 0;
  color: var(--brass-deep);
  font-family: var(--serif);
  font-size: 2rem;
  font-weight: 600;
  font-variant-numeric: lining-nums;
}
.gameover .actions {
  display: flex;
  gap: 0.75rem;
  justify-content: center;
}
.gameover button.secondary {
  border-color: var(--ink);
  color: var(--ink);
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
.watch {
  margin: 1rem 0 0;
  color: var(--on-wall-muted);
  font-size: 0.9rem;
  overflow-wrap: anywhere;
}

@media (max-width: 48rem) {
  .entrance {
    grid-template-columns: 1fr;
  }
  dl {
    grid-template-columns: 1fr;
  }
  dd {
    margin-bottom: 0.4rem;
  }
}
</style>
