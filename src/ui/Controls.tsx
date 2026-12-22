import { useId, useState } from 'react'
import { Bell, Circle, FileDown, Scale, Snowflake, Sparkles, Star, Wind } from 'lucide-react'
import { balance, loads } from '../mobile/balance.ts'
import { balanceSheet, torqueLabel } from '../mobile/sheet.ts'
import { barKeys, barNames, limits, ornamentNames, positions, type BarKey, type Ornament, type Project } from '../mobile/types.ts'
import { normalize } from '../mobile/model.ts'
import { downloadText } from '../studio/file.ts'

export type Change = (next: Project, field?: string) => void
const shapeIcons = { star: Star, bauble: Circle, flake: Snowflake, bell: Bell }

function Measure({ name, value, units, bounds, change }: {
  name: string; value: number; units: string; bounds: { min: number; max: number; step: number }; change: (value: number) => void
}) {
  const id = useId()
  const [text, setText] = useState<string | null>(null)
  return <div className="measure">
    <div className="measure-top">
      <label htmlFor={id}>{name}</label>
      <span className="measure-value">
        <input aria-label={name + ' value'} type="number" inputMode="decimal" {...bounds} value={text ?? value}
          onChange={event => setText(event.currentTarget.value)}
          onKeyDown={event => { if (event.key === 'Enter') event.currentTarget.blur() }}
          onBlur={event => {
            const next = event.currentTarget.valueAsNumber
            if (Number.isFinite(next) && next !== value) change(next)
            setText(null)
          }} />
        {units && <span>{units}</span>}
      </span>
    </div>
    <input id={id} type="range" {...bounds} value={value}
      onChange={event => change(event.currentTarget.valueAsNumber)} />
  </div>
}

function Paint({ name, value, change }: { name: string; value: string; change: (value: string) => void }) {
  const label = useId()
  return <label className="paint">
    <span id={label}>{name}</span>
    <span className="paint-value"><input type="color" aria-labelledby={label} value={value} onChange={event => change(event.currentTarget.value)} />
      <span aria-hidden="true">{value.toUpperCase()}</span></span>
  </label>
}

function BalancePanel({ project, change }: { project: Project; change: Change }) {
  const [arm, setArm] = useState<BarKey>('main')
  const active = project.bars[arm]
  const target = loads(project)[arm]
  const drift = Math.abs(target.center - active.pivot) < .005001 ? 'In balance' : target.torque > 0 ? 'Right side dips' : 'Left side dips'
  function setBar(field: 'span' | 'pivot', value: number) {
    change(normalize({ ...project, bars: { ...project.bars, [arm]: { ...active, [field]: value } } }), arm + field)
  }

  return <>
    <div className="arm-choices" role="group" aria-label="Select an arm">
      {barKeys.map(key =>
        <button key={key} type="button" aria-pressed={arm === key} onClick={() => setArm(key)}>{barNames[key]}</button>)}
    </div>
    <div className="force-meter">
      <div className="bench-line"><strong>{barNames[arm]}</strong><span>{drift}</span></div>
      <div className="beam-diagram" aria-hidden="true">
        <div className="beam-line" />
        <div className="beam-center" title="Center of mass" style={{ left: target.center + '%' }} />
        <div className="beam-pin" title="Selected pivot" style={{ left: active.pivot + '%' }} />
      </div>
      <div className="bench-loads">
        <span><b>{target.left.toFixed(1)} g</b> left load</span>
        <span><b>{target.right.toFixed(1)} g</b> right load</span>
      </div>
      <div className="bench-line bench-torque"><span>Net torque</span><strong data-torque>{torqueLabel(target.torque)} mN·m</strong></div>
      <div className="bench-line"><span>Balance point from left</span><span>{target.center.toFixed(2)}%</span></div>
    </div>
    <Measure key={arm + '-pivot'} name="Pivot from left" units="%" value={active.pivot} bounds={limits.pivot} change={value => setBar('pivot', value)} />
    <Measure key={arm + '-span'} name="Bar length" units="cm" value={active.span} bounds={arm === 'main' ? limits.mainSpan : limits.span} change={value => setBar('span', value)} />
    <button className="btn balance-all" type="button" onClick={() => {
      const next = balance(project)
      if (barKeys.some(key => project.bars[key].pivot !== next.bars[key].pivot)) change(next)
    }}><Sparkles size={16} aria-hidden="true" /> Balance all arms</button>
  </>
}

function OrnamentsPanel({ project, change }: { project: Project; change: Change }) {
  const [selected, setSelected] = useState(0)
  const shapeLabel = useId()
  const ornament = project.ornaments[selected]
  const ActiveIcon = shapeIcons[ornament.kind]
  function setOrnament(settings: Partial<Ornament>, field: keyof Ornament) {
    const ornaments = project.ornaments.map((item, index) => index === selected ? { ...item, ...settings } : item)
    change(normalize({ ...project, ornaments }), field + selected)
  }

  return <>
    <div className="ornament-choices" role="group" aria-label="Select an ornament">
      {project.ornaments.map((item, index) => {
        const Icon = shapeIcons[item.kind]
        return <button type="button" key={positions[index]} aria-label={positions[index]} title={positions[index]}
          aria-pressed={selected === index} onClick={() => setSelected(index)}>
          <span style={{ backgroundColor: item.color }}><Icon size={19} aria-hidden="true" /></span>
        </button>
      })}
    </div>
    <div className="ornament-name"><ActiveIcon size={16} aria-hidden="true" />{positions[selected]}</div>
    <label className="shape-field"><span id={shapeLabel}>Shape</span>
      <select aria-labelledby={shapeLabel} value={ornament.kind} onChange={event => setOrnament({ kind: event.currentTarget.value as Ornament['kind'] }, 'kind')}>
        {Object.entries(ornamentNames).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
      </select>
    </label>
    <Paint name="Ornament color" value={ornament.color} change={color => setOrnament({ color }, 'color')} />
    <Measure key={selected + '-mass'} name="Mass" units="g" value={ornament.mass} bounds={limits.mass} change={mass => setOrnament({ mass }, 'mass')} />
    <Measure key={selected + '-cord'} name="Cord length" units="cm" value={ornament.cord} bounds={limits.cord} change={cord => setOrnament({ cord }, 'cord')} />
  </>
}

function MotionPanel({ project, change }: { project: Project; change: Change }) {
  return <>
    <Paint name="Arm metal" value={project.metal} change={metal => change({ ...project, metal }, 'metal')} />
    <Measure name="Gust strength" units="%" value={project.gust} bounds={limits.gust}
      change={gust => change(normalize({ ...project, gust }), 'gust')} />
    <Measure name="Damping" units="s⁻¹" value={project.damping} bounds={limits.damping}
      change={damping => change(normalize({ ...project, damping }), 'damping')} />
    <label className="toggle"><input type="checkbox" checked={project.visitorWind}
      onChange={event => change({ ...project, visitorWind: event.currentTarget.checked })} />
      <span>Let visitors send gusts</span></label>
    <p className="control-note">A higher damping value brings the mobile to rest faster. Short cords swing faster than long cords.</p>
  </>
}

const modes = { Balance: Scale, Ornaments: Star, Motion: Wind }

export function Controls({ project, change }: { project: Project; change: Change }) {
  const [view, setView] = useState<keyof typeof modes>('Balance')
  return <section className="inspector" aria-label="Mobile settings">
    <div className="mode-tabs" role="group" aria-label="Settings section">
      {(Object.keys(modes) as Array<keyof typeof modes>).map(mode => {
        const Icon = modes[mode]
        return <button type="button" key={mode} aria-pressed={view === mode} onClick={() => setView(mode)}>
          <Icon size={16} aria-hidden="true" />{mode}
        </button>
      })}
    </div>
    <div className="inspector-body">
      <div hidden={view !== 'Balance'}><BalancePanel project={project} change={change} /></div>
      <div hidden={view !== 'Ornaments'}><OrnamentsPanel project={project} change={change} /></div>
      <div hidden={view !== 'Motion'}><MotionPanel project={project} change={change} /></div>
    </div>
    <div className="inspector-footer">
      <span>Hook load <b>{loads(project).main.mass.toFixed(1)} g</b></span>
      <button className="btn compact" type="button" onClick={() => downloadText(balanceSheet(project), 'image/svg+xml', 'kinetic-mobile-balance.svg')}>
        <FileDown size={16} aria-hidden="true" /> Balance SVG
      </button>
    </div>
  </section>
}
