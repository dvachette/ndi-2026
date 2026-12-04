// What a chest gives. To change the rewards, edit `drawNewCard` / `gambleExtraCards` or pass
// others to createGame({ chestOpener, chestGamble }): the engine only marks the chest as opened,
// shows it to the player and spends the token.
import { CARDS } from './cards'
import type { Chest, GameState, MessageTone } from './engine'
import { pick, shuffle, type Rng } from './rng'

/** What an opener is allowed to do to the game. */
export interface ChestActions {
  /** Adds a card to the collection (shown in the museum). */
  giveCard(cardId: string): void
  /** Gives back hearts, up to the maximum. */
  heal(amount?: number): void
  /** Shows a line in the game log. */
  message(text: string, tone: MessageTone): void
}

export type ChestOpener = (
  state: Readonly<GameState>,
  chest: Readonly<Chest>,
  actions: ChestActions,
) => void

/** Default: a random card not collected yet; a heart once the collection is complete. */
export const drawNewCard: ChestOpener = (state, _chest, actions) => {
  const card = pick(
    state.rng,
    CARDS.filter((c) => !state.owned.has(c.id)),
  )
  if (!card) {
    actions.heal()
    actions.message('Collection complète ! Le coffre contenait un cœur.', 'good')
    return
  }
  actions.giveCard(card.id)
  actions.message(`Nouvelle carte : ${card.title} (${card.year})`, 'good')
}

/** Gambling a token on an open chest: decides what it adds. */
export type ChestGamble = ChestOpener

/** Odds of a gamble, by number of extra cards: index 0 = no card, 1 = one card, 2 = two cards. */
export const GAMBLE_WEIGHTS: readonly number[] = [1, 1, 1]

function weightedIndex(rng: Rng, weights: readonly number[]): number {
  const total = weights.reduce((sum, w) => sum + w, 0)
  let roll = rng() * total
  for (const [i, weight] of weights.entries()) {
    roll -= weight
    if (roll < 0) return i
  }
  return weights.length - 1
}

/** Default gamble: 0 to 2 more cards not collected yet, following GAMBLE_WEIGHTS. */
export const gambleExtraCards: ChestGamble = (state, _chest, actions) => {
  const wanted = weightedIndex(state.rng, GAMBLE_WEIGHTS)
  const missing = shuffle(
    state.rng,
    CARDS.filter((c) => !state.owned.has(c.id)),
  ).slice(0, wanted)
  for (const card of missing) actions.giveCard(card.id)
  if (missing.length === 0) {
    actions.message('Pari perdu : le coffre était vide.', 'bad')
  } else {
    const titles = missing.map((c) => c.title).join(', ')
    actions.message(`Pari gagné : +${missing.length} carte(s) (${titles})`, 'good')
  }
}
