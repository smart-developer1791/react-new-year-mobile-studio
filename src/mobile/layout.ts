import type { Motion } from './motion.ts'
import type { Bar, Project } from './types.ts'

export type Point = [x: number, y: number, z: number]
export type Arm = { pivot: Point; hang: Point; from: Point; to: Point }
export type Hanging = { from: Point; to: Point; yaw: number; size: number }
export type Layout = { hook: Point; arms: Arm[]; ornaments: Hanging[] }

function shift(point: Point, direction: Point, extent: number): Point {
  return [point[0] + direction[0] * extent, point[1] + direction[1] * extent, point[2] + direction[2] * extent]
}

const down: Point = [0, -1, 0]
const top: Point = [0, 58, 0]
const hook: Point = [0, 67, 0]

function arm(bar: Bar, pivot: Point, tilt: number, yaw: number): Arm {
  const c = Math.cos(tilt)
  const s = Math.sin(tilt)
  const u = Math.cos(yaw)
  const v = Math.sin(yaw)
  const axis: Point = [c * u, s, -c * v]
  const endDown: Point = [s * u, -c, -s * v]
  const hang = shift(pivot, endDown, bar.span * .24)
  const offset = bar.span * bar.pivot / 100
  return { pivot, hang, from: shift(hang, axis, -offset), to: shift(hang, axis, bar.span - offset) }
}

export function layout(project: Project, motion: Motion): Layout {
  const main = arm(project.bars.main, top, motion.roll[0].x, motion.yaw[0].x)
  const left = arm(project.bars.left, shift(main.from, down, 6), motion.roll[1].x, motion.yaw[1].x)
  const right = arm(project.bars.right, shift(main.to, down, 6), motion.roll[2].x, motion.yaw[2].x)
  const anchors = [left.from, left.to, right.from, right.to]
  const ornaments = project.ornaments.map((item, index): Hanging => {
    const x = motion.front[index].x
    const z = motion.side[index].x
    const direction: Point = [Math.sin(x), -Math.cos(x) * Math.cos(z), Math.cos(x) * Math.sin(z)]
    const armIndex = index < 2 ? 1 : 2
    const size = 4.2 * Math.cbrt(item.mass / 34)
    return { from: anchors[index], to: shift(anchors[index], direction, item.cord),
      size, yaw: motion.yaw[armIndex].x + index * .34 + x * .49 }
  })
  return { hook, arms: [main, left, right], ornaments }
}

