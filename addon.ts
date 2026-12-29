import { defineAddon, section, setting } from '@mywallpaper/sdk'

const empty = { type: 'object', properties: {}, additionalProperties: false }

const STICKER_KINDS = ['gg', 'fire', 'love', 'star', 'popcorn', 'hype', 'confetti', 'rip', 'custom']
const PHYSICS_MODES = ['fountain', 'rain', 'cannon', 'orbit'] as const

export default defineAddon({
  id: 'rayandu924/overlay-gif-blast',
  madeWithAi: true,
  systems: ['windows', 'linux'],
  places: ['overlay', 'layer', 'desktop', 'slot'],
  access: {
    switches: ['overlayOverGames'],
    why: { overlayOverGames: 'access.overlayOverGames' },
  },
  pointer: 'take',
  room: {
    schemaVersion: 1,
    maxPeers: 6,
    channels: {
      blast: {
        mode: 'pulse',
        rateHz: 5,
        fields: {
          kind: { type: 'enum', values: STICKER_KINDS },
          x: { type: 'f32', min: 0, max: 1 },
          y: { type: 'f32', min: 0, max: 1 },
          power: { type: 'f32', min: 0.25, max: 2.0 },
          physics: { type: 'enum', values: [...PHYSICS_MODES] },
        },
      },
    },
  },
  commands: {
    'blast.mute': {
      input: empty,
      output: empty,
      example: {},
      action: 'cmdMute',
      shortcut: 'muteShortcut',
    },
    'blast.fire': {
      input: {
        type: 'object',
        properties: {
          kind: { type: 'string', enum: STICKER_KINDS },
        },
        additionalProperties: false,
      },
      output: empty,
      example: { kind: 'gg' },
      action: 'cmdFire',
    },
    'blast.clear': {
      input: empty,
      output: empty,
      example: {},
      action: 'cmdClear',
    },
  },
  settings: {
    blast: section('blast'),
    physics: setting.list({
      label: 'physics',
      description: 'physics.about',
      options: PHYSICS_MODES,
      default: 'fountain',
    }),
    burstCount: setting.number({
      label: 'burstCount',
      description: 'burstCount.about',
      min: 4,
      max: 36,
      step: 2,
      integer: true,
      default: 14,
    }),
    stickerScale: setting.number({
      label: 'stickerScale',
      description: 'stickerScale.about',
      min: 0.5,
      max: 2.2,
      step: 0.05,
      default: 1.0,
    }),
    gravity: setting.number({
      label: 'gravity',
      description: 'gravity.about',
      min: 0,
      max: 2.0,
      step: 0.05,
      default: 0.85,
    }),
    durationSec: setting.number({
      label: 'durationSec',
      description: 'durationSec.about',
      min: 1.0,
      max: 6.0,
      step: 0.25,
      default: 2.75,
    }),

    sticker: section('sticker'),
    customSticker: setting.file({
      label: 'customSticker',
      description: 'customSticker.about',
      accept: ['image'],
    }),
    accentGradient: setting.gradient({
      label: 'accentGradient',
      description: 'accentGradient.about',
      default: {
        kind: 'linear',
        angle: 120,
        stops: [
          { at: 0, color: '#ff3b7f' },
          { at: 0.45, color: '#ff9e2c' },
          { at: 0.78, color: '#ffe14d' },
          { at: 1, color: '#38e8ff' },
        ],
      },
    }),
    opacity: setting.number({
      label: 'opacity',
      description: 'opacity.about',
      min: 0.2,
      max: 1.0,
      step: 0.05,
      default: 1.0,
    }),

    dock: section('dock'),
    autoHideBar: setting.boolean({
      label: 'autoHideBar',
      description: 'autoHideBar.about',
      default: true,
    }),
    muted: setting.boolean({
      label: 'muted',
      description: 'muted.about',
      default: false,
    }),
    muteShortcut: setting.shortcut({
      label: 'muteShortcut',
      description: 'muteShortcut.about',
      default: { key: 'KeyM', mods: ['ctrl', 'alt'] },
    }),
  },
})
