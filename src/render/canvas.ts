import type { Layout, Point } from '../mobile/layout.ts'
import type { OrnamentKind, Project } from '../mobile/types.ts'
import { projectPoint, type Framing } from './camera.ts'

function star(ctx: CanvasRenderingContext2D, radius: number) {
  ctx.beginPath()
  for (let index = 0; index < 10; index++) {
    const angle = -Math.PI / 2 + index * Math.PI / 5
    const r = radius * (index % 2 ? .45 : 1)
    if (index === 0) ctx.moveTo(Math.cos(angle) * r, Math.sin(angle) * r)
    else ctx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r)
  }
  ctx.closePath()
}

function pendant(ctx: CanvasRenderingContext2D, kind: OrnamentKind, radius: number, color: string) {
  const gradient = ctx.createLinearGradient(-radius, -radius, radius, radius)
  gradient.addColorStop(0, '#fff0d5')
  gradient.addColorStop(.42, color)
  gradient.addColorStop(1, '#203635')
  ctx.fillStyle = gradient
  ctx.strokeStyle = color
  ctx.lineWidth = Math.max(1, radius * .075)
  ctx.beginPath()
  ctx.arc(0, radius * .06, radius * .15, 0, Math.PI * 2)
  ctx.stroke()
  ctx.translate(0, radius * 1.17)
  if (kind === 'star') { star(ctx, radius); ctx.fill(); return }
  if (kind === 'flake') {
    for (let index = 0; index < 6; index++) {
      ctx.rotate(Math.PI / 3)
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(0, -radius)
      for (const distance of [.42, .65]) {
        ctx.moveTo(0, -radius * distance)
        ctx.lineTo(radius * .22, -radius * (distance + .24))
        ctx.moveTo(0, -radius * distance)
        ctx.lineTo(-radius * .22, -radius * (distance + .24))
      }
      ctx.stroke()
    }
    return
  }
  ctx.beginPath()
  if (kind === 'bauble') ctx.arc(0, 0, radius * .91, 0, Math.PI * 2)
  else {
    ctx.moveTo(0, -radius)
    ctx.bezierCurveTo(radius * .65, -radius, radius * .45, .2 * radius, radius, .7 * radius)
    ctx.quadraticCurveTo(0, radius, -radius, .7 * radius)
    ctx.bezierCurveTo(-radius * .45, .2 * radius, -radius * .65, -radius, 0, -radius)
  }
  ctx.fill()
}

export function createCanvasRenderer(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('2d', { alpha: false })
  if (!context) throw new Error('The mobile preview could not be created.')
  const ctx = context
  return {
    mode: 'canvas' as const,
    canvas,
    setSize(width: number, height: number, ratio: number) {
      canvas.width = Math.round(width * ratio)
      canvas.height = Math.round(height * ratio)
    },
    update(_project: Project) {},
    draw(layout: Layout, project: Project, camera: Framing) {
      const { width, height } = canvas
      const radius = Math.max(width, height)
      const glow = ctx.createRadialGradient(width * .46, height * .37, 0, width * .51, height * .55, radius * .65)
      glow.addColorStop(0, '#304e40')
      glow.addColorStop(1, '#0f201e')
      ctx.fillStyle = glow
      ctx.fillRect(0, 0, width, height)
      const unit = height / camera.height
      const convert = (point: Point) => projectPoint(point, camera, unit, width, height)
      function line(from: Point, to: Point, size: number, color: string) {
        const a = convert(from)
        const b = convert(to)
        ctx.beginPath()
        ctx.moveTo(a.x, a.y)
        ctx.lineTo(b.x, b.y)
        ctx.lineWidth = size * unit
        ctx.strokeStyle = color
        ctx.stroke()
      }
      function ring(point: Point, radius: number) {
        const { x, y } = convert(point)
        ctx.beginPath()
        ctx.arc(x, y, radius * unit, 0, Math.PI * 2)
        ctx.strokeStyle = '#dac38b'
        ctx.lineWidth = Math.max(1, .14 * unit)
        ctx.stroke()
      }
      ctx.lineCap = 'round'
      const [top, left, right] = layout.arms
      ring([layout.hook[0], layout.hook[1] + .93, layout.hook[2]], 1.1)
      line(layout.hook, top.pivot, .21, '#bac0a9')
      line(top.from, left.pivot, .19, '#bac0a9')
      line(top.to, right.pivot, .19, '#bac0a9')
      for (const arm of layout.arms) {
        line(arm.pivot, arm.hang, .18, '#e6dcb1')
        line(arm.from, arm.to, .96, project.metal)
        ring(arm.pivot, .93)
      }
      for (const [index, item] of layout.ornaments.entries()) {
        line(item.from, item.to, .24, '#bac0a9')
        const end = convert(item.to)
        ctx.save()
        ctx.translate(end.x, end.y)
        pendant(ctx, project.ornaments[index].kind, item.size * unit, project.ornaments[index].color)
        ctx.restore()
      }
    },
    dispose() {},
  }
}
