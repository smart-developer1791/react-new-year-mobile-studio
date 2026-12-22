export type BarKey = 'main' | 'left' | 'right'
export type OrnamentKind = 'star' | 'flake' | 'bauble' | 'bell'
export type Bar = { span: number; pivot: number }
export type Ornament = { kind: OrnamentKind; color: string; mass: number; cord: number }
export type Project = {
  title: string
  bars: Record<BarKey, Bar>
  ornaments: [Ornament, Ornament, Ornament, Ornament]
  metal: string
  gust: number
  damping: number
  visitorWind: boolean
}

export const barKeys: readonly BarKey[] = ['main', 'left', 'right']
export const barNames: Record<BarKey, string> = { main: 'Top arm', left: 'Left arm', right: 'Right arm' }
export const ornamentNames: Record<OrnamentKind, string> = { star: 'Faceted star', flake: 'Crystal flake', bauble: 'Glass bauble', bell: 'Bell' }
export const positions = ['Left outside', 'Left inside', 'Right inside', 'Right outside']
export const limits = {
  mainSpan: { min: 28, max: 46, step: 1 },
  span: { min: 14, max: 26, step: 1 },
  pivot: { min: 10, max: 90, step: .01 },
  mass: { min: 14, max: 66, step: 1 },
  cord: { min: 9, max: 23, step: 1 },
  gust: { min: 0, max: 100, step: 1 },
  damping: { min: .55, max: 2.8, step: .05 },
}
