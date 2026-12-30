import { createRemoteBlastLimiter } from './antispam.ts'
import { connect, type Rect, type RoomPeerInfo, type SettingsOf } from '@mywallpaper/sdk'
import definition from '../addon.ts'
import { BlastDock } from './dock.ts'
import { BlastEngine } from './engine.ts'
import { normalizeGradient } from './gradient.ts'
import { UI_TEXTS } from './i18n.ts'
import {
  ALL_PHYSICS_MODES,
  ALL_STICKER_KINDS,
  type BlastOptions,
  type PhysicsMode,
  type StickerKind,
} from './types.ts'

type Settings = SettingsOf<typeof definition>

const num = (value: unknown, fallback: number, lo: number, hi: number): number => {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback
  return value < lo ? lo : value > hi ? hi : value
}

const bool = (value: unknown, fallback: boolean): boolean =>
  typeof value === 'boolean' ? value : fallback

const oneOf = <T extends string>(value: unknown, allowed: readonly T[], fallback: T): T =>
  typeof value === 'string' && (allowed as readonly string[]).includes(value) ? (value as T) : fallback

function optionsOf(settings: Partial<Settings> | undefined): BlastOptions {
  const s = settings ?? {}
  return {
    physics: oneOf(s.physics, ALL_PHYSICS_MODES, 'fountain'),
    burstCount: Math.round(num(s.burstCount, 14, 4, 36)),
    stickerScale: num(s.stickerScale, 1.0, 0.5, 2.2),
    gravity: num(s.gravity, 0.85, 0, 2.0),
    durationSec: num(s.durationSec, 2.8, 1.0, 6.0),
    accentGradient: normalizeGradient(s.accentGradient),
    autoHideBar: bool(s.autoHideBar, true),
    muted: bool(s.muted, false),
    opacity: num(s.opacity, 1.0, 0.2, 1.0),
  }
}

const mw = await connect(definition)

const canvas = document.createElement('canvas')
canvas.className = 'ogb-stage'
const gifLayer = document.createElement('div')
gifLayer.className = 'ogb-gif-layer'
document.body.append(canvas, gifLayer)

let currentOptions = optionsOf(mw.settings)
let strings = mw.texts(UI_TEXTS)
let disposed = false
let suspended = !mw.running()
let lastCatchSig = ''
let lastCatchSyncMs = 0
let lastMuteToggleMs = 0

const peerMap = new Map<string, RoomPeerInfo>()
for (const peer of mw.room.peers) {
  peerMap.set(peer.id, peer)
}

let engine: BlastEngine
let dock: BlastDock

function launchOriginFor(mode: PhysicsMode): { x: number; y: number } {
  if (mode === 'rain') {
    return { x: 0.5, y: 0.14 }
  }
  if (mode === 'orbit') {
    return { x: 0.44 + Math.random() * 0.12, y: 0.46 + Math.random() * 0.08 }
  }
  if (mode === 'cannon') {
    return { x: 0.5, y: 0.84 }
  }
  // Fountain: lively centered-bottom launch arc
  return { x: 0.4 + Math.random() * 0.2, y: 0.88 }
}

function triggerLocalBlast(kind: StickerKind): void {
  if (currentOptions.muted) {
    dock.flashShieldToast(true)
    return
  }
  const mode = currentOptions.physics
  const { x, y } = launchOriginFor(mode)
  const power = 1.0

  engine.fireBlast({ kind, x, y, power, physics: mode, remote: false })
  mw.redraw()

  // Live Presence E2EE pulse — strictly lightweight metadata, 0 arbitrary files over network
  if (mw.room.active && !mw.room.paused) {
    mw.room.pulse('blast', { kind, x, y, power, physics: mode })
  }
}

function toggleMuteShield(): void {
  const now = performance.now()
  if (now - lastMuteToggleMs < 90) return
  lastMuteToggleMs = now

  const nextMuted = !currentOptions.muted
  currentOptions = { ...currentOptions, muted: nextMuted }
  engine.applyOptions(currentOptions)
  dock.applyAppearance(
    currentOptions.accentGradient,
    currentOptions.opacity,
    currentOptions.autoHideBar,
    currentOptions.physics,
    currentOptions.muted,
  )
  dock.flashShieldToast(nextMuted)
  syncCatchRegions(now, true)
  mw.redraw()

  void mw
    .call('settings.mutate', {
      action: 'set',
      layer: mw.start.layer,
      values: { muted: nextMuted },
    })
    .catch(() => {
      // Safe fallback in preview / read-only host contexts
    })
}

function cyclePhysicsMode(next: PhysicsMode): void {
  currentOptions = { ...currentOptions, physics: next }
  engine.applyOptions(currentOptions)
  dock.applyAppearance(
    currentOptions.accentGradient,
    currentOptions.opacity,
    currentOptions.autoHideBar,
    currentOptions.physics,
    currentOptions.muted,
  )
  syncCatchRegions(performance.now(), true)
  mw.redraw()

  void mw
    .call('settings.mutate', {
      action: 'set',
      layer: mw.start.layer,
      values: { physics: next },
    })
    .catch(() => {
      // Safe fallback in preview / read-only host contexts
    })
}

try {
  engine = new BlastEngine(canvas, gifLayer, currentOptions)
  dock = new BlastDock(
    strings,
    currentOptions.accentGradient,
    currentOptions.opacity,
    currentOptions.autoHideBar,
    currentOptions.physics,
    currentOptions.muted,
    {
      onFireSticker: triggerLocalBlast,
      onToggleMute: toggleMuteShield,
      onCyclePhysics: cyclePhysicsMode,
      onLayoutDirty: () => syncCatchRegions(performance.now(), true),
    },
  )
} catch (error) {
  mw.fault(error instanceof Error ? error.message : String(error))
  throw error
}

function syncCustomMedia(): void {
  const url = mw.mediaUrl('customSticker')
  engine.setCustomStickerUrl(url, () => {
    if (disposed) return
    dock.setCustomStickerPreview(engine.getCustomStickerUrl())
    mw.redraw()
  })
}

function syncCatchRegions(nowMs: number, force = false): void {
  if (disposed) return
  if (!force && nowMs - lastCatchSyncMs < 80) return
  lastCatchSyncMs = nowMs

  const rects: Rect[] = dock.getCatchRects()
  const sig = rects.map((r) => `${Math.round(r.x)},${Math.round(r.y)},${Math.round(r.w)},${Math.round(r.h)}`).join(';')
  if (sig === lastCatchSig) return
  lastCatchSig = sig
  try {
    mw.catchRegions(rects)
  } catch {
    // Host may ignore outside overlay/foreground contexts
  }
}

function resize(): void {
  engine.resize(Math.max(1, window.innerWidth), Math.max(1, window.innerHeight))
  syncCatchRegions(performance.now(), true)
  mw.redraw()
}

function applySettings(settings: Settings): void {
  currentOptions = optionsOf(settings)
  engine.applyOptions(currentOptions)
  dock.applyAppearance(
    currentOptions.accentGradient,
    currentOptions.opacity,
    currentOptions.autoHideBar,
    currentOptions.physics,
    currentOptions.muted,
  )
  syncCustomMedia()
  syncCatchRegions(performance.now(), true)
  mw.redraw()
}

// ===== Commands & Global Hotkey =====
const stopCmdMute = mw.onCommand('blast.mute', () => {
  toggleMuteShield()
  return {}
})

const stopHotkeyMute = mw.onHotkey('muteShortcut', () => {
  toggleMuteShield()
})

const stopCmdFire = mw.onCommand('blast.fire', (input) => {
  const rawKind = input && typeof input === 'object' ? (input as Record<string, unknown>).kind : undefined
  const kind = oneOf(rawKind, ALL_STICKER_KINDS, 'gg')
  triggerLocalBlast(kind)
  return {}
})

const stopCmdClear = mw.onCommand('blast.clear', () => {
  engine.clearAll()
  mw.redraw()
  return {}
})

// ===== Live Presence (mw.room) E2EE Blast Sync =====
dock.setRoomStatus(mw.room.active && !mw.room.paused, mw.room.peers.length)

const remoteBlastLimiter = createRemoteBlastLimiter()

const stopRoomPeers = mw.room.onPeers((peers, status) => {
  peerMap.clear()
  const activeIds = new Set<string>()
  for (const peer of peers) {
    peerMap.set(peer.id, peer)
    activeIds.add(peer.id)
  }
  remoteBlastLimiter.prune(activeIds)
  dock.setRoomStatus(status.active && !status.paused, peers.length)
})

function sanitizePeerHandle(raw: string | undefined): string {
  if (!raw) return 'friend'
  const clean = raw.replace(/[\u0000-\u001F\u007F\u202A-\u202E\u2066-\u2069]/g, '').trim()
  const truncated = [...clean].slice(0, 20).join('')
  return truncated.length > 0 ? truncated : 'friend'
}

const stopRoomPulse = mw.room.onPulse('blast', (pkt) => {
  if (suspended || currentOptions.muted || !mw.room.active || mw.room.paused) return
  if (!remoteBlastLimiter.allow(pkt.peer, performance.now())) return
  const kind = oneOf(pkt.values.kind, ALL_STICKER_KINDS, 'gg')
  const physics = oneOf(pkt.values.physics, ALL_PHYSICS_MODES, currentOptions.physics)
  const x = typeof pkt.values.x === 'number' && Number.isFinite(pkt.values.x) ? pkt.values.x : 0.5
  const y = typeof pkt.values.y === 'number' && Number.isFinite(pkt.values.y) ? pkt.values.y : 0.82
  const rawPower = typeof pkt.values.power === 'number' && Number.isFinite(pkt.values.power) ? pkt.values.power : 1.0
  const power = Math.max(0.25, Math.min(1.2, rawPower))
  const peer = peerMap.get(pkt.peer)
  const handle = sanitizePeerHandle(peer?.handle)
  const color = peer?.color && /^#[0-9a-f]{6}$/i.test(peer.color) ? peer.color : '#38e8ff'

  engine.fireBlast({
    kind,
    x,
    y,
    power,
    physics,
    sender: { handle, color },
    remote: true,
  })
  wakeOverlayFrame()
  mw.redraw()
})

const stopRoomLeft = mw.room.onPeerLeft((peerId) => {
  peerMap.delete(peerId)
  dock.setRoomStatus(mw.room.active && !mw.room.paused, peerMap.size)
})

// ===== Lifecycle & Demand-Driven Frame Loop (0% idle CPU/GPU over games) =====
let stopFrame: (() => void) | null = null
let activeUntilMs = performance.now() + 1200

function stopOverlayFrame(): void {
  if (stopFrame !== null) {
    stopFrame()
    stopFrame = null
  }
}

function wakeOverlayFrame(minDurationMs = 1500): void {
  if (disposed || suspended) return
  activeUntilMs = Math.max(activeUntilMs, performance.now() + minDurationMs)
  if (stopFrame === null) {
    stopFrame = mw.onFrame((time) => {
      engine.stepAndDraw(time)
      const dockMoved = dock.updateAutoHide(time)
      if (dockMoved) {
        syncCatchRegions(time, false)
      }
      mw.ready()
      if (engine.isIdle() && !dockMoved && performance.now() >= activeUntilMs) {
        stopOverlayFrame()
      }
    }, { maxFps: 60 })
  }
}

const resized = new ResizeObserver(() => {
  resize()
  wakeOverlayFrame(600)
})
resized.observe(canvas)
const stopSpan = mw.onSpan(() => {
  resize()
  wakeOverlayFrame(600)
})
const stopSettings = mw.onSettings((next) => {
  applySettings(next)
  wakeOverlayFrame(600)
})
const stopSurroundings = mw.onSurroundings(() => {
  strings = mw.texts(UI_TEXTS)
  dock.setStrings(strings)
})
const stopSuspend = mw.onSuspend(() => {
  suspended = true
  stopOverlayFrame()
  engine.setPaused(true)
})
const stopResume = mw.onResume(() => {
  suspended = !mw.running()
  engine.setPaused(suspended)
  engine.resetClock()
  if (!suspended) wakeOverlayFrame(800)
  mw.redraw()
})

resize()
syncCustomMedia()
engine.setPaused(suspended)
window.addEventListener('pointerdown', () => wakeOverlayFrame(2000), { passive: true })
wakeOverlayFrame(1200)

mw.onDispose(() => {
  disposed = true
  stopOverlayFrame()
  stopSpan()
  stopSettings()
  stopSurroundings()
  stopSuspend()
  stopResume()
  stopCmdMute()
  stopHotkeyMute()
  stopCmdFire()
  stopCmdClear()
  stopRoomPeers()
  stopRoomPulse()
  stopRoomLeft()
  resized.disconnect()
  dock.dispose()
  engine.dispose()
})
