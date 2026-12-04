export type EffectId =
  'blind' | 'inverted' | 'slow' | 'speed' | 'reveal' | 'freeze' | 'teleport' | 'heal'

export type EffectKind = 'bonus' | 'malus' | 'neutral'

export interface EffectDef {
  id: EffectId
  label: string
  description: string
  icon: string
  kind: EffectKind
  /** 0 for an instant effect. */
  durationMs: number
}

export const EFFECTS: Record<EffectId, EffectDef> = {
  blind: {
    id: 'blind',
    label: 'Aveuglement',
    description: 'Votre champ de vision se réduit.',
    icon: '🌑',
    kind: 'malus',
    durationMs: 10_000,
  },
  inverted: {
    id: 'inverted',
    label: 'Commandes inversées',
    description: 'Haut devient bas, gauche devient droite.',
    icon: '🔄',
    kind: 'malus',
    durationMs: 10_000,
  },
  slow: {
    id: 'slow',
    label: 'Ralentissement',
    description: 'Vous avancez deux fois moins vite.',
    icon: '🐢',
    kind: 'malus',
    durationMs: 10_000,
  },
  speed: {
    id: 'speed',
    label: 'Vitesse',
    description: 'Vous avancez beaucoup plus vite.',
    icon: '⚡',
    kind: 'bonus',
    durationMs: 10_000,
  },
  reveal: {
    id: 'reveal',
    label: 'Lumière',
    description: 'Tout le labyrinthe est révélé.',
    icon: '🔦',
    kind: 'bonus',
    durationMs: 6_000,
  },
  freeze: {
    id: 'freeze',
    label: 'Gel',
    description: 'Les monstres sont figés sur place.',
    icon: '❄️',
    kind: 'bonus',
    durationMs: 8_000,
  },
  teleport: {
    id: 'teleport',
    label: 'Téléportation',
    description: 'Vous êtes envoyé ailleurs dans le labyrinthe.',
    icon: '🌀',
    kind: 'neutral',
    durationMs: 0,
  },
  heal: {
    id: 'heal',
    label: 'Soin',
    description: 'Vous regagnez un cœur.',
    icon: '❤️',
    kind: 'bonus',
    durationMs: 0,
  },
}

export const EFFECT_IDS = Object.keys(EFFECTS) as EffectId[]
