import { loads } from './balance.ts'
import { barKeys, type Project } from './types.ts'

export type Swing = { x: number; v: number }
export type Motion = { roll: Swing[]; yaw: Swing[]; front: Swing[]; side: Swing[] }

const restYaw = [.025, -.39, .46]
const swing = (x = 0): Swing => ({ x, v: 0 })

export function still(project: Project): Motion {
  const target = loads(project)
  return {
    roll: barKeys.map(key => swing(target[key].tilt)),
    yaw: restYaw.map(swing),
    front: Array.from({ length: 4 }, () => swing()),
    side: Array.from({ length: 4 }, () => swing()),
  }
}

function impulse(item: Swing, force: number, limit: number) {
  item.v = Math.max(-limit, Math.min(limit, item.v + force))
}

export function nudge(motion: Motion, power: number, side = 1) {
  const strength = power / 100 * side
  for (const [index, item] of motion.roll.entries()) impulse(item, (.87 + index * .22) * strength * (index === 2 ? -1 : 1), 2)
  for (const [index, item] of motion.yaw.entries()) impulse(item, (.91 + index * .4) * strength, 2.7)
  for (const [index, item] of motion.front.entries()) impulse(item, (3.3 - index * .33) * strength, 4.4)
  for (const [index, item] of motion.side.entries()) impulse(item, (index % 2 ? -.91 : 1.7) * strength, 2.7)
}

export function snap(motion: Motion, rest: Motion) {
  for (const key of ['roll', 'yaw', 'front', 'side'] as const) {
    for (const [index, item] of motion[key].entries()) {
      item.x = rest[key][index].x
      item.v = 0
    }
  }
}

export function nearRest(motion: Motion, rest: Motion) {
  return (['roll', 'yaw', 'front', 'side'] as const).every(name =>
    motion[name].every((item, index) => Math.abs(item.x - rest[name][index].x) < .005 && Math.abs(item.v) < .017))
}

function integrate(swing: Swing, target: number, frequency2: number, damping: number, dt: number) {
  swing.v += (Math.sin(target - swing.x) * frequency2 - damping * swing.v) * dt
  swing.x += swing.v * dt
}

export function step(motion: Motion, rest: Motion, project: Project, dt: number) {
  for (const [index, item] of motion.roll.entries()) {
    integrate(item, rest.roll[index].x, 13 + index * 3, project.damping * 1.35, dt)
    integrate(motion.yaw[index], rest.yaw[index].x, 5 + index, project.damping * 1.15, dt)
  }
  for (const [index, ornament] of project.ornaments.entries()) {
    const gravity = 9.80665 / (ornament.cord / 100)
    integrate(motion.front[index], 0, gravity, project.damping * 1.63, dt)
    integrate(motion.side[index], 0, gravity, project.damping * 1.81, dt)
  }
}
