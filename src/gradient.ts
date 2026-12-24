import type { Gradient } from '@mywallpaper/sdk'

export const GRADIENT_LUT_SIZE = 256

export const DEFAULT_GRADIENT: Gradient = {
  kind: 'linear',
  angle: 120,
  stops: [
    { at: 0, color: '#ff3b7f' },
    { at: 0.45, color: '#ff9e2c' },
    { at: 0.78, color: '#ffe14d' },
    { at: 1, color: '#38e8ff' },
  ],
}

interface ParsedStop {
  at: number
  r: number
  g: number
  b: number
  a: number
}

function clamp(v: number, lo: number, hi: number): number {
  return v <= lo ? lo : v >= hi ? hi : v
}

function parseHexRgba(value: unknown): [number, number, number, number] | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  const raw = trimmed.startsWith('#') ? trimmed.slice(1) : trimmed
  if (raw.length === 3 || raw.length === 4) {
    const r = parseInt(raw[0]!, 16)
    const g = parseInt(raw[1]!, 16)
    const b = parseInt(raw[2]!, 16)
    const a = raw.length === 4 ? parseInt(raw[3]!, 16) : 15
    if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b) || Number.isNaN(a)) return null
    return [(r * 17) / 255, (g * 17) / 255, (b * 17) / 255, (a * 17) / 255]
  }
  if (raw.length === 6 || raw.length === 8) {
    const r = parseInt(raw.slice(0, 2), 16)
    const g = parseInt(raw.slice(2, 4), 16)
    const b = parseInt(raw.slice(4, 6), 16)
    const a = raw.length === 8 ? parseInt(raw.slice(6, 8), 16) : 255
    if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b) || Number.isNaN(a)) return null
    return [r / 255, g / 255, b / 255, a / 255]
  }
  return null
}

export function normalizeGradient(raw: unknown): Gradient {
  if (!raw || typeof raw !== 'object') return DEFAULT_GRADIENT
  const rec = raw as Record<string, unknown>
  const kind = rec.kind === 'radial' ? 'radial' : 'linear'
  const rawAngle = typeof rec.angle === 'number' && Number.isFinite(rec.angle) ? rec.angle : 120
  const angle = ((rawAngle % 360) + 360) % 360
  const rawStops = Array.isArray(rec.stops) ? rec.stops : []

  const stops: Array<{ at: number; color: string }> = []
  for (const item of rawStops) {
    if (!item || typeof item !== 'object') continue
    const s = item as Record<string, unknown>
    const at = typeof s.at === 'number' && Number.isFinite(s.at) ? clamp(s.at, 0, 1) : null
    const color = typeof s.color === 'string' && parseHexRgba(s.color) !== null ? s.color : null
    if (at !== null && color !== null) {
      stops.push({ at, color })
    }
  }
  if (stops.length < 2) return DEFAULT_GRADIENT
  stops.sort((a, b) => a.at - b.at)
  return { kind, angle, stops }
}

export function rasterizeGradientLut(gradient: Gradient, out: Uint8Array): void {
  const parsed: ParsedStop[] = []
  for (const stop of gradient.stops) {
    const rgba = parseHexRgba(stop.color)
    if (!rgba) continue
    parsed.push({ at: clamp(stop.at, 0, 1), r: rgba[0], g: rgba[1], b: rgba[2], a: rgba[3] })
  }
  if (parsed.length === 0) {
    parsed.push({ at: 0, r: 1, g: 0.23, b: 0.5, a: 1 }, { at: 1, r: 0.22, g: 0.91, b: 1, a: 1 })
  } else if (parsed.length === 1) {
    const only = parsed[0]!
    parsed.push({ ...only, at: 1 })
  }
  parsed.sort((a, b) => a.at - b.at)

  const last = parsed.length - 1
  for (let i = 0; i < GRADIENT_LUT_SIZE; i++) {
    const t = i / (GRADIENT_LUT_SIZE - 1)
    let r: number
    let g: number
    let b: number
    let a: number

    if (t <= parsed[0]!.at) {
      const s = parsed[0]!
      r = s.r; g = s.g; b = s.b; a = s.a
    } else if (t >= parsed[last]!.at) {
      const s = parsed[last]!
      r = s.r; g = s.g; b = s.b; a = s.a
    } else {
      let k = 0
      while (k < last - 1 && parsed[k + 1]!.at < t) k++
      const s0 = parsed[k]!
      const s1 = parsed[k + 1]!
      const span = s1.at - s0.at
      const f = span > 1e-6 ? clamp((t - s0.at) / span, 0, 1) : 1
      r = s0.r + (s1.r - s0.r) * f
      g = s0.g + (s1.g - s0.g) * f
      b = s0.b + (s1.b - s0.b) * f
      a = s0.a + (s1.a - s0.a) * f
    }

    const o = i * 4
    out[o] = Math.round(clamp(r, 0, 1) * 255)
    out[o + 1] = Math.round(clamp(g, 0, 1) * 255)
    out[o + 2] = Math.round(clamp(b, 0, 1) * 255)
    out[o + 3] = Math.round(clamp(a, 0, 1) * 255)
  }
}

export function sampleLutCss(lut: Uint8Array, t: number, alphaScale = 1): string {
  const idx = Math.round(clamp(t, 0, 1) * (GRADIENT_LUT_SIZE - 1)) * 4
  const r = lut[idx]!
  const g = lut[idx + 1]!
  const b = lut[idx + 2]!
  const a = clamp((lut[idx + 3]! / 255) * alphaScale, 0, 1)
  return `rgba(${r},${g},${b},${a.toFixed(3)})`
}

export function sampleLutHex(lut: Uint8Array, t: number): string {
  const idx = Math.round(clamp(t, 0, 1) * (GRADIENT_LUT_SIZE - 1)) * 4
  const r = lut[idx]!.toString(16).padStart(2, '0')
  const g = lut[idx + 1]!.toString(16).padStart(2, '0')
  const b = lut[idx + 2]!.toString(16).padStart(2, '0')
  return `#${r}${g}${b}`
}

export function gradientToCss(gradient: Gradient): string {
  const stops = gradient.stops
    .map((s) => `${s.color} ${Math.round(clamp(s.at, 0, 1) * 100)}%`)
    .join(', ')
  if (gradient.kind === 'radial') {
    return `radial-gradient(circle, ${stops})`
  }
  return `linear-gradient(${Math.round(gradient.angle)}deg, ${stops})`
}
