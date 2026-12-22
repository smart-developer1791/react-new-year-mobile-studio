import type { Layout, Point } from '../mobile/layout.ts'

export const defaultCamera = { orbit: .12, elevation: .14 }
export type Camera = typeof defaultCamera
export type Framing = Camera & { centerY: number; height: number }

export function fitMobile(layout: Layout, aspect: number, camera: Camera): Framing {
  const horizontal = Math.cos(camera.orbit)
  const depth = Math.sin(camera.orbit)
  const up = Math.cos(camera.elevation)
  const forward = Math.sin(camera.elevation)
  let min = Infinity
  let max = -Infinity
  let side = 0

  function include([x, y, z]: Point, radius: number) {
    side = Math.max(side, Math.abs(x * horizontal - z * depth) + radius)
    const v = y * up - (x * depth + z * horizontal) * forward
    min = Math.min(min, v - radius)
    max = Math.max(max, v + radius)
  }

  include(layout.hook, 2.4)
  for (const arm of layout.arms) {
    include(arm.from, .55)
    include(arm.to, .55)
  }
  for (const hanging of layout.ornaments) {
    const [x, y, z] = hanging.to
    include([x, y - hanging.size, z], hanging.size * 1.18)
  }
  return {
    ...camera,
    centerY: (max + min) / (2 * up),
    height: Math.max(max - min + 13, (side + 9) * 2 / aspect),
  }
}

export function projectPoint(point: Point, camera: Framing, unit: number, width: number, height: number) {
  const [x, y, z] = point
  const cos = Math.cos(camera.orbit)
  const sin = Math.sin(camera.orbit)
  const above = Math.cos(camera.elevation)
  const away = Math.sin(camera.elevation)
  return {
    x: width / 2 + (x * cos - z * sin) * unit,
    y: height / 2 - ((y - camera.centerY) * above - (x * sin + z * cos) * away) * unit,
  }
}
