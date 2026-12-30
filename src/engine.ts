import { GRADIENT_LUT_SIZE, rasterizeGradientLut, sampleLutCss, sampleLutHex } from './gradient.ts'
import { drawComicSticker, STICKER_PALETTES } from './stickers.ts'
import type { BlastOptions, BlastRequest, PhysicsMode, SenderInfo, StickerKind } from './types.ts'

const MAX_STICKERS = 110
const MAX_CONFETTI = 240
const MAX_SPARKS = 260
const MAX_SHOCKWAVES = 16
const MAX_BADGES = 12
const MAX_CUSTOM_DOM_POOL = 36

interface StickerParticle {
  kind: StickerKind
  physics: PhysicsMode
  x: number
  y: number
  vx: number
  vy: number
  angle: number
  vAngle: number
  readableTilt: boolean
  baseScale: number
  age: number
  delay: number
  life: number
  phase: number
  squashX: number
  squashY: number
  swayAmp: number
  swayFreq: number
  swayPhase: number
  orbitCx: number
  orbitCy: number
  orbitAngle: number
  orbitRadius: number
  orbitTargetRadius: number
  orbitAngularVel: number
  trailAccum: number
  trail: Array<{ x: number; y: number }>
  gradT: number
  usesDomGif: boolean
  domImg: HTMLImageElement | null
}

interface ConfettiRibbon {
  x: number
  y: number
  vx: number
  vy: number
  width: number
  height: number
  angle: number
  vAngle: number
  flip: number
  vFlip: number
  age: number
  life: number
  color: string
  swayPhase: number
}

interface SparkMote {
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  age: number
  life: number
  color: string
  star: boolean
  angle: number
}

interface Shockwave {
  x: number
  y: number
  age: number
  life: number
  maxRadius: number
  primaryColor: string
  secondaryColor: string
  rays: number
  raySeed: number
}

interface SenderBadge {
  x: number
  y: number
  startY: number
  handle: string
  color: string
  kind: StickerKind
  age: number
  life: number
}

function clamp(v: number, lo: number, hi: number): number {
  return v <= lo ? lo : v >= hi ? hi : v
}

function rand(lo: number, hi: number): number {
  return lo + Math.random() * (hi - lo)
}

function easeOutBack(t: number): number {
  const c1 = 1.70158
  const c3 = c1 + 1
  const u = clamp(t, 0, 1) - 1
  return 1 + c3 * u * u * u + c1 * u * u
}

export class BlastEngine {
  private readonly canvas: HTMLCanvasElement
  private readonly ctx: CanvasRenderingContext2D
  private readonly gifLayer: HTMLDivElement
  private readonly lut = new Uint8Array(GRADIENT_LUT_SIZE * 4)

  private options: BlastOptions
  private width = 1280
  private height = 720
  private dpr = 1
  private paused = false
  private lastTimeMs: number | null = null
  private dirtyCanvas = true

  private customUrl: string | null = null
  private customReady = false
  private customAspect = 1
  private customLoadGen = 0

  private readonly stickers: StickerParticle[] = []
  private readonly confetti: ConfettiRibbon[] = []
  private readonly sparks: SparkMote[] = []
  private readonly shockwaves: Shockwave[] = []
  private readonly badges: SenderBadge[] = []
  private readonly freeGifPool: HTMLImageElement[] = []

  constructor(canvas: HTMLCanvasElement, gifLayer: HTMLDivElement, options: BlastOptions) {
    this.canvas = canvas
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      throw new Error('Could not initialize 2D canvas context for Overlay GIF Blast')
    }
    this.ctx = ctx
    this.gifLayer = gifLayer
    this.options = options
    rasterizeGradientLut(options.accentGradient, this.lut)
  }

  resize(width: number, height: number): void {
    this.width = Math.max(1, width)
    this.height = Math.max(1, height)
    this.dpr = Math.min(2, window.devicePixelRatio || 1)
    this.canvas.width = Math.round(this.width * this.dpr)
    this.canvas.height = Math.round(this.height * this.dpr)
    this.canvas.style.width = `${this.width}px`
    this.canvas.style.height = `${this.height}px`
    this.dirtyCanvas = true
  }

  applyOptions(options: BlastOptions): void {
    const wasMuted = this.options.muted
    this.options = options
    rasterizeGradientLut(options.accentGradient, this.lut)
    // Individual GIF elements apply `options.opacity`; keep container at 1 to avoid opacity^2 dimming.
    this.gifLayer.style.opacity = '1'
    if (!wasMuted && options.muted) {
      this.clearAll()
    }
    this.dirtyCanvas = true
  }

  setPaused(paused: boolean): void {
    this.paused = paused
    this.gifLayer.style.display = paused ? 'none' : ''
    if (paused) this.lastTimeMs = null
  }

  resetClock(): void {
    this.lastTimeMs = null
  }

  hasCustomSticker(): boolean {
    return this.customReady && this.customUrl !== null
  }

  getCustomStickerUrl(): string | null {
    return this.customReady ? this.customUrl : null
  }

  setCustomStickerUrl(url: string | undefined, onStatusChange?: () => void): void {
    const next = url && url.length > 0 ? url : null
    if (next === this.customUrl && (next === null || this.customReady)) return

    this.customUrl = next
    this.customReady = false
    this.customAspect = 1
    const gen = ++this.customLoadGen

    if (!next) {
      this.releaseAllCustomImages()
      onStatusChange?.()
      return
    }

    const probe = new Image()
    probe.decoding = 'async'
    probe.addEventListener(
      'load',
      () => {
        if (gen !== this.customLoadGen) return
        this.customReady = true
        if (probe.naturalWidth > 0 && probe.naturalHeight > 0) {
          this.customAspect = clamp(probe.naturalWidth / probe.naturalHeight, 0.45, 2.2)
        }
        onStatusChange?.()
      },
      { once: true },
    )
    probe.addEventListener(
      'error',
      () => {
        if (gen !== this.customLoadGen) return
        this.customReady = false
        onStatusChange?.()
      },
      { once: true },
    )
    probe.src = next
  }

  private acquireGifImg(): HTMLImageElement | null {
    if (!this.customReady || !this.customUrl) return null
    let img = this.freeGifPool.pop()
    if (!img) {
      if (this.gifLayer.childElementCount >= MAX_CUSTOM_DOM_POOL) return null
      img = document.createElement('img')
      img.className = 'ogb-gif-sprite'
      img.alt = ''
      img.draggable = false
      this.gifLayer.appendChild(img)
    }
    if (img.src !== this.customUrl) {
      img.src = this.customUrl
    }
    img.style.display = 'block'
    img.style.opacity = '0'
    return img
  }

  private releaseGifImg(img: HTMLImageElement | null): void {
    if (!img) return
    img.style.display = 'none'
    img.style.opacity = '0'
    this.freeGifPool.push(img)
  }

  private releaseAllCustomImages(): void {
    for (const st of this.stickers) {
      if (st.domImg) {
        this.releaseGifImg(st.domImg)
        st.domImg = null
        st.usesDomGif = false
      }
    }
    for (const img of this.freeGifPool) {
      img.removeAttribute('src')
    }
  }

  clearAll(): void {
    for (const st of this.stickers) {
      if (st.domImg) this.releaseGifImg(st.domImg)
    }
    this.stickers.length = 0
    this.confetti.length = 0
    this.sparks.length = 0
    this.shockwaves.length = 0
    this.badges.length = 0
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height)
    this.dirtyCanvas = false
  }

  isIdle(): boolean {
    return (
      this.stickers.length === 0 &&
      this.confetti.length === 0 &&
      this.sparks.length === 0 &&
      this.shockwaves.length === 0 &&
      this.badges.length === 0
    )
  }

  /** Launches a complete multi-layered physics reaction blast! Returns false if muted/blocked. */
  fireBlast(req: BlastRequest): boolean {
    if (this.options.muted) {
      return false
    }

    const mode: PhysicsMode = req.physics ?? this.options.physics
    const power = clamp(req.power ?? 1.0, 0.25, req.remote ? 1.2 : 2.0)
    const maxCount = req.remote ? 24 : 36
    const count = clamp(Math.round(this.options.burstCount * (0.75 + 0.25 * power)), 4, maxCount)
    const lifeBase = clamp(this.options.durationSec, 1.0, req.remote ? 3.0 : 6.0)
    const scaleBase = clamp(this.options.stickerScale, 0.5, req.remote ? 1.5 : 2.2)

    const ox = clamp(req.x, 0.06, 0.94) * this.width
    const oy = clamp(req.y, 0.1, 0.92) * this.height
    const palette = STICKER_PALETTES[req.kind]

    // 1. Shockwave rings + radial comic speed rays
    if (mode === 'cannon' && Math.abs(req.x - 0.5) < 0.22) {
      // Twin dramatic edge cannons
      this.spawnShockwave(this.width * 0.07, this.height * 0.84, palette.primary, palette.secondary, 155 * power)
      this.spawnShockwave(this.width * 0.93, this.height * 0.84, palette.secondary, palette.primary, 155 * power)
    } else if (mode === 'rain') {
      this.spawnShockwave(ox, this.height * 0.14, palette.primary, palette.secondary, 165 * power)
    } else {
      this.spawnShockwave(ox, oy, palette.primary, palette.secondary, 175 * power)
    }

    // 2. Stickers (Hero leads + cascading volley)
    const useDomGif = req.kind === 'custom' && this.customReady && this.customUrl !== null
    for (let i = 0; i < count; i++) {
      this.spawnSticker(req.kind, mode, ox, oy, i, count, power, scaleBase, lifeBase, useDomGif)
    }

    // 3. Confetti ribbons (fluttering 3D strips tinted by accentGradient + sticker palette)
    const confettiCount = clamp(Math.round(count * 1.55), 12, 42)
    for (let i = 0; i < confettiCount; i++) {
      this.spawnConfetti(mode, ox, oy, palette.primary, palette.secondary, palette.spark, power, lifeBase)
    }

    // 4. Initial burst sparks
    const sparkCount = clamp(Math.round(count * 1.35), 10, 34)
    for (let i = 0; i < sparkCount; i++) {
      this.spawnSpark(
        mode === 'rain' ? rand(this.width * 0.08, this.width * 0.92) : ox,
        mode === 'rain' ? rand(18, 90) : oy,
        rand(140, 560) * power,
        rand(0, Math.PI * 2),
        sampleLutHex(this.lut, Math.random()),
        i % 3 === 0,
      )
    }

    // 5. Floating @sender badge for remote peers (or explicit sender info)
    if (req.sender && req.sender.handle.trim().length > 0) {
      this.spawnSenderBadge(req.sender, req.kind, ox, mode === 'rain' ? this.height * 0.22 : oy - 48, lifeBase)
    }

    this.dirtyCanvas = true
    return true
  }

  private spawnShockwave(x: number, y: number, primary: string, secondary: string, maxRadius: number): void {
    if (this.shockwaves.length >= MAX_SHOCKWAVES) this.shockwaves.shift()
    this.shockwaves.push({
      x,
      y,
      age: 0,
      life: 0.88,
      maxRadius: maxRadius * 1.18,
      primaryColor: primary,
      secondaryColor: secondary,
      rays: 12,
      raySeed: Math.random() * Math.PI * 2,
    })
  }

  private spawnSticker(
    kind: StickerKind,
    mode: PhysicsMode,
    ox: number,
    oy: number,
    index: number,
    total: number,
    power: number,
    scaleBase: number,
    lifeBase: number,
    useDomGif: boolean,
  ): void {
    if (this.stickers.length >= MAX_STICKERS) {
      const removed = this.stickers.shift()
      if (removed?.domImg) this.releaseGifImg(removed.domImg)
    }

    const isHero = index < Math.min(3, Math.ceil(total * 0.24))
    const scaleJitter = isHero ? rand(1.14, 1.32) : rand(0.66, 0.98)
    const baseScale = scaleBase * scaleJitter
    const delay = isHero ? index * 0.02 : rand(0.025, mode === 'rain' ? 0.58 : 0.2)
    const life = lifeBase * rand(0.86, 1.14)
    // Keep text/upright icons playfully tilted & readable while bolts/stars/confetti tumble freely
    const readableTilt =
      kind === 'gg' || kind === 'fire' || kind === 'popcorn' || kind === 'rip' || kind === 'love' || kind === 'custom'

    let x = ox
    let y = oy
    let vx = 0
    let vy = 0
    let angle = rand(-0.26, 0.26)
    let vAngle = readableTilt ? rand(-1.35, 1.35) : rand(-4.2, 4.2)
    let orbitCx = ox
    let orbitCy = oy
    let orbitAngle = (index / Math.max(1, total)) * Math.PI * 2 + rand(-0.18, 0.18)
    let orbitRadius = rand(18, 42)
    let orbitTargetRadius = rand(110, Math.min(this.width, this.height) * 0.42) * power
    let orbitAngularVel = (index % 2 === 0 ? 1 : -1) * rand(1.9, 3.4)

    if (mode === 'fountain') {
      const spreadFrac = total > 1 ? index / (total - 1) - 0.5 : 0
      const fanAngle = -Math.PI / 2 + spreadFrac * 1.42 + rand(-0.16, 0.16)
      const speed = rand(isHero ? 780 : 540, isHero ? 1080 : 980) * power
      x = ox + spreadFrac * 54 + rand(-18, 18)
      y = oy + rand(-14, 10)
      vx = Math.cos(fanAngle) * speed
      vy = Math.sin(fanAngle) * speed
      vAngle = readableTilt
        ? (vx >= 0 ? 1 : -1) * rand(0.45, 1.2)
        : (vx >= 0 ? 1 : -1) * rand(1.8, 4.6)
    } else if (mode === 'cannon') {
      const twin = Math.abs(ox / this.width - 0.5) < 0.22
      const fromLeft = twin ? index % 2 === 0 : ox < this.width * 0.5
      x = twin ? (fromLeft ? this.width * 0.05 : this.width * 0.95) : ox
      y = twin ? this.height * rand(0.68, 0.86) : oy
      const elev = rand(0.44, 0.92)
      const speed = rand(isHero ? 940 : 720, isHero ? 1300 : 1150) * power
      vx = (fromLeft ? 1 : -1) * Math.cos(elev) * speed
      vy = -Math.sin(elev) * speed
      vAngle = readableTilt
        ? (fromLeft ? 1 : -1) * rand(0.6, 1.4)
        : (fromLeft ? 1 : -1) * rand(2.6, 5.6)
    } else if (mode === 'rain') {
      x = rand(this.width * 0.07, this.width * 0.93)
      y = rand(-70, -18)
      vx = rand(-95, 95)
      vy = rand(160, 420) * power
      vAngle = readableTilt ? rand(-0.9, 0.9) : rand(-2.8, 2.8)
    } else {
      // Orbit vortex
      orbitCx = clamp(ox, this.width * 0.22, this.width * 0.78)
      orbitCy = clamp(oy, this.height * 0.24, this.height * 0.72)
      x = orbitCx + Math.cos(orbitAngle) * orbitRadius
      y = orbitCy + Math.sin(orbitAngle) * orbitRadius
      vx = Math.cos(orbitAngle) * 180
      vy = Math.sin(orbitAngle) * 180
      angle = rand(-0.32, 0.32)
      vAngle = readableTilt ? rand(-0.9, 0.9) : rand(-2.4, 2.4)
    }

    const domImg = useDomGif ? this.acquireGifImg() : null

    this.stickers.push({
      kind,
      physics: mode,
      x,
      y,
      vx,
      vy,
      angle,
      vAngle,
      readableTilt,
      baseScale,
      age: 0,
      delay,
      life,
      phase: Math.random() * 10,
      squashX: 1.24,
      squashY: 0.78,
      swayAmp: rand(35, 90),
      swayFreq: rand(2.4, 4.6),
      swayPhase: Math.random() * Math.PI * 2,
      orbitCx,
      orbitCy,
      orbitAngle,
      orbitRadius,
      orbitTargetRadius,
      orbitAngularVel,
      trailAccum: 0,
      trail: [{ x, y }],
      gradT: index / Math.max(1, total - 1),
      usesDomGif: domImg !== null,
      domImg,
    })
  }

  private spawnConfetti(
    mode: PhysicsMode,
    ox: number,
    oy: number,
    primary: string,
    secondary: string,
    spark: string,
    power: number,
    lifeBase: number,
  ): void {
    if (this.confetti.length >= MAX_CONFETTI) this.confetti.shift()
    const pick = Math.random()
    const color =
      pick < 0.45
        ? sampleLutHex(this.lut, Math.random())
        : pick < 0.7
          ? primary
          : pick < 0.88
            ? secondary
            : spark

    let x = ox + rand(-28, 28)
    let y = oy + rand(-18, 18)
    let vx = rand(-520, 520) * power
    let vy = rand(-920, -280) * power

    if (mode === 'rain') {
      x = rand(this.width * 0.04, this.width * 0.96)
      y = rand(-40, 20)
      vx = rand(-110, 110)
      vy = rand(120, 360) * power
    } else if (mode === 'cannon') {
      const fromLeft = Math.random() < 0.5
      x = fromLeft ? this.width * 0.06 : this.width * 0.94
      y = this.height * rand(0.7, 0.88)
      vx = (fromLeft ? 1 : -1) * rand(460, 1080) * power
      vy = rand(-820, -280) * power
    } else if (mode === 'orbit') {
      const a = rand(0, Math.PI * 2)
      const spd = rand(220, 620) * power
      vx = Math.cos(a) * spd
      vy = Math.sin(a) * spd
    }

    this.confetti.push({
      x,
      y,
      vx,
      vy,
      width: rand(12, 21),
      height: rand(6, 10),
      angle: rand(0, Math.PI * 2),
      vAngle: rand(-8, 8),
      flip: rand(0, Math.PI * 2),
      vFlip: rand(7, 15),
      age: 0,
      life: lifeBase * rand(0.75, 1.12),
      color,
      swayPhase: Math.random() * Math.PI * 2,
    })
  }

  private spawnSpark(
    x: number,
    y: number,
    speed: number,
    angle: number,
    color: string,
    star: boolean,
  ): void {
    if (this.sparks.length >= MAX_SPARKS) this.sparks.shift()
    this.sparks.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: star ? rand(4.5, 8.5) : rand(2.2, 4.8),
      age: 0,
      life: rand(0.32, 0.78),
      color,
      star,
      angle: rand(0, Math.PI),
    })
  }

  private spawnSenderBadge(sender: SenderInfo, kind: StickerKind, x: number, y: number, lifeBase: number): void {
    const cleanHandle = sender.handle.startsWith('@') ? sender.handle : `@${sender.handle}`
    // Deduplicate same sender handle so rapid blasts refresh cleanly instead of stacking duplicate pills
    for (let i = this.badges.length - 1; i >= 0; i--) {
      if (this.badges[i]!.handle === cleanHandle) {
        this.badges.splice(i, 1)
      }
    }
    if (this.badges.length >= MAX_BADGES) this.badges.shift()
    let clampedX = clamp(x, 110, this.width - 110)
    let clampedY = clamp(y, 76, this.height - 104)

    // Smart anti-overlap: prevent simultaneous friend badges from colliding
    for (let attempt = 0; attempt < 5; attempt++) {
      const collides = this.badges.some(
        (other) => Math.abs(other.x - clampedX) < 138 && Math.abs(other.y - clampedY) < 44,
      )
      if (!collides) break
      clampedY = clamp(clampedY - 46, 72, this.height - 104)
      if (attempt >= 2) {
        clampedX = clamp(clampedX + (attempt % 2 === 0 ? 96 : -96), 110, this.width - 110)
      }
    }

    this.badges.push({
      x: clampedX,
      y: clampedY,
      startY: clampedY,
      handle: cleanHandle,
      color: sender.color || '#38e8ff',
      kind,
      age: 0,
      life: Math.min(3.2, lifeBase * 0.94),
    })
  }

  /** Steps physics by `dt` seconds (exposed so deterministic QA captures can advance cleanly too). */
  step(dtRaw: number): void {
    const dt = clamp(dtRaw, 0, 0.05)
    if (dt <= 0) return

    const gAccel = this.options.gravity * 1080
    const w = this.width
    const h = this.height

    // Step Shockwaves
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i]!
      sw.age += dt
      if (sw.age >= sw.life) {
        this.shockwaves.splice(i, 1)
      }
    }

    // Step Stickers
    for (let i = this.stickers.length - 1; i >= 0; i--) {
      const st = this.stickers[i]!
      if (st.delay > 0) {
        st.delay = Math.max(0, st.delay - dt)
        continue
      }
      st.age += dt
      st.phase += dt
      if (st.age >= st.life) {
        if (st.domImg) this.releaseGifImg(st.domImg)
        this.stickers.splice(i, 1)
        continue
      }

      // Spring squash-and-stretch recovery back toward (1, 1)
      const spring = 1 - Math.exp(-dt * 14)
      st.squashX += (1 - st.squashX) * spring
      st.squashY += (1 - st.squashY) * spring

      const radius = 44 * st.baseScale
      const progress = st.age / st.life

      if (st.physics === 'orbit') {
        if (progress < 0.78) {
          st.orbitAngle += st.orbitAngularVel * dt
          const rLerp = 1 - Math.exp(-dt * 5.2)
          st.orbitRadius += (st.orbitTargetRadius - st.orbitRadius) * rLerp
          st.orbitCy += gAccel * 0.04 * dt
          const nx = st.orbitCx + Math.cos(st.orbitAngle) * st.orbitRadius
          const ny = st.orbitCy + Math.sin(st.orbitAngle) * st.orbitRadius
          st.vx = (nx - st.x) / Math.max(dt, 0.004)
          st.vy = (ny - st.y) / Math.max(dt, 0.004)
          st.x = nx
          st.y = ny
        } else {
          // Tangential pop-out release
          st.vy += gAccel * 0.55 * dt
          st.x += st.vx * dt
          st.y += st.vy * dt
        }
        st.angle += st.vAngle * dt
      } else {
        // Real gravity + subtle air drag
        const drag = Math.exp(-dt * (st.physics === 'rain' ? 0.55 : 0.34))
        st.vx *= drag
        st.vy *= drag
        st.vy += gAccel * dt

        if (st.physics === 'rain') {
          st.x += (st.vx + Math.sin(st.age * st.swayFreq + st.swayPhase) * st.swayAmp) * dt
        } else {
          st.x += st.vx * dt
        }
        st.y += st.vy * dt
        if (st.readableTilt) {
          // Playful comic tilt bounded cleanly to [-0.56, +0.56] rad (~±32°) so GG!/RIP/flames always read crisply
          st.angle += st.vAngle * dt
          const maxTilt = 0.56
          if (st.angle > maxTilt) {
            st.angle = maxTilt
            st.vAngle = -Math.abs(st.vAngle) * 0.65
          } else if (st.angle < -maxTilt) {
            st.angle = -maxTilt
            st.vAngle = Math.abs(st.vAngle) * 0.65
          }
        } else {
          st.angle += st.vAngle * dt
        }

        // Elastic wall & floor bounces
        const restitution = 0.68
        if (st.x < radius) {
          st.x = radius
          st.vx = Math.abs(st.vx) * restitution
          st.vAngle = -st.vAngle * 0.8 + rand(-1.2, 1.2)
          st.squashX = 0.74
          st.squashY = 1.28
          this.emitBounceSparks(st.x - radius * 0.6, st.y, st.gradT)
        } else if (st.x > w - radius) {
          st.x = w - radius
          st.vx = -Math.abs(st.vx) * restitution
          st.vAngle = -st.vAngle * 0.8 + rand(-1.2, 1.2)
          st.squashX = 0.74
          st.squashY = 1.28
          this.emitBounceSparks(st.x + radius * 0.6, st.y, st.gradT)
        }

        if (st.y > h - radius) {
          st.y = h - radius
          if (Math.abs(st.vy) > 95) {
            st.vy = -Math.abs(st.vy) * restitution
            st.vx *= 0.9
            st.vAngle *= 0.85
            st.squashX = 1.32
            st.squashY = 0.72
            this.emitBounceSparks(st.x, h - 6, st.gradT)
          } else {
            st.vy = 0
            st.vx *= 0.92
            st.vAngle *= 0.86
          }
        } else if (st.physics !== 'rain' && st.y < radius) {
          st.y = radius
          st.vy = Math.abs(st.vy) * 0.58
          st.squashX = 1.24
          st.squashY = 0.78
        }
      }

      // Record smooth comet motion ribbon history
      const lastPt = st.trail[st.trail.length - 1]
      if (!lastPt || (st.x - lastPt.x) * (st.x - lastPt.x) + (st.y - lastPt.y) * (st.y - lastPt.y) > 49) {
        st.trail.push({ x: st.x, y: st.y })
        if (st.trail.length > 8) st.trail.shift()
      }

      // Emit glowing trail motes behind fast-moving stickers
      const speedSq = st.vx * st.vx + st.vy * st.vy
      if (speedSq > 45000 && progress < 0.78) {
        st.trailAccum += dt
        if (st.trailAccum >= 0.048) {
          st.trailAccum = 0
          const trailColor = sampleLutHex(this.lut, (st.gradT + progress * 0.4) % 1)
          this.spawnSpark(
            st.x + rand(-14, 14),
            st.y + rand(-14, 14),
            rand(20, 75),
            Math.atan2(-st.vy, -st.vx) + rand(-0.5, 0.5),
            trailColor,
            Math.random() < 0.5,
          )
        }
      }
    }

    // Step Confetti Ribbons
    for (let i = this.confetti.length - 1; i >= 0; i--) {
      const c = this.confetti[i]!
      c.age += dt
      if (c.age >= c.life) {
        this.confetti.splice(i, 1)
        continue
      }
      const drag = Math.exp(-dt * 1.45)
      c.vx *= drag
      c.vy *= drag
      c.vy += (gAccel * 0.42 + 120) * dt
      c.x += (c.vx + Math.sin(c.age * 5 + c.swayPhase) * 48) * dt
      c.y += c.vy * dt
      c.angle += c.vAngle * dt
      c.flip += c.vFlip * dt
      if (c.y > h - 6) {
        c.y = h - 6
        c.vy = -Math.abs(c.vy) * 0.35
        c.vx *= 0.78
      }
    }

    // Step Spark Motes
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const sp = this.sparks[i]!
      sp.age += dt
      if (sp.age >= sp.life) {
        this.sparks.splice(i, 1)
        continue
      }
      const drag = Math.exp(-dt * 3.2)
      sp.vx *= drag
      sp.vy *= drag
      sp.vy += gAccel * 0.25 * dt
      sp.x += sp.vx * dt
      sp.y += sp.vy * dt
      sp.angle += dt * 4.5
    }

    // Step Sender Badges
    for (let i = this.badges.length - 1; i >= 0; i--) {
      const b = this.badges[i]!
      b.age += dt
      if (b.age >= b.life) {
        this.badges.splice(i, 1)
        continue
      }
      b.y = b.startY - b.age * 28
    }
  }

  private emitBounceSparks(x: number, y: number, gradT: number): void {
    for (let i = 0; i < 4; i++) {
      this.spawnSpark(
        x,
        y,
        rand(90, 240),
        rand(-Math.PI, 0),
        sampleLutHex(this.lut, (gradT + i * 0.17) % 1),
        i === 0,
      )
    }
  }

  stepAndDraw(timeMs: number): void {
    if (this.paused) return

    const dt = this.lastTimeMs === null ? 0.016 : (timeMs - this.lastTimeMs) / 1000
    this.lastTimeMs = timeMs

    if (this.isIdle()) {
      if (this.dirtyCanvas) {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height)
        this.dirtyCanvas = false
      }
      return
    }

    this.step(dt)
    this.draw()
  }

  draw(): void {
    const ctx = this.ctx
    const dpr = this.dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, this.width, this.height)

    const globalAlpha = clamp(this.options.opacity, 0.2, 1.0)
    if (this.isIdle()) {
      this.dirtyCanvas = false
      return
    }

    ctx.save()
    ctx.globalAlpha = globalAlpha

    // 1. Glowing Shockwaves & Comic Speed Rays
    this.drawShockwaves(ctx)

    // 2. Luminous Tapered Motion Arc Trails behind flying stickers
    this.drawStickerTrails(ctx)

    // 3. Glowing Sparkle & Trail Motes
    this.drawSparks(ctx)

    // 4. Confetti Ribbons (behind stickers for clean depth)
    this.drawConfetti(ctx)

    // 5. Stickers (Canvas vector comic art + synced DOM animated GIF transforms)
    this.drawStickers(ctx, globalAlpha)

    // 6. Crisp Floating @Sender Badges on top
    this.drawBadges(ctx)

    ctx.restore()
    this.dirtyCanvas = true
  }

  private drawShockwaves(ctx: CanvasRenderingContext2D): void {
    for (const sw of this.shockwaves) {
      const t = clamp(sw.age / sw.life, 0, 1)
      const ease = 1 - Math.pow(1 - t, 3)
      const alpha = Math.pow(1 - t, 1.35)
      const r = 22 + sw.maxRadius * ease

      ctx.save()
      ctx.translate(sw.x, sw.y)

      // Soft luminous bloom aura
      const disc = ctx.createRadialGradient(0, 0, r * 0.35, 0, 0, r * 1.18)
      disc.addColorStop(0, 'rgba(0,0,0,0)')
      disc.addColorStop(0.7, sampleLutCss(this.lut, 0.15 + t * 0.5, alpha * 0.48))
      disc.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = disc
      ctx.beginPath()
      ctx.arc(0, 0, r * 1.18, 0, Math.PI * 2)
      ctx.fill()

      // Primary glowing accent ring + bright white-hot core line
      ctx.beginPath()
      ctx.arc(0, 0, r, 0, Math.PI * 2)
      ctx.strokeStyle = sampleLutCss(this.lut, 0.08 + t * 0.72, alpha * 0.95)
      ctx.lineWidth = Math.max(2.2, 10.5 * (1 - t * 0.75))
      ctx.stroke()

      ctx.beginPath()
      ctx.arc(0, 0, r, 0, Math.PI * 2)
      ctx.strokeStyle = `rgba(255,255,255,${(alpha * 0.65).toFixed(3)})`
      ctx.lineWidth = Math.max(1, 3.2 * (1 - t))
      ctx.stroke()

      // Secondary trailing shock ring
      if (t > 0.06) {
        const r2 = 14 + sw.maxRadius * 0.7 * ease
        ctx.beginPath()
        ctx.arc(0, 0, r2, 0, Math.PI * 2)
        ctx.strokeStyle = sampleLutCss(this.lut, 0.88 - t * 0.45, alpha * 0.76)
        ctx.lineWidth = Math.max(1.4, 5.2 * (1 - t * 0.8))
        ctx.stroke()
      }

      // Crisp radial comic burst rays
      if (t < 0.78) {
        const rt = t / 0.78
        const rayAlpha = Math.pow(1 - rt, 1.2) * 0.92
        const innerR = r * 0.58
        const outerR = r * (1.22 + 0.12 * rt)
        ctx.lineCap = 'round'
        for (let k = 0; k < sw.rays; k++) {
          const a = sw.raySeed + (k / sw.rays) * Math.PI * 2
          ctx.beginPath()
          ctx.moveTo(Math.cos(a) * innerR, Math.sin(a) * innerR)
          ctx.lineTo(Math.cos(a) * outerR, Math.sin(a) * outerR)
          ctx.strokeStyle = sampleLutCss(this.lut, k / sw.rays, rayAlpha)
          ctx.lineWidth = Math.max(2.0, 6.2 * (1 - rt * 0.7))
          ctx.stroke()
        }
      }

      ctx.restore()
    }
  }

  private drawStickerTrails(ctx: CanvasRenderingContext2D): void {
    ctx.save()
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    for (const st of this.stickers) {
      if (st.delay > 0 || st.trail.length < 3) continue
      const t = clamp(st.age / st.life, 0, 1)
      const fadeOut = t < 0.72 ? 1 : clamp(1 - (t - 0.72) / 0.28, 0, 1)
      if (fadeOut <= 0.02) continue

      const pts = st.trail
      const n = pts.length
      for (let i = 1; i < n; i++) {
        const p0 = pts[i - 1]!
        const p1 = pts[i]!
        const frac = i / (n - 1)
        ctx.beginPath()
        ctx.moveTo(p0.x, p0.y)
        ctx.lineTo(p1.x, p1.y)
        ctx.strokeStyle = sampleLutCss(this.lut, (st.gradT + frac * 0.3) % 1, frac * 0.42 * fadeOut)
        ctx.lineWidth = Math.max(2, frac * 14 * st.baseScale)
        ctx.stroke()
      }
    }
    ctx.restore()
  }

  private drawSparks(ctx: CanvasRenderingContext2D): void {
    for (const sp of this.sparks) {
      const t = clamp(sp.age / sp.life, 0, 1)
      const alpha = 1 - t
      const r = sp.radius * (1 - t * 0.45)

      ctx.save()
      ctx.globalAlpha *= alpha
      ctx.translate(sp.x, sp.y)
      if (sp.star) {
        ctx.rotate(sp.angle)
        ctx.beginPath()
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4
          const rad = i % 2 === 0 ? r * 1.45 : r * 0.42
          const px = Math.cos(a) * rad
          const py = Math.sin(a) * rad
          if (i === 0) ctx.moveTo(px, py)
          else ctx.lineTo(px, py)
        }
        ctx.closePath()
        ctx.fillStyle = sp.color
        ctx.fill()
      } else {
        ctx.beginPath()
        ctx.arc(0, 0, r, 0, Math.PI * 2)
        ctx.fillStyle = sp.color
        ctx.fill()
      }
      ctx.restore()
    }
  }

  private drawConfetti(ctx: CanvasRenderingContext2D): void {
    for (const c of this.confetti) {
      const t = clamp(c.age / c.life, 0, 1)
      const alpha = t < 0.72 ? 1 : 1 - (t - 0.72) / 0.28
      const flipScale = Math.cos(c.flip)

      ctx.save()
      ctx.globalAlpha *= alpha
      ctx.translate(c.x, c.y)
      ctx.rotate(c.angle)
      ctx.scale(1, Math.abs(flipScale) < 0.16 ? 0.16 : flipScale)

      ctx.fillStyle = c.color
      ctx.strokeStyle = 'rgba(18, 13, 31, 0.72)'
      ctx.lineWidth = 1.6
      ctx.beginPath()
      ctx.roundRect(-c.width * 0.5, -c.height * 0.5, c.width, c.height, 2)
      ctx.fill()
      ctx.stroke()

      // Specular metallic sheen strip
      ctx.fillStyle = 'rgba(255,255,255,0.42)'
      ctx.fillRect(-c.width * 0.42, -c.height * 0.35, c.width * 0.84, c.height * 0.24)
      ctx.restore()
    }
  }

  private drawStickers(ctx: CanvasRenderingContext2D, globalAlpha: number): void {
    for (const st of this.stickers) {
      if (st.delay > 0) {
        if (st.domImg) st.domImg.style.opacity = '0'
        continue
      }

      const t = clamp(st.age / st.life, 0, 1)
      const popIn = t < 0.14 ? easeOutBack(t / 0.14) : 1
      const fadeOut = t < 0.78 ? 1 : clamp(1 - (t - 0.78) / 0.22, 0, 1)
      const scale = st.baseScale * popIn * (0.85 + 0.15 * fadeOut)
      const sx = scale * st.squashX
      const sy = scale * st.squashY

      if (st.usesDomGif && st.domImg) {
        // GPU-composited live animated GIF/WebP element with crisp comic border!
        const basePx = 88
        const drawW = Math.round(basePx * (this.customAspect >= 1 ? 1 : this.customAspect))
        const drawH = Math.round(basePx * (this.customAspect >= 1 ? 1 / this.customAspect : 1))
        st.domImg.style.width = `${drawW}px`
        st.domImg.style.height = `${drawH}px`
        st.domImg.style.opacity = String(fadeOut * globalAlpha)
        st.domImg.style.transform = `translate3d(${(st.x - drawW * 0.5).toFixed(1)}px, ${(st.y - drawH * 0.5).toFixed(1)}px, 0) rotate(${st.angle.toFixed(3)}rad) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`
        continue
      }

      ctx.save()
      ctx.globalAlpha *= fadeOut
      ctx.translate(st.x, st.y)
      ctx.rotate(st.angle)
      ctx.scale(st.squashX, st.squashY)
      drawComicSticker(ctx, st.kind, scale, st.phase, this.lut)
      ctx.restore()
    }
  }

  private drawBadges(ctx: CanvasRenderingContext2D): void {
    for (const b of this.badges) {
      const t = clamp(b.age / b.life, 0, 1)
      const pop = t < 0.14 ? easeOutBack(t / 0.14) : 1
      const fade = t < 0.75 ? 1 : clamp(1 - (t - 0.75) / 0.25, 0, 1)

      ctx.save()
      ctx.globalAlpha *= fade
      ctx.translate(b.x, b.y)
      ctx.scale(pop, pop)

      ctx.font = '800 15px "Segoe UI", system-ui, -apple-system, sans-serif'
      const textWidth = ctx.measureText(b.handle).width
      const pillW = Math.max(88, textWidth + 54)
      const pillH = 34
      const left = -pillW * 0.5
      const top = -pillH * 0.5

      // Drop shadow
      ctx.save()
      ctx.shadowColor = 'rgba(5, 7, 16, 0.72)'
      ctx.shadowBlur = 14
      ctx.shadowOffsetY = 5
      ctx.beginPath()
      ctx.roundRect(left, top, pillW, pillH, 17)
      ctx.fillStyle = 'rgba(14, 18, 34, 0.92)'
      ctx.fill()
      ctx.restore()

      // Luminous peer/accent border
      ctx.beginPath()
      ctx.roundRect(left, top, pillW, pillH, 17)
      ctx.strokeStyle = b.color
      ctx.lineWidth = 2.2
      ctx.stroke()

      // Crisp inner highlight line
      ctx.beginPath()
      ctx.roundRect(left + 1.5, top + 1.5, pillW - 3, pillH - 3, 15.5)
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)'
      ctx.lineWidth = 1
      ctx.stroke()

      // Mini live sticker icon on left of pill
      ctx.save()
      ctx.translate(left + 19, 0)
      drawComicSticker(ctx, b.kind, 0.23, b.age, this.lut)
      ctx.restore()

      // Peer dot + @handle text
      ctx.beginPath()
      ctx.arc(left + 36, 0, 3.8, 0, Math.PI * 2)
      ctx.fillStyle = b.color
      ctx.fill()

      ctx.fillStyle = '#f8f9ff'
      ctx.textAlign = 'left'
      ctx.textBaseline = 'middle'
      ctx.fillText(b.handle, left + 45, 0.5)

      ctx.restore()
    }
  }

  dispose(): void {
    this.clearAll()
    this.releaseAllCustomImages()
    this.gifLayer.innerHTML = ''
    this.freeGifPool.length = 0
  }
}
