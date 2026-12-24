import { sampleLutCss, sampleLutHex } from './gradient.ts'
import type { PhysicsMode, StickerKind } from './types.ts'

const INK = '#120d1f'
const RIM = '#fffdf7'

export interface StickerPalette {
  primary: string
  secondary: string
  spark: string
}

export const STICKER_PALETTES: Record<StickerKind, StickerPalette> = {
  gg: { primary: '#38e8ff', secondary: '#7c4dff', spark: '#ffe64d' },
  fire: { primary: '#ff4d2e', secondary: '#ffb82e', spark: '#fff199' },
  love: { primary: '#ff3b8d', secondary: '#ff78b8', spark: '#ffd6ea' },
  star: { primary: '#ffd230', secondary: '#ff8a1f', spark: '#fff7b8' },
  popcorn: { primary: '#ff3d4e', secondary: '#ffd86b', spark: '#fff3c4' },
  hype: { primary: '#ffe82b', secondary: '#26f0ff', spark: '#ffffff' },
  confetti: { primary: '#ff46b8', secondary: '#3df5c4', spark: '#ffe14d' },
  rip: { primary: '#b57bff', secondary: '#38e8ff', spark: '#ff4f9a' },
  custom: { primary: '#ff3b7f', secondary: '#38e8ff', spark: '#ffe14d' },
}

function drawFourPointSparkle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  fill: string,
  rotation = 0,
): void {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(rotation)
  ctx.beginPath()
  const inner = r * 0.28
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4
    const rad = i % 2 === 0 ? r : inner
    const px = Math.cos(a) * rad
    const py = Math.sin(a) * rad
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.closePath()
  ctx.fillStyle = fill
  ctx.fill()
  ctx.restore()
}

function traceRoundedStar(
  ctx: CanvasRenderingContext2D,
  points: number,
  outerR: number,
  innerR: number,
  rotation = -Math.PI / 2,
): void {
  const step = Math.PI / points
  const verts: Array<[number, number]> = []
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR
    const a = rotation + i * step
    verts.push([Math.cos(a) * r, Math.sin(a) * r])
  }
  const len = verts.length
  ctx.beginPath()
  for (let i = 0; i < len; i++) {
    const prev = verts[(i - 1 + len) % len]!
    const curr = verts[i]!
    const next = verts[(i + 1) % len]!
    const blend = i % 2 === 0 ? 0.24 : 0.28
    const ax = curr[0] + (prev[0] - curr[0]) * blend
    const ay = curr[1] + (prev[1] - curr[1]) * blend
    const bx = curr[0] + (next[0] - curr[0]) * blend
    const by = curr[1] + (next[1] - curr[1]) * blend
    if (i === 0) ctx.moveTo(ax, ay)
    else ctx.lineTo(ax, ay)
    ctx.quadraticCurveTo(curr[0], curr[1], bx, by)
  }
  ctx.closePath()
}

function traceStarburst(
  ctx: CanvasRenderingContext2D,
  spikes: number,
  outerR: number,
  innerR: number,
  wobblePhase: number,
): void {
  ctx.beginPath()
  const total = spikes * 2
  for (let i = 0; i < total; i++) {
    const a = (i * Math.PI) / spikes - Math.PI / 2
    const jitter = i % 2 === 0 ? 1 + 0.08 * Math.sin(i * 1.9 + wobblePhase) : 1
    const rx = (i % 2 === 0 ? outerR * 1.15 : innerR * 1.12) * jitter
    const ry = (i % 2 === 0 ? outerR * 0.92 : innerR * 0.9) * jitter
    const px = Math.cos(a) * rx
    const py = Math.sin(a) * ry
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.closePath()
}

function traceHeart(ctx: CanvasRenderingContext2D, s: number): void {
  ctx.beginPath()
  ctx.moveTo(0, s * 0.84)
  ctx.bezierCurveTo(-s * 1.12, s * 0.22, -s * 1.16, -s * 0.62, -s * 0.52, -s * 0.82)
  ctx.bezierCurveTo(-s * 0.16, -s * 0.94, 0, -s * 0.58, 0, -s * 0.4)
  ctx.bezierCurveTo(0, -s * 0.58, s * 0.16, -s * 0.94, s * 0.52, -s * 0.82)
  ctx.bezierCurveTo(s * 1.16, -s * 0.62, s * 1.12, s * 0.22, 0, s * 0.84)
  ctx.closePath()
}

function traceFlameOuter(ctx: CanvasRenderingContext2D, s: number, sway: number): void {
  ctx.beginPath()
  ctx.moveTo(0, s * 0.92)
  ctx.bezierCurveTo(-s * 0.86, s * 0.88, -s * 0.98, s * 0.12, -s * 0.66, -s * 0.26)
  ctx.quadraticCurveTo(-s * 0.56, -s * 0.04, -s * 0.42, -s * 0.12)
  ctx.bezierCurveTo(-s * 0.44, -s * 0.56, -s * 0.12 + sway * 0.6, -s * 0.82, sway, -s * 1.04)
  ctx.bezierCurveTo(s * 0.24 + sway * 0.5, -s * 0.66, s * 0.34, -s * 0.34, s * 0.28, -s * 0.18)
  ctx.quadraticCurveTo(s * 0.54, -s * 0.48, s * 0.62 - sway * 0.4, -s * 0.54)
  ctx.bezierCurveTo(s * 0.96, -s * 0.06, s * 0.9, s * 0.88, 0, s * 0.92)
  ctx.closePath()
}

function traceBolt(ctx: CanvasRenderingContext2D, s: number): void {
  ctx.beginPath()
  ctx.moveTo(s * 0.16, -s * 0.98)
  ctx.lineTo(-s * 0.68, s * 0.06)
  ctx.lineTo(-s * 0.08, s * 0.06)
  ctx.lineTo(-s * 0.28, s * 0.98)
  ctx.lineTo(s * 0.68, -s * 0.12)
  ctx.lineTo(s * 0.08, -s * 0.12)
  ctx.closePath()
}

/** Draws a crisp vinyl die-cut white rim + hard comic offset shadow + dark ink stroke on the current path. */
function strokeDieCutAndInk(
  ctx: CanvasRenderingContext2D,
  fill: string | CanvasGradient,
  inkWidth = 5.4,
  rimWidth = 11.5,
): void {
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'

  // Offset drop shadow for punchy readability over any game or film
  ctx.save()
  ctx.translate(3, 4.5)
  ctx.strokeStyle = 'rgba(7, 8, 18, 0.55)'
  ctx.lineWidth = rimWidth
  ctx.stroke()
  ctx.restore()

  // Crisp white die-cut sticker rim
  ctx.strokeStyle = RIM
  ctx.lineWidth = rimWidth
  ctx.stroke()

  // Fill shape
  ctx.fillStyle = fill
  ctx.fill()

  // Thick comic dark ink contour
  ctx.strokeStyle = INK
  ctx.lineWidth = inkWidth
  ctx.stroke()
}

function drawGG(ctx: CanvasRenderingContext2D, phase: number, lut: Uint8Array): void {
  const pulse = 1 + 0.03 * Math.sin(phase * 11)
  ctx.scale(pulse, pulse)

  // Soft outer arcade glow
  const glow = ctx.createRadialGradient(0, 0, 10, 0, 0, 56)
  glow.addColorStop(0, sampleLutCss(lut, 0.15, 0.42))
  glow.addColorStop(1, 'rgba(56,232,255,0)')
  ctx.fillStyle = glow
  ctx.beginPath()
  ctx.arc(0, 0, 56, 0, Math.PI * 2)
  ctx.fill()

  // Jagged comic starburst badge
  traceStarburst(ctx, 11, 44, 30, phase * 4)
  const bg = ctx.createLinearGradient(-44, -36, 46, 38)
  bg.addColorStop(0, '#ff3b7f')
  bg.addColorStop(0.45, '#7a3cff')
  bg.addColorStop(1, '#18d8ff')
  strokeDieCutAndInk(ctx, bg, 5.2, 11.5)

  // Inner speed-burst highlight ring
  ctx.save()
  traceStarburst(ctx, 11, 34, 24, phase * 4)
  ctx.strokeStyle = 'rgba(255,255,255,0.28)'
  ctx.lineWidth = 2.4
  ctx.stroke()
  ctx.restore()

  // Slanted 3D comic "GG!" typography
  ctx.save()
  ctx.rotate(-0.1)
  ctx.font = '900 32px "Impact", "Arial Black", "Segoe UI Black", system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  // Extruded dark comic depth shadow
  ctx.lineJoin = 'round'
  ctx.lineWidth = 8.5
  ctx.strokeStyle = INK
  ctx.strokeText('GG!', 3, 5)
  ctx.fillStyle = '#2d1157'
  ctx.fillText('GG!', 3, 5)

  // Main ink stroke
  ctx.lineWidth = 7.2
  ctx.strokeStyle = INK
  ctx.strokeText('GG!', 0, 1)

  // Golden-cream vibrant gradient face
  const tg = ctx.createLinearGradient(0, -16, 0, 16)
  tg.addColorStop(0, '#fffef0')
  tg.addColorStop(0.45, '#ffe84d')
  tg.addColorStop(1, '#ff981f')
  ctx.fillStyle = tg
  ctx.fillText('GG!', 0, 1)
  ctx.restore()

  // Corner comic sparkles
  drawFourPointSparkle(ctx, -34, -24, 7.5, '#fff9c4', phase * 2.4)
  drawFourPointSparkle(ctx, 36, 22, 6.2, '#ffffff', -phase * 3.1)
}

function drawFire(ctx: CanvasRenderingContext2D, phase: number): void {
  const sway = Math.sin(phase * 15) * 4.5

  // Radiant heat halo
  const halo = ctx.createRadialGradient(0, 6, 6, 0, 0, 52)
  halo.addColorStop(0, 'rgba(255,150,36,0.48)')
  halo.addColorStop(1, 'rgba(255,60,20,0)')
  ctx.fillStyle = halo
  ctx.beginPath()
  ctx.arc(0, 0, 52, 0, Math.PI * 2)
  ctx.fill()

  // Outer crimson-to-orange flame
  traceFlameOuter(ctx, 41, sway)
  const g1 = ctx.createLinearGradient(0, -42, 0, 38)
  g1.addColorStop(0, '#ff2e55')
  g1.addColorStop(0.45, '#ff6a1a')
  g1.addColorStop(1, '#ffc324')
  strokeDieCutAndInk(ctx, g1, 5.0, 11.0)

  // Mid amber flame tongue
  ctx.save()
  ctx.translate(sway * 0.25, 6)
  traceFlameOuter(ctx, 26, -sway * 0.6)
  const g2 = ctx.createLinearGradient(0, -26, 0, 24)
  g2.addColorStop(0, '#ff9d1c')
  g2.addColorStop(1, '#fff066')
  ctx.fillStyle = g2
  ctx.fill()
  ctx.restore()

  // White-hot incandescent inner core
  ctx.save()
  ctx.translate(-sway * 0.15, 16)
  ctx.beginPath()
  ctx.ellipse(0, 0, 10.5, 15, sway * 0.03, 0, Math.PI * 2)
  ctx.fillStyle = '#fffce6'
  ctx.fill()
  ctx.restore()

  // Floating ember dots with ink outline
  const embers: Array<[number, number, number]> = [
    [-26, -24 - ((phase * 18) % 8), 4.2],
    [25, -30 - (((phase + 0.4) * 16) % 8), 3.4],
  ]
  for (const [ex, ey, er] of embers) {
    ctx.beginPath()
    ctx.arc(ex, ey, er, 0, Math.PI * 2)
    ctx.fillStyle = '#ffe55c'
    ctx.fill()
    ctx.strokeStyle = INK
    ctx.lineWidth = 2.2
    ctx.stroke()
  }
}

function drawLove(ctx: CanvasRenderingContext2D, phase: number): void {
  const beat = 1 + 0.055 * Math.sin(phase * 10.5)
  ctx.scale(beat, beat)

  const halo = ctx.createRadialGradient(0, 0, 8, 0, 0, 52)
  halo.addColorStop(0, 'rgba(255,64,145,0.45)')
  halo.addColorStop(1, 'rgba(255,64,145,0)')
  ctx.fillStyle = halo
  ctx.beginPath()
  ctx.arc(0, 0, 52, 0, Math.PI * 2)
  ctx.fill()

  traceHeart(ctx, 39)
  const hg = ctx.createLinearGradient(-34, -34, 34, 34)
  hg.addColorStop(0, '#ff77b7')
  hg.addColorStop(0.45, '#ff2a7c')
  hg.addColorStop(1, '#c8116a')
  strokeDieCutAndInk(ctx, hg, 5.2, 11.2)

  // Glossy candy crescent highlight
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(-26, -10)
  ctx.quadraticCurveTo(-27, -25, -13, -24)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)'
  ctx.lineWidth = 5.4
  ctx.lineCap = 'round'
  ctx.stroke()

  ctx.beginPath()
  ctx.arc(-23, 1, 3.2, 0, Math.PI * 2)
  ctx.fillStyle = '#ffffff'
  ctx.fill()
  ctx.restore()

  // Orbiting mini sparkle + companion micro-heart
  drawFourPointSparkle(ctx, 31, -24, 6.8, '#fff2b3', phase * 2.5)
  ctx.save()
  ctx.translate(-32, -26 + Math.sin(phase * 6) * 2.5)
  ctx.rotate(-0.25)
  traceHeart(ctx, 9)
  ctx.fillStyle = '#ff94c8'
  ctx.fill()
  ctx.strokeStyle = INK
  ctx.lineWidth = 2.4
  ctx.stroke()
  ctx.restore()
}

function drawStar(ctx: CanvasRenderingContext2D, phase: number): void {
  const halo = ctx.createRadialGradient(0, 0, 8, 0, 0, 54)
  halo.addColorStop(0, 'rgba(255,212,48,0.52)')
  halo.addColorStop(1, 'rgba(255,150,20,0)')
  ctx.fillStyle = halo
  ctx.beginPath()
  ctx.arc(0, 0, 54, 0, Math.PI * 2)
  ctx.fill()

  traceRoundedStar(ctx, 5, 43, 21)
  const sg = ctx.createLinearGradient(-32, -38, 32, 40)
  sg.addColorStop(0, '#fff9a6')
  sg.addColorStop(0.42, '#ffd629')
  sg.addColorStop(1, '#ff7d1a')
  strokeDieCutAndInk(ctx, sg, 5.0, 11.2)

  // Inner bright star facet for arcade polish
  ctx.save()
  traceRoundedStar(ctx, 5, 26, 13)
  ctx.fillStyle = 'rgba(255, 252, 215, 0.34)'
  ctx.fill()
  ctx.restore()

  // Glossy curved shine highlight
  ctx.beginPath()
  ctx.moveTo(-12, -22)
  ctx.quadraticCurveTo(0, -31, 9, -18)
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'
  ctx.lineWidth = 4.2
  ctx.lineCap = 'round'
  ctx.stroke()

  drawFourPointSparkle(ctx, 34, -22, 8, '#ffffff', phase * 3.2)
  drawFourPointSparkle(ctx, -32, 22, 6, '#fff3a1', -phase * 2.8)
}

function drawPopcorn(ctx: CanvasRenderingContext2D, phase: number): void {
  const pop = Math.abs(Math.sin(phase * 9)) * 4

  // Silhouette helper path for cohesive vinyl rim around the whole bucket + puffs
  ctx.save()
  // Soft warm glow
  const halo = ctx.createRadialGradient(0, 0, 10, 0, 0, 50)
  halo.addColorStop(0, 'rgba(255,204,80,0.34)')
  halo.addColorStop(1, 'rgba(255,61,78,0)')
  ctx.fillStyle = halo
  ctx.beginPath()
  ctx.arc(0, 0, 50, 0, Math.PI * 2)
  ctx.fill()

  // Fluffy popcorn puffs cloud (back layer + front layer)
  const puffs: Array<[number, number, number]> = [
    [-22, -16, 12],
    [21, -15, 12],
    [-11, -27, 13.5],
    [11, -26, 13.5],
    [0, -32, 14],
    [-17, -7, 11],
    [17, -7, 11],
    [0, -14, 13],
  ]

  // Unified white vinyl die-cut backplate
  ctx.save()
  ctx.translate(2.5, 4)
  ctx.fillStyle = 'rgba(7,8,18,0.52)'
  ctx.beginPath()
  ctx.moveTo(-31, -10)
  ctx.lineTo(-23, 39)
  ctx.lineTo(23, 39)
  ctx.lineTo(31, -10)
  ctx.closePath()
  ctx.lineWidth = 12
  ctx.lineJoin = 'round'
  ctx.strokeStyle = 'rgba(7,8,18,0.52)'
  ctx.stroke()
  ctx.fill()
  for (const [px, py, pr] of puffs) {
    ctx.beginPath()
    ctx.arc(px, py, pr + 6, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()

  ctx.fillStyle = RIM
  ctx.strokeStyle = RIM
  ctx.lineWidth = 11.5
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(-29, -8)
  ctx.lineTo(-22, 38)
  ctx.lineTo(22, 38)
  ctx.lineTo(29, -8)
  ctx.closePath()
  ctx.stroke()
  ctx.fill()
  for (const [px, py, pr] of puffs) {
    ctx.beginPath()
    ctx.arc(px, py, pr + 5.5, 0, Math.PI * 2)
    ctx.fill()
  }

  // Draw buttery shaded popcorn puffs
  for (const [px, py, pr] of puffs) {
    ctx.beginPath()
    ctx.arc(px, py, pr, 0, Math.PI * 2)
    const pg = ctx.createRadialGradient(px - pr * 0.3, py - pr * 0.3, 2, px, py, pr)
    pg.addColorStop(0, '#fffdf0')
    pg.addColorStop(0.55, '#ffe785')
    pg.addColorStop(1, '#f4b038')
    ctx.fillStyle = pg
    ctx.fill()
    ctx.strokeStyle = INK
    ctx.lineWidth = 3.6
    ctx.stroke()
  }

  // Striped cinema tub clipped cleanly
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(-28, -8)
  ctx.lineTo(-21, 37)
  ctx.lineTo(21, 37)
  ctx.lineTo(28, -8)
  ctx.closePath()
  ctx.fillStyle = '#fff5e4'
  ctx.fill()
  ctx.clip()

  const stripes = [-28, -11, 6, 22]
  ctx.fillStyle = '#ff334b'
  for (let i = 0; i < stripes.length; i++) {
    const sx = stripes[i]!
    ctx.beginPath()
    ctx.moveTo(sx, -10)
    ctx.lineTo(sx + 10, -10)
    ctx.lineTo(sx + 7, 40)
    ctx.lineTo(sx - 2, 40)
    ctx.closePath()
    ctx.fill()
  }

  // Top gold label rim
  ctx.fillStyle = '#ffd046'
  ctx.fillRect(-30, -9, 60, 8)
  ctx.strokeStyle = INK
  ctx.lineWidth = 2.6
  ctx.beginPath()
  ctx.moveTo(-30, -1)
  ctx.lineTo(30, -1)
  ctx.stroke()
  ctx.restore()

  // Outer comic ink contour of tub
  ctx.beginPath()
  ctx.moveTo(-28, -8)
  ctx.lineTo(-21, 37)
  ctx.lineTo(21, 37)
  ctx.lineTo(28, -8)
  ctx.closePath()
  ctx.strokeStyle = INK
  ctx.lineWidth = 4.8
  ctx.lineJoin = 'round'
  ctx.stroke()

  // Mid-air hopping kernel
  ctx.beginPath()
  ctx.arc(24, -34 - pop, 6.2, 0, Math.PI * 2)
  ctx.fillStyle = '#fff2a6'
  ctx.fill()
  ctx.strokeStyle = INK
  ctx.lineWidth = 2.6
  ctx.stroke()
  ctx.restore()
}

function drawHype(ctx: CanvasRenderingContext2D, phase: number): void {
  const zap = Math.sin(phase * 24) * 2.2

  // Electric neon aura
  const halo = ctx.createRadialGradient(0, 0, 8, 0, 0, 56)
  halo.addColorStop(0, 'rgba(38,240,255,0.48)')
  halo.addColorStop(0.55, 'rgba(255,232,43,0.22)')
  halo.addColorStop(1, 'rgba(38,240,255,0)')
  ctx.fillStyle = halo
  ctx.beginPath()
  ctx.arc(0, 0, 56, 0, Math.PI * 2)
  ctx.fill()

  // High-voltage lightning bolt
  traceBolt(ctx, 43)
  const bg = ctx.createLinearGradient(-22, -42, 26, 42)
  bg.addColorStop(0, '#ffffff')
  bg.addColorStop(0.28, '#ffe933')
  bg.addColorStop(0.68, '#ffae19')
  bg.addColorStop(1, '#26f0ff')
  strokeDieCutAndInk(ctx, bg, 5.2, 11.4)

  // Inner white-hot specular slash
  ctx.beginPath()
  ctx.moveTo(4, -30)
  ctx.lineTo(-16, -2)
  ctx.strokeStyle = 'rgba(255,255,255,0.92)'
  ctx.lineWidth = 4.2
  ctx.lineCap = 'round'
  ctx.stroke()

  // Crackling mini electric arcs
  ctx.strokeStyle = '#4bf6ff'
  ctx.lineWidth = 3.2
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(-36, -18 + zap)
  ctx.lineTo(-27, -25)
  ctx.lineTo(-30, -14)
  ctx.lineTo(-22, -20 - zap)
  ctx.stroke()

  ctx.strokeStyle = '#ffe94d'
  ctx.beginPath()
  ctx.moveTo(28, 12 - zap)
  ctx.lineTo(36, 6)
  ctx.lineTo(31, 18)
  ctx.lineTo(40, 14 + zap)
  ctx.stroke()
}

function drawConfetti(ctx: CanvasRenderingContext2D, phase: number): void {
  ctx.save()
  const halo = ctx.createRadialGradient(0, 0, 10, 0, 0, 54)
  halo.addColorStop(0, 'rgba(255,70,184,0.38)')
  halo.addColorStop(1, 'rgba(61,245,196,0)')
  ctx.fillStyle = halo
  ctx.beginPath()
  ctx.arc(0, 0, 54, 0, Math.PI * 2)
  ctx.fill()

  // Bursting confetti streamers shooting out from cone mouth (top-right)
  const pop = 1 + 0.06 * Math.sin(phase * 12)
  ctx.save()
  ctx.scale(pop, pop)
  const streamers: Array<{ color: string; path: [number, number, number, number, number, number] }> = [
    { color: '#38e8ff', path: [4, -10, 16, -34, 34, -30] },
    { color: '#ff46b8', path: [10, -4, 32, -16, 40, -2] },
    { color: '#ffe14d', path: [-2, -14, -4, -36, 14, -42] },
  ]
  for (const st of streamers) {
    ctx.beginPath()
    ctx.moveTo(st.path[0], st.path[1])
    ctx.quadraticCurveTo(st.path[2], st.path[3], st.path[4], st.path[5])
    ctx.strokeStyle = INK
    ctx.lineWidth = 7.4
    ctx.lineCap = 'round'
    ctx.stroke()
    ctx.strokeStyle = st.color
    ctx.lineWidth = 4.0
    ctx.stroke()
  }
  ctx.restore()

  // Party popper cone body (pointing bottom-left to top-right)
  ctx.beginPath()
  ctx.moveTo(-34, 34)
  ctx.lineTo(-10, -16)
  ctx.lineTo(18, 12)
  ctx.closePath()
  const cg = ctx.createLinearGradient(-34, 34, 18, -12)
  cg.addColorStop(0, '#ff8e1f')
  cg.addColorStop(0.5, '#ffd73b')
  cg.addColorStop(1, '#ff4699')
  strokeDieCutAndInk(ctx, cg, 4.8, 10.8)

  // Decorative diagonal stripes on cone
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(-34, 34)
  ctx.lineTo(-10, -16)
  ctx.lineTo(18, 12)
  ctx.closePath()
  ctx.clip()
  ctx.strokeStyle = '#ff2d78'
  ctx.lineWidth = 6
  ctx.beginPath()
  ctx.moveTo(-26, 4)
  ctx.lineTo(6, 32)
  ctx.moveTo(-16, -12)
  ctx.lineTo(18, 18)
  ctx.stroke()
  ctx.restore()

  // Dark mouth opening ellipse
  ctx.save()
  ctx.translate(4, -2)
  ctx.rotate(Math.PI / 4)
  ctx.beginPath()
  ctx.ellipse(0, 0, 19.5, 7, 0, 0, Math.PI * 2)
  ctx.fillStyle = '#31134a'
  ctx.fill()
  ctx.strokeStyle = INK
  ctx.lineWidth = 4.2
  ctx.stroke()
  ctx.restore()

  // Crisp comic confetti shapes
  drawFourPointSparkle(ctx, 26, -34, 7.2, '#ffe14d', phase * 3)
  drawFourPointSparkle(ctx, 39, -15, 5.8, '#3df5c4', -phase * 2.5)
  ctx.fillStyle = '#ff46b8'
  ctx.strokeStyle = INK
  ctx.lineWidth = 2.2
  ctx.beginPath()
  ctx.arc(17, -18, 4.8, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
  ctx.restore()
}

function drawRip(ctx: CanvasRenderingContext2D, phase: number): void {
  const halo = ctx.createRadialGradient(0, 0, 8, 0, 0, 52)
  halo.addColorStop(0, 'rgba(181,123,255,0.44)')
  halo.addColorStop(1, 'rgba(56,232,255,0)')
  ctx.fillStyle = halo
  ctx.beginPath()
  ctx.arc(0, 0, 52, 0, Math.PI * 2)
  ctx.fill()

  // Comic skull silhouette
  ctx.beginPath()
  ctx.arc(0, -8, 30, Math.PI * 0.85, Math.PI * 2.15)
  ctx.quadraticCurveTo(32, 10, 20, 17)
  ctx.lineTo(18, 34)
  ctx.quadraticCurveTo(0, 40, -18, 34)
  ctx.lineTo(-20, 17)
  ctx.quadraticCurveTo(-32, 10, -26.5, 5.5)
  ctx.closePath()
  const kg = ctx.createLinearGradient(0, -38, 0, 38)
  kg.addColorStop(0, '#ffffff')
  kg.addColorStop(0.68, '#f0ecff')
  kg.addColorStop(1, '#cabef2')
  strokeDieCutAndInk(ctx, kg, 5.0, 11.0)

  // Glowing arcade X-eyes
  const eyePulse = 0.85 + 0.15 * Math.sin(phase * 12)
  const drawXEye = (ex: number, ey: number, color: string) => {
    ctx.save()
    ctx.translate(ex, ey)
    ctx.strokeStyle = INK
    ctx.lineWidth = 7.4
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(-7, -7); ctx.lineTo(7, 7)
    ctx.moveTo(7, -7); ctx.lineTo(-7, 7)
    ctx.stroke()

    ctx.globalAlpha = eyePulse
    ctx.strokeStyle = color
    ctx.lineWidth = 3.6
    ctx.stroke()
    ctx.restore()
  }
  drawXEye(-12, -5, '#38e8ff')
  drawXEye(12, -5, '#ff4699')

  // Nose heart-triangle
  ctx.beginPath()
  ctx.moveTo(0, 3)
  ctx.lineTo(5, 13)
  ctx.lineTo(-5, 13)
  ctx.closePath()
  ctx.fillStyle = INK
  ctx.fill()

  // Chunky comic teeth lines
  ctx.strokeStyle = INK
  ctx.lineWidth = 3.4
  ctx.lineCap = 'round'
  for (const tx of [-9, 0, 9]) {
    ctx.beginPath()
    ctx.moveTo(tx, 21)
    ctx.lineTo(tx, 34)
    ctx.stroke()
  }

  // Tilted hot-pink "RIP" sticker tag on forehead
  ctx.save()
  ctx.translate(12, -26)
  ctx.rotate(0.22)
  ctx.beginPath()
  ctx.roundRect(-18, -9, 36, 18, 6)
  ctx.fillStyle = '#ff337a'
  ctx.fill()
  ctx.strokeStyle = INK
  ctx.lineWidth = 3
  ctx.stroke()
  ctx.font = '900 11px "Arial Black", system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#ffffff'
  ctx.fillText('RIP', 0, 0.5)
  ctx.restore()
}

function drawCustomHoloFallback(ctx: CanvasRenderingContext2D, phase: number, lut: Uint8Array): void {
  const c0 = sampleLutHex(lut, 0.05)
  const c1 = sampleLutHex(lut, 0.5)
  const c2 = sampleLutHex(lut, 0.95)

  const halo = ctx.createRadialGradient(0, 0, 10, 0, 0, 54)
  halo.addColorStop(0, sampleLutCss(lut, 0.5, 0.45))
  halo.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = halo
  ctx.beginPath()
  ctx.arc(0, 0, 54, 0, Math.PI * 2)
  ctx.fill()

  ctx.beginPath()
  ctx.roundRect(-36, -28, 72, 56, 16)
  const g = ctx.createLinearGradient(-36, -28, 36, 28)
  g.addColorStop(0, c0)
  g.addColorStop(0.5, c1)
  g.addColorStop(1, c2)
  strokeDieCutAndInk(ctx, g, 5.0, 11.0)

  ctx.font = '900 24px "Impact", "Arial Black", system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.lineWidth = 6
  ctx.strokeStyle = INK
  ctx.strokeText('GIF', 0, 1)
  ctx.fillStyle = '#ffffff'
  ctx.fillText('GIF', 0, 1)

  drawFourPointSparkle(ctx, -30, -24, 7, '#fff9c4', phase * 2.5)
  drawFourPointSparkle(ctx, 32, 22, 6, '#ffffff', -phase * 2.8)
}

/**
 * Draws any of the 8 handcrafted comic/arcade stickers (or holo fallback for `custom`)
 * centered at `(0, 0)` with base visual radius ~48 units, scaled by `scale`.
 */
export function drawComicSticker(
  ctx: CanvasRenderingContext2D,
  kind: StickerKind,
  scale: number,
  phase: number,
  lut: Uint8Array,
): void {
  ctx.save()
  ctx.scale(scale, scale)
  switch (kind) {
    case 'gg':
      drawGG(ctx, phase, lut)
      break
    case 'fire':
      drawFire(ctx, phase)
      break
    case 'love':
      drawLove(ctx, phase)
      break
    case 'star':
      drawStar(ctx, phase)
      break
    case 'popcorn':
      drawPopcorn(ctx, phase)
      break
    case 'hype':
      drawHype(ctx, phase)
      break
    case 'confetti':
      drawConfetti(ctx, phase)
      break
    case 'rip':
      drawRip(ctx, phase)
      break
    case 'custom':
      drawCustomHoloFallback(ctx, phase, lut)
      break
  }
  ctx.restore()
}

/** Crisp handcrafted SVG icons matching every comic sticker for the floating reaction dock. */
export const STICKER_DOCK_SVGS: Record<StickerKind, string> = {
  gg: `<svg viewBox="0 0 28 28" fill="none"><path d="M14 2L17 6.5L22.5 5L21.5 10.5L26 14L21.5 17.5L22.5 23L17 21.5L14 26L11 21.5L5.5 23L6.5 17.5L2 14L6.5 10.5L5.5 5L11 6.5Z" fill="#7a3cff" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/><text x="14" y="17.5" text-anchor="middle" font-family="Arial Black,Impact,sans-serif" font-weight="900" font-size="9.5" fill="#ffe84d" stroke="#120d1f" stroke-width="2" paint-order="stroke">GG</text></svg>`,
  fire: `<svg viewBox="0 0 28 28" fill="none"><path d="M14 25C7.8 25 5 20.5 6.8 14.5C7.6 11.8 9.6 10.4 10.6 11.4C10.4 7.5 12.8 4.4 14.8 3C16.2 6 16.8 8.6 16.4 10.6C18.2 9.2 19.6 8.4 20.2 8.2C23 12 22.8 25 14 25Z" fill="#ff5d24" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/><path d="M14 23C10.5 23 9.4 20 10.4 16.8C11.5 14 13.8 12.4 14.6 11.2C16.8 14 18.6 23 14 23Z" fill="#ffe854"/></svg>`,
  love: `<svg viewBox="0 0 28 28" fill="none"><path d="M14 24.2C6 19 3.6 13.4 5.4 8.8C7 5.1 11.6 4.8 14 8.4C16.4 4.8 21 5.1 22.6 8.8C24.4 13.4 22 19 14 24.2Z" fill="#ff3385" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/><path d="M8.6 11.5C8.4 9.5 10 8.5 11.6 9" stroke="#fff" stroke-width="1.9" stroke-linecap="round"/></svg>`,
  star: `<svg viewBox="0 0 28 28" fill="none"><path d="M14 3.2L17.2 9.9L24.5 10.9L19.1 16L20.5 23.3L14 19.8L7.5 23.3L8.9 16L3.5 10.9L10.8 9.9Z" fill="#ffd229" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/><circle cx="11.5" cy="11.5" r="1.4" fill="#fff"/></svg>`,
  popcorn: `<svg viewBox="0 0 28 28" fill="none"><circle cx="10" cy="9.5" r="3.6" fill="#ffe680" stroke="#120d1f" stroke-width="1.2"/><circle cx="14.5" cy="7.5" r="4" fill="#fff4bd" stroke="#120d1f" stroke-width="1.2"/><circle cx="18.6" cy="9.8" r="3.4" fill="#ffe066" stroke="#120d1f" stroke-width="1.2"/><path d="M7.2 12H20.8L18.8 24.5H9.2L7.2 12Z" fill="#fff5e4" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/><path d="M10.2 12.5H13L12.5 24H10.5Z M15.4 12.5H18L17.2 24H15.2Z" fill="#ff334b"/></svg>`,
  hype: `<svg viewBox="0 0 28 28" fill="none"><path d="M16.2 2.8L6.8 14.8H13.4L11.4 25.2L21.4 12.8H14.8Z" fill="#ffe933" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/><path d="M14.8 6.5L10.4 12.5" stroke="#26f0ff" stroke-width="1.8" stroke-linecap="round"/></svg>`,
  confetti: `<svg viewBox="0 0 28 28" fill="none"><path d="M5.5 22.8L11.2 9.4L18.8 17Z" fill="#ffd230" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/><path d="M15.5 10.5C17 7 20 6 23 6.5" stroke="#38e8ff" stroke-width="2" stroke-linecap="round"/><path d="M18.5 13.5C21 12 23 13 24.5 14.5" stroke="#ff46b8" stroke-width="2" stroke-linecap="round"/><circle cx="19.5" cy="9.5" r="1.7" fill="#ffe14d"/></svg>`,
  rip: `<svg viewBox="0 0 28 28" fill="none"><path d="M14 4.5C9.2 4.5 6.2 8 6.2 12.5C6.2 15.6 7.8 17.5 9.2 18.6L9.6 23H18.4L18.8 18.6C20.2 17.5 21.8 15.6 21.8 12.5C21.8 8 18.8 4.5 14 4.5Z" fill="#f4f0ff" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/><path d="M9.6 11.2L12.6 14.2M12.6 11.2L9.6 14.2" stroke="#38e8ff" stroke-width="2" stroke-linecap="round"/><path d="M15.4 11.2L18.4 14.2M18.4 11.2L15.4 14.2" stroke="#ff4699" stroke-width="2" stroke-linecap="round"/><path d="M12 19.5V22.5M14 19.5V22.5M16 19.5V22.5" stroke="#120d1f" stroke-width="1.5" stroke-linecap="round"/></svg>`,
  custom: `<svg viewBox="0 0 28 28" fill="none"><rect x="3.5" y="5.5" width="21" height="17" rx="4.5" fill="url(#ogbCustomGrad)" stroke="#fff" stroke-width="1.5"/><defs><linearGradient id="ogbCustomGrad" x1="3" y1="5" x2="25" y2="23"><stop stop-color="#ff3b7f"/><stop offset="1" stop-color="#38e8ff"/></linearGradient></defs><text x="14" y="17" text-anchor="middle" font-family="Arial Black,sans-serif" font-weight="900" font-size="8.5" fill="#fff">GIF</text></svg>`,
}

export const PHYSICS_ICONS: Record<PhysicsMode, string> = {
  fountain: `<svg viewBox="0 0 20 20" fill="none"><path d="M10 17V7M10 7C8 4.5 5 4.5 4 7.5M10 7C12 4.5 15 4.5 16 7.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="10" cy="4" r="1.5" fill="currentColor"/></svg>`,
  rain: `<svg viewBox="0 0 20 20" fill="none"><path d="M5 4V11M10 3V13M15 5V12" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="5" cy="15" r="1.3" fill="currentColor"/><circle cx="10" cy="16.5" r="1.3" fill="currentColor"/><circle cx="15" cy="15.5" r="1.3" fill="currentColor"/></svg>`,
  cannon: `<svg viewBox="0 0 20 20" fill="none"><path d="M3 15L11 7M11 7H6.5M11 7V11.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M14 5L17 4M15.5 9L18 9.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`,
  orbit: `<svg viewBox="0 0 20 20" fill="none"><ellipse cx="10" cy="10" rx="7.5" ry="3.8" transform="rotate(-24 10 10)" stroke="currentColor" stroke-width="1.7"/><circle cx="10" cy="10" r="2.2" fill="currentColor"/><circle cx="15.8" cy="7.2" r="1.4" fill="currentColor"/></svg>`,
}

export const SHIELD_ICON_SVG = `<svg viewBox="0 0 20 20" fill="none"><path d="M10 2.5L16.5 5.2V10.2C16.5 14 13.7 16.8 10 18C6.3 16.8 3.5 14 3.5 10.2V5.2L10 2.5Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path class="ogb-shield-slash" d="M6.8 6.8L13.2 13.2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`

export const BOLT_PILL_SVG = `<svg viewBox="0 0 20 20" fill="none"><path d="M11.6 2L4.8 11H9.8L8.4 18L15.4 9H10.4Z" fill="currentColor"/></svg>`
