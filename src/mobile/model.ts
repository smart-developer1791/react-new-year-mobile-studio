import { balance } from './balance.ts'
import { barKeys, limits, ornamentNames, type Bar, type Ornament, type Project } from './types.ts'

export const presets = { solstice: 'Solstice Brass', cranberry: 'Cranberry Wish', frost: 'Frost & Silver' }
export type Preset = keyof typeof presets

export function presetProject(preset: Preset = 'solstice'): Project {
  const project: Project = {
    title: presets[preset],
    bars: { main: { span: 36, pivot: 50 }, left: { span: 21, pivot: 50 }, right: { span: 19, pivot: 50 } },
    ornaments: [
      { kind: 'star', color: '#f0b968', mass: 38, cord: 14 },
      { kind: 'bauble', color: '#ae3b4e', mass: 30, cord: 18 },
      { kind: 'flake', color: '#a2ddd9', mass: 27, cord: 12 },
      { kind: 'bell', color: '#dfb76d', mass: 34, cord: 19 },
    ],
    metal: '#c19c60',
    gust: 66,
    damping: 1.15,
    visitorWind: true,
  }
  if (preset === 'cranberry') {
    project.ornaments = [
      { kind: 'bauble', color: '#b52849', mass: 47, cord: 12 },
      { kind: 'bell', color: '#e9b579', mass: 28, cord: 16 },
      { kind: 'star', color: '#efcc91', mass: 34, cord: 13 },
      { kind: 'bauble', color: '#7d2c50', mass: 44, cord: 19 },
    ]
    project.bars.main.span = 34
    project.metal = '#d1a878'
  } else if (preset === 'frost') {
    project.ornaments = [
      { kind: 'flake', color: '#c6e7ef', mass: 29, cord: 16 },
      { kind: 'star', color: '#91badc', mass: 31, cord: 19 },
      { kind: 'bauble', color: '#407b9a', mass: 42, cord: 11 },
      { kind: 'flake', color: '#cae7e2', mass: 34, cord: 19 },
    ]
    project.bars.main.span = 40
    project.gust = 48
    project.damping = 1.55
    project.metal = '#9db9ca'
  }
  return balance(project)
}

export function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value))
}

function number(value: unknown, bounds: { min: number; max: number; step: number }, fallback: number) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback
  const snapped = Math.round((clamp(value, bounds.min, bounds.max) - bounds.min) / bounds.step) * bounds.step + bounds.min
  return Number(snapped.toFixed(2))
}

function object(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object' ? value as Record<string, unknown> : {}
}

function hex(value: unknown, fallback: string) {
  return typeof value === 'string' && /^#[\da-f]{6}$/i.test(value) ? value.toLowerCase() : fallback
}

export function normalize(value: unknown): Project {
  const input = object(value)
  const base = presetProject()
  const bars = { ...base.bars }
  const supplied = object(input.bars)
  for (const key of barKeys) {
    const item = object(supplied[key])
    const bar: Bar = {
      span: number(item.span, key === 'main' ? limits.mainSpan : limits.span, base.bars[key].span),
      pivot: number(item.pivot, limits.pivot, base.bars[key].pivot),
    }
    bars[key] = bar
  }
  const raw = Array.isArray(input.ornaments) ? input.ornaments : []
  const ornaments = base.ornaments.map((sample, index): Ornament => {
    const item = object(raw[index])
    return {
      kind: typeof item.kind === 'string' && Object.hasOwn(ornamentNames, item.kind) ? item.kind as Ornament['kind'] : sample.kind,
      color: hex(item.color, sample.color),
      mass: number(item.mass, limits.mass, sample.mass),
      cord: number(item.cord, limits.cord, sample.cord),
    }
  }) as Project['ornaments']
  const title = typeof input.title === 'string' ? Array.from(input.title.replace(/\s+/gu, ' ').trim()).slice(0, 52).join('') : ''
  return {
    title: title || base.title, bars, ornaments,
    metal: hex(input.metal, base.metal),
    gust: number(input.gust, limits.gust, base.gust),
    damping: number(input.damping, limits.damping, base.damping),
    visitorWind: input.visitorWind !== false,
  }
}
