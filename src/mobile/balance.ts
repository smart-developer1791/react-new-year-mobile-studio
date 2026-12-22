import { barKeys, limits, type Bar, type Project } from './types.ts'

const gravityMilli = 9.80665 / 100
const hangerMass = 3.2

export function armLoads(bar: Bar, left: number, right: number) {
  const rod = bar.span * .62
  const mass = left + right + rod
  const center = (right + rod * .5) / mass
  const point = bar.pivot / 100
  const drop = bar.span * .24
  const leftMoment = gravityMilli * bar.span * (left * point + rod * Math.max(0, point - .5))
  const rightMoment = gravityMilli * bar.span * (right * (1 - point) + rod * Math.max(0, .5 - point))
  return {
    left, right, rod,
    mass: mass + hangerMass,
    center: center * 100,
    drop,
    leftMoment,
    rightMoment,
    torque: rightMoment - leftMoment,
    tilt: Math.atan2((point - center) * bar.span, drop),
  }
}

export function loads(project: Project) {
  const [a, b, c, d] = project.ornaments
  const left = armLoads(project.bars.left, a.mass, b.mass)
  const right = armLoads(project.bars.right, c.mass, d.mass)
  return { main: armLoads(project.bars.main, left.mass, right.mass), left, right }
}

export function balance(project: Project) {
  const targets = loads(project)
  const bars = { ...project.bars }
  for (const key of barKeys) {
    const target = targets[key].center
    bars[key] = { ...bars[key], pivot: Number(Math.max(limits.pivot.min, Math.min(limits.pivot.max, target)).toFixed(2)) }
  }
  return { ...project, bars }
}

