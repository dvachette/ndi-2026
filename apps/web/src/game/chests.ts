// What a chest gives. To change the rewards, edit `drawNewCard` or pass another
// ChestOpener to createGame({ chestOpener }): the engine only marks the chest as opened.
import { CARDS } from './cards'
import type { Chest, GameState, MessageTone } from './engine'
import { pick } from './rng'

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
