import { layout } from '../mobile/layout.ts'
import { clamp } from '../mobile/model.ts'
import { nearRest, nudge, snap, step, still } from '../mobile/motion.ts'
import type { Project } from '../mobile/types.ts'
import { defaultCamera, fitMobile, type Framing } from './camera.ts'
import { createCanvasRenderer } from './canvas.ts'
import { createWebgl, type Renderer } from './webgl.ts'

type Activity = 'balanced' | 'tilted' | 'swinging' | 'paused'
export type SceneStatus = { activity: Activity; renderer: Renderer['mode'] }

export function mountMobileScene(host: HTMLElement, initial: Project, report: (status: SceneStatus) => void = () => {}) {
  const events = new AbortController()
  const listen = { signal: events.signal }
  const motion = still(initial)
  const camera = { ...defaultCamera }
  let rest = still(initial)
  let reference = layout(initial, rest)
  let framing: Framing | undefined
  let project = initial
  let renderer: Renderer
  let paused = false
  let visible = true
  let dirty = true
  let frame = 0
  let previousTime = 0
  let elapsed = 0
  let width = 0
  let height = 0
  let ratio = 1
  let lastStatus: SceneStatus | undefined
  let drag: { pointer: number; x: number; y: number } | undefined

  function createRenderer(useWebgl: boolean): Renderer {
    const canvas = document.createElement('canvas')
    canvas.className = 'mobile-canvas'
    canvas.setAttribute('role', 'img')
    canvas.setAttribute('aria-label', 'Hanging mobile with four ornaments')
    if (useWebgl) {
      try {
        const context = canvas.getContext('webgl2', { antialias: true, preserveDrawingBuffer: true, alpha: false })
        if (context) {
          const webgl = createWebgl(canvas, context)
          canvas.addEventListener('webglcontextlost', handleContextLoss, listen)
          return webgl
        }
      } catch {
        // A fresh canvas can still render the same linkage in 2D.
      }
    }
    const fallback = canvas.cloneNode() as HTMLCanvasElement
    return createCanvasRenderer(fallback)
  }

  function handleContextLoss(event: Event) {
    event.preventDefault()
    if (renderer.mode !== 'webgl' || events.signal.aborted) return
    const lost = renderer
    renderer = createRenderer(false)
    lost.dispose()
    showRenderer()
    resize(true)
  }

  function showRenderer() {
    renderer.canvas.dataset.renderer = renderer.mode
    renderer.update(project)
    host.replaceChildren(renderer.canvas)
  }

  function resize(force = false) {
    const newWidth = host.clientWidth
    const newHeight = host.clientHeight
    const newRatio = Math.min(window.devicePixelRatio || 1, 1.65, Math.sqrt(2_000_000 / Math.max(1, newWidth * newHeight)))
    if (!force && width === newWidth && height === newHeight && ratio === newRatio) return
    width = newWidth
    height = newHeight
    ratio = newRatio
    if (width > 0 && height > 0) renderer.setSize(width, height, ratio)
    redraw()
  }

  function draw() {
    framing ??= fitMobile(reference, renderer.canvas.width / renderer.canvas.height, camera)
    renderer.draw(layout(project, motion), project, framing)
    renderer.canvas.dataset.ready = 'true'
  }

  function wake() {
    if (frame || !visible || document.hidden || !width || !height) return
    frame = requestAnimationFrame(tick)
  }

  function redraw() {
    framing = undefined
    dirty = true
    wake()
  }

  function suspend() {
    cancelAnimationFrame(frame)
    frame = previousTime = elapsed = 0
  }

  function tick(time: number) {
    frame = 0
    const running = !paused && !nearRest(motion, rest)
    if (running) {
      elapsed += previousTime ? Math.min((time - previousTime) / 1000, .06) : 0
      previousTime = time
      const interval = 1 / 120
      while (elapsed >= interval) {
        step(motion, rest, project, interval)
        elapsed -= interval
      }
      if (nearRest(motion, rest)) snap(motion, rest)
      dirty = true
    }
    if (dirty) draw()
    dirty = false
    const moving = running && !nearRest(motion, rest)
    const activity: Activity = paused ? 'paused' : moving ? 'swinging'
      : rest.roll.some(item => Math.abs(item.x) > .008) ? 'tilted' : 'balanced'
    if (lastStatus?.activity !== activity || lastStatus.renderer !== renderer.mode) {
      lastStatus = { activity, renderer: renderer.mode }
      report(lastStatus)
    }
    if (moving) wake()
    else previousTime = elapsed = 0
  }

  renderer = createRenderer(true)
  showRenderer()
  resize()

  const sizeObserver = new ResizeObserver(() => resize())
  sizeObserver.observe(host)
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible) wake()
    else suspend()
  })
  visibility.observe(host)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) suspend()
    else wake()
  }, listen)

  function orbit(x: number, y: number) {
    camera.orbit = clamp(camera.orbit + x, -Math.PI * .48, Math.PI * .48)
    camera.elevation = clamp(camera.elevation + y, -.53, .62)
    redraw()
  }

  host.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !event.isPrimary) return
    drag = { pointer: event.pointerId, x: event.clientX, y: event.clientY }
    host.setPointerCapture(event.pointerId)
    host.dataset.dragging = 'true'
  }, listen)
  host.addEventListener('pointermove', event => {
    if (!drag || drag.pointer !== event.pointerId) return
    orbit((event.clientX - drag.x) * .009, (event.clientY - drag.y) * .006)
    drag.x = event.clientX
    drag.y = event.clientY
  }, listen)
  host.addEventListener('lostpointercapture', () => {
    drag = undefined
    delete host.dataset.dragging
  }, listen)
  host.addEventListener('keydown', event => {
    const x = event.key === 'ArrowRight' ? .12 : event.key === 'ArrowLeft' ? -.12 : 0
    const y = event.key === 'ArrowDown' ? .1 : event.key === 'ArrowUp' ? -.1 : 0
    if (!x && !y) return
    event.preventDefault()
    orbit(x, y)
  }, listen)

  return {
    update(next: Project) {
      if (project === next) return
      const nextRest = still(next)
      const changesBalance = nextRest.roll.some((item, index) => item.x !== rest.roll[index].x)
      project = next
      rest = nextRest
      reference = layout(next, rest)
      if (paused || nearRest(motion, rest) || (changesBalance && matchMedia('(prefers-reduced-motion: reduce)').matches)) snap(motion, rest)
      renderer.update(project)
      redraw()
    },
    gust(side = 1) {
      if (paused || !project.gust) return false
      nudge(motion, project.gust, side)
      wake()
      return true
    },
    pause(value: boolean) {
      paused = value
      previousTime = elapsed = 0
      redraw()
    },
    reset() {
      snap(motion, rest)
      Object.assign(camera, defaultCamera)
      redraw()
    },
    async snapshot() {
      if (!width || !height) throw new Error('The preview is still loading.')
      const scale = 1440 / Math.max(width, height)
      try {
        renderer.setSize(Math.round(width * scale), Math.round(height * scale), 1)
        framing = undefined
        draw()
        return new Promise<Blob>((resolve, reject) => {
          renderer.canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('The frame could not be exported.')), 'image/png')
        })
      } finally {
        renderer.setSize(width, height, ratio)
        redraw()
      }
    },
    destroy() {
      suspend()
      events.abort()
      sizeObserver.disconnect()
      visibility.disconnect()
      renderer.dispose()
      renderer.canvas.remove()
    },
  }
}
