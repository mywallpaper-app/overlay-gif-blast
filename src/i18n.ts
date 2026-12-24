import type { PhysicsMode, StickerKind } from './types.ts'

export interface UiStrings {
  dockAria: string
  pillLabel: string
  muteLabel: string
  unmuteLabel: string
  muteTooltip: string
  shieldOnToast: string
  shieldOffToast: string
  customReadyTip: string
  customEmptyTip: string
  roomLiveTip: string
  physicsCycleTip: string
  physics: Record<PhysicsMode, string>
  stickers: Record<StickerKind, string>
}

export const UI_TEXTS: { en: UiStrings; fr: UiStrings } = {
  fr: {
    dockAria: 'Barre de réactions Overlay GIF Blast',
    pillLabel: 'Blast',
    muteLabel: 'Muet',
    unmuteLabel: 'Actif',
    muteTooltip: 'Bouclier Muet — gèle et bloque les salves en partie classée',
    shieldOnToast: 'Bouclier Muet activé',
    shieldOffToast: 'Salves réactivées',
    customReadyTip: 'Lancer votre GIF / image personnalisé',
    customEmptyTip: 'GIF perso (ajoutez un fichier dans les réglages — lance une étoile holo en attendant)',
    roomLiveTip: 'Live Presence E2EE actif',
    physicsCycleTip: 'Changer la physique de tir',
    physics: {
      fountain: 'Fontaine',
      rain: 'Pluie',
      cannon: 'Canon',
      orbit: 'Orbite',
    },
    stickers: {
      gg: 'GG!',
      fire: 'FIRE',
      love: 'LOVE',
      star: 'STAR',
      popcorn: 'POPCORN',
      hype: 'HYPE',
      confetti: 'PARTY',
      rip: 'RIP',
      custom: 'GIF',
    },
  },
  en: {
    dockAria: 'Overlay GIF Blast Reaction Dock',
    pillLabel: 'Blast',
    muteLabel: 'Mute',
    unmuteLabel: 'Live',
    muteTooltip: 'Panic Shield — freezes and silences incoming blasts during ranked matches',
    shieldOnToast: 'Mute Shield Active',
    shieldOffToast: 'Blasts Resumed',
    customReadyTip: 'Fire your custom local GIF / image',
    customEmptyTip: 'Custom GIF (pick a file in settings — fires a holo badge until set)',
    roomLiveTip: 'E2EE Live Presence active',
    physicsCycleTip: 'Cycle launch physics mode',
    physics: {
      fountain: 'Fountain',
      rain: 'Rain',
      cannon: 'Cannon',
      orbit: 'Orbit',
    },
    stickers: {
      gg: 'GG!',
      fire: 'FIRE',
      love: 'LOVE',
      star: 'STAR',
      popcorn: 'POPCORN',
      hype: 'HYPE',
      confetti: 'PARTY',
      rip: 'RIP',
      custom: 'GIF',
    },
  },
}
