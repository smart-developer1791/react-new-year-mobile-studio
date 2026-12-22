import { normalize } from '../mobile/model.ts'
import { balanceSheet } from '../mobile/sheet.ts'
import { mountMobileScene } from '../render/stage.ts'
import { download, downloadText } from '../studio/file.ts'
import widgetCSS from './widget.css?inline'

export function mountMobile(host: HTMLElement, config: unknown, nonce?: string) {
  const project = normalize(config)
  const root = host.attachShadow({ mode: 'open' })
  const events = new AbortController()
  const listen = { signal: events.signal }
  const style = document.createElement('style')
  style.textContent = widgetCSS
  if (nonce) style.nonce = nonce

  const card = document.createElement('figure')
  const preview = document.createElement('div')
  preview.className = 'view'
  preview.tabIndex = 0
  preview.setAttribute('role', 'group')
  preview.setAttribute('aria-label', 'Rotate the mobile with the arrow keys')
  const caption = document.createElement('figcaption')
  const title = document.createElement('strong')
  title.textContent = project.title
  const controls = document.createElement('div')
  controls.className = 'actions'
  const status = document.createElement('p')
  status.setAttribute('role', 'status')
  status.hidden = true
  caption.append(title, controls)
  card.append(preview, caption, status)
  root.append(style, card)

  let scene: ReturnType<typeof mountMobileScene> | undefined
  try {
    scene = mountMobileScene(preview, project)
  } catch {
    const message = document.createElement('p')
    message.className = 'empty'
    message.textContent = 'The preview could not be opened.'
    preview.append(message)
  }

  function button(label: string, action: () => void) {
    const control = document.createElement('button')
    control.type = 'button'
    control.textContent = label
    control.addEventListener('click', action, listen)
    controls.append(control)
    return control
  }

  function emit(action: string, detail: Record<string, unknown>) {
    host.dispatchEvent(new CustomEvent('new-year-mobile:' + action, {
      detail: { title: project.title, ...detail }, bubbles: true, composed: true,
    }))
  }

  if (scene && project.visitorWind && project.gust) {
    let direction = 1
    button('Send a gust', () => {
      if (!scene?.gust(direction)) return
      emit('gust', { strength: project.gust, direction: direction > 0 ? 'right' : 'left' })
      direction *= -1
    })
    button('Reset', () => scene?.reset())
  }
  if (scene) {
    const frame = button('Save PNG', () => {
      if (!scene) return
      frame.disabled = true
      status.hidden = true
      void scene.snapshot().then(blob => {
        if (events.signal.aborted) return
        download(blob, 'kinetic-mobile.png')
        emit('export', { format: 'png' })
      }).catch(() => {
        status.textContent = 'The frame could not be downloaded.'
        status.hidden = false
      }).finally(() => { frame.disabled = false })
    })
  }
  button('Balance SVG', () => {
    downloadText(balanceSheet(project), 'image/svg+xml', 'kinetic-mobile-balance.svg')
    emit('export', { format: 'svg' })
  })

  return { destroy() { events.abort(); scene?.destroy(); card.remove() } }
}
