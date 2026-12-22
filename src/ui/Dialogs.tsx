import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Copy, FileDown, Upload, X } from 'lucide-react'
import type { Project } from '../mobile/types.ts'
import { normalize } from '../mobile/model.ts'
import { scriptFile } from '../runtime/integration.ts'
import { embedSnippet, makeScript, scriptPath, targetId, testPage } from '../studio/export.ts'
import { downloadText } from '../studio/file.ts'
import { packProject, unpackProject } from '../studio/project.ts'

type Props = { project: Project; close: () => void }

function Dialog({ title, children, close, wide }: {
  title: string; children: ReactNode; close: () => void; wide?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const label = useId()
  useEffect(() => { ref.current?.showModal() }, [])
  return <dialog ref={ref} aria-labelledby={label} className={wide ? 'dialog wide' : 'dialog'} onCancel={close}>
    <header className="dialog-heading">
      <h2 id={label}>{title}</h2>
      <button className="btn icon-btn" type="button" aria-label="Close dialog" onClick={close}><X size={21} aria-hidden="true" /></button>
    </header>
    {children}
  </dialog>
}

export function ProjectDialog({ project, close, load, change }: Props & { load: (project: Project) => void; change: (project: Project) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [error, setError] = useState('')
  const [title, setTitle] = useState(project.title)
  return <Dialog title="Project" close={close}>
    <div className="dialog-body">
      <label className="field">Design name
        <input value={title} maxLength={52} onChange={event => setTitle(event.currentTarget.value)}
          onKeyDown={event => { if (event.key === 'Enter') event.currentTarget.blur() }}
          onBlur={() => {
            const next = normalize({ ...project, title })
            setTitle(next.title)
            if (next.title !== project.title) change(next)
          }} />
      </label>
      <div className="toolbar">
        <button type="button" className="btn filled"
          onClick={() => downloadText(packProject(project), 'application/json', 'kinetic-mobile.design.json')}>
          <FileDown size={17} aria-hidden="true" /> Download design JSON
        </button>
        <button type="button" className="btn" onClick={() => input.current?.click()}><Upload size={17} aria-hidden="true" /> Open JSON</button>
      </div>
      <input ref={input} type="file" accept=".json,application/json" hidden aria-label="Open project JSON"
        onChange={async event => {
          const file = event.currentTarget.files?.[0]
          event.currentTarget.value = ''
          if (!file) return
          try {
            if (file.size > 200_000) throw new Error('Choose a project JSON file under 200 kB.')
            load(unpackProject(await file.text()))
            close()
          } catch (problem) {
            setError(problem instanceof SyntaxError ? 'The file could not be read as JSON.' :
              problem instanceof Error ? problem.message : 'The project could not be opened.')
          }
        }} />
      {error && <p className="notice" role="alert">{error}</p>}
    </div>
  </Dialog>
}

export function ExportDialog({ project, close }: Props) {
  const [path, setPath] = useState(scriptPath)
  const [id, setId] = useState(targetId)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const field = useRef<HTMLTextAreaElement>(null)
  let snippet = ''
  let issue = ''
  try { snippet = embedSnippet(path, id) } catch (problem) { issue = (problem as Error).message }
  return <Dialog title="Export widget" close={close}>
    <div className="dialog-body">
      <p>Upload the JavaScript file to your site and add this snippet where the mobile should appear.</p>
      <label className="field">Script path or URL
        <input spellCheck={false} value={path} onChange={event => { setPath(event.currentTarget.value); setStatus('') }} />
      </label>
      <label className="field">Element ID
        <input spellCheck={false} value={id} onChange={event => { setId(event.currentTarget.value); setStatus('') }} />
      </label>
      <label className="field">Embed code
        <textarea className="code" ref={field} rows={4} readOnly value={snippet} />
      </label>
      <div className="toolbar">
        <button type="button" className="btn filled" disabled={busy} onClick={async () => {
          setBusy(true)
          setError('')
          try { downloadText(await makeScript(project), 'text/javascript', scriptFile) }
          catch (problem) { setError((problem as Error).message) }
          finally { setBusy(false) }
        }}><FileDown size={17} aria-hidden="true" /> {busy ? 'Preparing…' : 'Download JS'}</button>
        <button type="button" className="btn" disabled={!snippet} onClick={async () => {
          try {
            await navigator.clipboard.writeText(snippet)
            setStatus('Embed code copied.')
          } catch {
            field.current?.focus()
            field.current?.select()
            setStatus('Embed code selected for copying.')
          }
        }}><Copy size={17} aria-hidden="true" /> Copy embed code</button>
      </div>
      {(issue || error) && <p className="notice" role="alert">{issue || error}</p>}
      {status && <p role="status">{status}</p>}
    </div>
  </Dialog>
}

export function TestDialog({ project, close }: Props) {
  const [script, setScript] = useState('')
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    void makeScript(project).then(source => {
      if (active) setScript(source)
    }).catch(problem => {
      if (active) setError(problem.message)
    })
    return () => { active = false }
  }, [project])

  return <Dialog title="Test on a plain HTML page" close={close} wide>
    <div className="dialog-body">
      <div className="test-tools">
        <p>Send a gust, try the host control, or test a narrow container.</p>
        <button type="button" className="btn" disabled={!script}
          onClick={() => downloadText(testPage(script), 'text/html', 'kinetic-mobile-test.html')}>
          <FileDown size={17} aria-hidden="true" /> Download test HTML
        </button>
      </div>
      {error && <p className="notice" role="alert">{error}</p>}
      {!error && !script && <p role="status">Preparing the test page…</p>}
      {script && <iframe className="test-frame" title="Standalone kinetic mobile test" sandbox="allow-scripts allow-downloads" srcDoc={testPage(script)} />}
    </div>
  </Dialog>
}

