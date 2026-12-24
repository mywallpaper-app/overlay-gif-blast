import type { Gradient } from '@mywallpaper/sdk'

export const ALL_STICKER_KINDS = [
  'gg',
  'fire',
  'love',
  'star',
  'popcorn',
  'hype',
  'confetti',
  'rip',
  'custom',
] as const

export type StickerKind = (typeof ALL_STICKER_KINDS)[number]

export const BUILTIN_STICKER_KINDS = [
  'gg',
  'fire',
  'love',
  'star',
  'popcorn',
  'hype',
  'confetti',
  'rip',
] as const

export type BuiltinStickerKind = (typeof BUILTIN_STICKER_KINDS)[number]

export const ALL_PHYSICS_MODES = ['fountain', 'rain', 'cannon', 'orbit'] as const
export type PhysicsMode = (typeof ALL_PHYSICS_MODES)[number]

export interface BlastOptions {
  physics: PhysicsMode
  burstCount: number
  stickerScale: number
  gravity: number
  durationSec: number
  accentGradient: Gradient
  autoHideBar: boolean
  muted: boolean
  opacity: number
}

export interface SenderInfo {
  handle: string
  color: string
}

export interface BlastRequest {
  kind: StickerKind
  /** Normalized viewport origin X (0..1) */
  x: number
  /** Normalized viewport origin Y (0..1) */
  y: number
  /** Burst energy scale (0.25..2.0) */
  power?: number
  /** Launch physics mode override */
  physics?: PhysicsMode
  /** Remote peer sender badge, omitted for local blasts unless requested */
  sender?: SenderInfo
  /** Whether this blast came from a remote mw.room peer */
  remote?: boolean
}
