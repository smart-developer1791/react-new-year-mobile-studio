import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { armLoads, balance, loads } from '../src/mobile/balance.ts'
import { layout, type Point } from '../src/mobile/layout.ts'
import { normalize, presetProject, presets, type Preset } from '../src/mobile/model.ts'
import { nearRest, nudge, step, still } from '../src/mobile/motion.ts'
import { balanceSheet } from '../src/mobile/sheet.ts'
import { barKeys, limits } from '../src/mobile/types.ts'
import { defaultCamera, fitMobile, projectPoint } from '../src/render/camera.ts'
import { embedSnippet, testPage, withSettings } from '../src/studio/export.ts'
import { packProject, unpackProject } from '../src/studio/project.ts'

function close(a: number, b: number, tolerance = 1e-8) {
  assert.ok(Math.abs(a - b) <= tolerance, a + ' should be within ' + tolerance + ' of ' + b)
}

function distance(a: Point, b: Point) {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
}

test('payload on a lower arm also changes the torque on the top arm', () => {
  const project = presetProject()
  const original = loads(project)
  project.ornaments[0].mass += 12
  const loaded = loads(project)
  close(loaded.left.mass - original.left.mass, 12)
  close(loaded.right.mass, original.right.mass)
  close(loaded.main.mass - original.main.mass, 12)
  assert.ok(loaded.left.tilt > 0)
  assert.ok(loaded.main.tilt > 0)
  const [main, left] = layout(project, still(project)).arms
  for (const arm of [main, left]) assert.ok(arm.from[1] < arm.to[1])
})

test('balance matches opposite torques at the nearest selectable pivot on each arm', () => {
  for (const name of Object.keys(presets) as Preset[]) {
    const project = presetProject(name)
    project.bars.left.pivot = 12
    project.bars.right.pivot = 89
    project.ornaments[3].mass = 66
    const levelled = balance(project)
    const result = loads(levelled)
    for (const key of barKeys) {
      const current = result[key]
      const bar = levelled.bars[key]
      close(current.center, bar.pivot, .005001)
      close(current.leftMoment, current.rightMoment, .075)
      for (const delta of [-.01, .01]) {
        const adjusted = armLoads({ ...bar, pivot: bar.pivot + delta }, current.left, current.right)
        assert.ok(Math.abs(adjusted.torque) >= Math.abs(current.torque))
      }
    }
  }
})

test('motion keeps bars and cords rigid and decays to the calculated rest shape', () => {
  const project = presetProject('frost')
  project.bars.main.pivot = 38
  project.damping = limits.damping.min
  const motion = still(project)
  const rest = still(project)
  nudge(motion, 100)
  assert.equal(nearRest(motion, rest), false)
  const settleTime = 27
  for (let frame = 0; frame < settleTime * 120; frame++) {
    step(motion, rest, project, 1 / 120)
    if (frame % 23 !== 0) continue
    const { arms, ornaments } = layout(project, motion)
    for (const [index, key] of barKeys.entries()) {
      const arm = arms[index]
      const length = project.bars[key].span
      close(distance(arm.from, arm.to), length)
      close(distance(arm.from, arm.hang), length * project.bars[key].pivot / 100)
      close(distance(arm.pivot, arm.hang), length * .24)
    }
    close(distance(arms[0].from, arms[1].pivot), 6)
    close(distance(arms[0].to, arms[2].pivot), 6)
    for (const [index, item] of ornaments.entries()) close(distance(item.from, item.to), project.ornaments[index].cord)
  }
  assert.ok(nearRest(motion, rest))
})

test('the camera fits the whole sculpture at extreme settings, including a narrow embed', () => {
  const project = presetProject()
  project.bars = { main: { span: 46, pivot: 90 }, left: { span: 26, pivot: 10 }, right: { span: 26, pivot: 90 } }
  for (const item of project.ornaments) { item.cord = 23; item.mass = 66 }
  const linked = layout(project, still(project))
  for (const aspect of [.68, 1.65]) {
    const view = fitMobile(linked, aspect, { ...defaultCamera, orbit: .97, elevation: .55 })
    const points = [linked.hook, ...linked.arms.flatMap(arm => [arm.from, arm.to]),
      ...linked.ornaments.map(({ to, size }): Point => [to[0], to[1] - size * 2.1, to[2]])]
    for (const point of points) {
      const { x, y } = projectPoint(point, view, 800 / view.height, 800 * aspect, 800)
      assert.ok(x > 0 && x < 800 * aspect)
      assert.ok(y > 0 && y < 800)
    }
  }
})

test('project files round-trip bounded values and escape markup in standalone exports', () => {
  const project = presetProject()
  const edited = normalize({ ...project, title: '<title> & </script>', bars: { main: { pivot: 999 } }, gust: -10 })
  assert.equal(edited.bars.main.pivot, 90)
  assert.equal(edited.gust, 0)
  assert.deepEqual(unpackProject(packProject(edited)), edited)
  assert.throws(() => unpackProject('{"format":"new-year-mobile","version":2,"project":{}}'), /version 1/)
  const svg = balanceSheet(edited)
  assert.match(svg, /&lt;title&gt; &amp; &lt;\/script&gt;/)
  assert.match(svg, /Pivot 90\.00%/)
  const js = withSettings('var NewYearMobile = {}\nNewYearMobile.start({});', edited)
  assert.doesNotMatch(js, /<\/script/iu)
  assert.ok(js.includes('\\u003c/script>'))
  assert.match(testPage(js), /data-target="#mobile-mount"/)
  assert.throws(() => embedSnippet('javascript:alert(1)', 'mobile'))
  assert.match(embedSnippet('/public/mobile.js?v=1&mode=dev', 'holiday-mobile'), /mode=dev.*data-target="#holiday-mobile"/)
})
