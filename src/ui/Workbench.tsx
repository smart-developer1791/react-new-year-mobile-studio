import { useEffect, useRef, useState } from 'react'
import { Download, Hand, Pause, Play, RotateCcw, Wind } from 'lucide-react'
import type { Project } from '../mobile/types.ts'
import type { mountMobileScene, SceneStatus } from '../render/stage.ts'
import { download } from '../studio/file.ts'

const activityLabels = { balanced: 'In balance', tilted: 'Settled at a tilt', swinging: 'In motion', paused: 'Paused' }

export function Workbench({ project }: { project: Project }) {
  const view = useRef<HTMLDivElement>(null)
  const scene = useRef<ReturnType<typeof mountMobileScene>>(null)
  const current = useRef(project)
  const direction = useRef(1)
  const [status, setStatus] = useState<SceneStatus>()
  const [paused, setPaused] = useState(false)
  const [loadingFrame, setLoadingFrame] = useState(false)
  const [sceneError, setSceneError] = useState(false)
  const [fileError, setFileError] = useState('')

  useEffect(() => {
    current.current = project
    scene.current?.update(project)
  }, [project])

  useEffect(() => {
    let disposed = false
    void import('../render/stage.ts').then(({ mountMobileScene }) => {
      if (!disposed && view.current) scene.current = mountMobileScene(view.current, current.current, setStatus)
    }).catch(() => { if (!disposed) setSceneError(true) })
    return () => {
      disposed = true
      scene.current?.destroy()
      scene.current = null
    }
  }, [])

  async function saveFrame() {
    if (!scene.current) return
    setLoadingFrame(true)
    setFileError('')
    try { download(await scene.current.snapshot(), 'kinetic-mobile.png') }
    catch { setFileError('The PNG could not be saved. Try again once the preview is visible.') }
    finally { setLoadingFrame(false) }
  }

  return <section className="workbench" aria-label="Mobile preview">
    <div className="view-frame">
      <div className="scene" ref={view} tabIndex={0} role="group" aria-label="Rotate the mobile with the arrow keys" />
      {status && <span className="scene-status" data-activity={status.activity}>
        <i aria-hidden="true" />{activityLabels[status.activity]}
      </span>}
      {sceneError && <p className="scene-message" role="alert">The preview could not be opened.</p>}
      {!status && !sceneError && <p className="scene-message" role="status">Preparing the mobile…</p>}
    </div>
    <div className="view-tools">
      <div className="button-group" role="group" aria-label="Preview motion">
        <button className="btn filled" type="button" disabled={!status || paused || project.gust === 0} onClick={() => {
          if (scene.current?.gust(direction.current)) direction.current *= -1
        }}><Wind size={17} aria-hidden="true" /> Send a gust</button>
        <button className="btn" type="button" disabled={!status} onClick={() => {
          scene.current?.pause(!paused)
          setPaused(!paused)
        }}>
          {paused ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
          {paused ? 'Resume' : 'Pause'}
        </button>
        <button className="btn" type="button" disabled={!status} onClick={() => {
          scene.current?.reset()
          direction.current = 1
        }}><RotateCcw size={16} aria-hidden="true" /> Reset view</button>
      </div>
      <button className="btn" type="button" disabled={!status || loadingFrame} onClick={() => void saveFrame()}>
        <Download size={16} aria-hidden="true" />{loadingFrame ? 'Saving…' : 'Frame PNG'}
      </button>
    </div>
    {fileError && <p className="view-error" role="alert">{fileError}</p>}
    <div className="view-caption">
      <span><Hand size={14} aria-hidden="true" /> Drag to rotate</span>
      {status?.renderer === 'canvas' && <span>2D preview</span>}
    </div>
  </section>
}
