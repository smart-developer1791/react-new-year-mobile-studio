import { useEffect, useRef, useState } from 'react'
import { ArrowDownToLine, ArrowUpRight, Boxes, FolderOpen, Redo2, Undo2 } from 'lucide-react'
import { presets, presetProject, type Preset } from './mobile/model.ts'
import type { Project } from './mobile/types.ts'
import { commit, history, redo, undo } from './studio/history.ts'
import { restoreProject, saveProject } from './studio/project.ts'
import { Controls, type Change } from './ui/Controls.tsx'
import { ExportDialog, ProjectDialog, TestDialog } from './ui/Dialogs.tsx'
import { Workbench } from './ui/Workbench.tsx'

export default function App() {
  const [state, setState] = useState(() => history(restoreProject()))
  const [dialog, setDialog] = useState<'project' | 'test' | 'export'>()
  const historyGroup = useRef<{ field: string; time: number }>(null)
  const project = state.present
  useEffect(() => { saveProject(project) }, [project])
  const change: Change = (next, field) => {
    const time = performance.now()
    const previous = historyGroup.current
    const merge = field && field === previous?.field && time - previous.time < 700
    historyGroup.current = field ? { field, time } : null
    setState(current => merge ? { ...current, present: next, future: [] } : commit(current, next))
  }
  function travel(action: 'undo' | 'redo') {
    historyGroup.current = null
    setState(action === 'undo' ? undo : redo)
  }
  function applyPreset(name: string) {
    if (Object.hasOwn(presets, name)) change(presetProject(name as Preset))
  }

  const close = () => setDialog(undefined)
  return <>
    <header className="masthead">
      <div className="masthead-inner">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true"><i /><i /><i /></div>
          <span>New Year Kinetic Mobile Studio</span>
        </div>
        <div className="button-group masthead-tools" role="group" aria-label="Project tools">
          <button type="button" className="btn" onClick={() => setDialog('project')}><FolderOpen size={16} aria-hidden="true" /> Project</button>
          <button type="button" className="btn" onClick={() => setDialog('test')}><Boxes size={16} aria-hidden="true" /> Test embed</button>
          <button type="button" className="btn export-btn" onClick={() => setDialog('export')}><ArrowDownToLine size={16} aria-hidden="true" /> Export widget</button>
        </div>
      </div>
    </header>

    <main className="studio">
      <div className="project-header">
        <div>
          <h1>{project.title}</h1>
          <p>Balance a hanging sculpture, then set it in motion.</p>
        </div>
        <div className="project-tools">
          <label className="presets"><span>Presets</span>
            <select aria-label="Load preset" value="" onChange={event => applyPreset(event.currentTarget.value)}>
              <option value="" disabled>Choose a design</option>
              {Object.entries(presets).map(([key, title]) => <option key={key} value={key}>{title}</option>)}
            </select>
          </label>
          <div className="button-group history-tools" role="group" aria-label="Edit history">
            <button type="button" className="btn icon-btn" aria-label="Undo" title="Undo" disabled={!state.past.length} onClick={() => travel('undo')}>
              <Undo2 size={17} aria-hidden="true" />
            </button>
            <button type="button" className="btn icon-btn" aria-label="Redo" title="Redo" disabled={!state.future.length} onClick={() => travel('redo')}>
              <Redo2 size={17} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
      <div className="workspace">
        <Workbench project={project} />
        <Controls project={project} change={change} />
      </div>
      <footer className="studio-footer">
        <a href="./embed-demo.html" target="_blank" rel="noreferrer">Open plain HTML demo <ArrowUpRight size={14} aria-hidden="true" /></a>
      </footer>
    </main>
    {dialog === 'project' && <ProjectDialog project={project} close={close} load={(next: Project) => change(next)} change={change} />}
    {dialog === 'test' && <TestDialog project={project} close={close} />}
    {dialog === 'export' && <ExportDialog project={project} close={close} />}
  </>
}
