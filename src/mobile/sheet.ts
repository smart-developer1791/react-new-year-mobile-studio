import { loads } from './balance.ts'
import { layout, type Point } from './layout.ts'
import { still } from './motion.ts'
import { barKeys, barNames, ornamentNames, positions, type Project } from './types.ts'

export function torqueLabel(torque: number) {
  return Math.abs(torque) < .05 ? '0.0' : torque > 0 ? '+' + torque.toFixed(1) : torque.toFixed(1).replace('-', '−')
}

function escapeXml(text: string) {
  const entities: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }
  return text.replace(/[^\u0009\u000a\u000d\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, '')
    .replace(/[&<>"']/g, character => entities[character])
}

export function balanceSheet(project: Project) {
  const neutral = still(project)
  for (const yaw of neutral.yaw) yaw.x = 0
  const scene = layout(project, neutral)
  const table = loads(project)
  const points = [scene.hook, ...scene.arms.flatMap(item => [item.from, item.to]), ...scene.ornaments.map(item => item.to)]
  const xmin = Math.min(...points.map(point => point[0]))
  const xmax = Math.max(...points.map(point => point[0]))
  const ymin = Math.min(...scene.ornaments.map(item => item.to[1] - item.size))
  const scale = Math.min(484 / Math.max(1, xmax - xmin), 250 / (scene.hook[1] - ymin))
  const cx = (xmax + xmin) / 2
  const x = (point: Point) => (318 + (point[0] - cx) * scale).toFixed(2)
  const y = (point: Point) => (124 + (scene.hook[1] - point[1]) * scale).toFixed(2)
  const line = (a: Point, b: Point, color: string, width: number) =>
    '<line x1="' + x(a) + '" y1="' + y(a) + '" x2="' + x(b) + '" y2="' + y(b) + '" stroke="' + color + '" stroke-width="' + width + '" stroke-linecap="round"/>'
  const dot = (p: Point, radius: number, color: string) =>
    '<circle cx="' + x(p) + '" cy="' + y(p) + '" r="' + radius + '" fill="' + color + '"/>'
  const [main, left, right] = scene.arms
  const titleSize = Math.min(32, Math.floor(800 / Math.max(1, Array.from(project.title).length)))
  const pins = scene.arms.map(item =>
    line(item.from, item.to, '#1b3c33', 4) + line(item.hang, item.pivot, '#927143', 2) + dot(item.pivot, 4, '#a4763d')).join('')
  const pendants = scene.ornaments.map((item, index) =>
    line(item.from, item.to, '#718078', 1.4) + dot(item.to, 8, project.ornaments[index].color)).join('')
  const rows = barKeys.map((key, index) => {
    const data = table[key]
    const bar = project.bars[key]
    const y = 132 + index * 75
    return '<text x="604" y="' + y + '" font-size="16" font-weight="700">' + barNames[key] + '</text>' +
      '<text x="604" y="' + (y + 22) + '">Span ' + bar.span + ' cm · Pivot ' + bar.pivot.toFixed(2) + '% from left</text>' +
      '<text x="604" y="' + (y + 43) + '">Load ' + data.left.toFixed(1) + ' / ' + data.right.toFixed(1) +
      ' g · Torque ' + torqueLabel(data.torque) + ' mN·m</text>'
  }).join('')
  const details = project.ornaments.map((item, index) => {
    const x = 56 + index * 210
    return '<circle cx="' + (x + 5) + '" cy="434" r="5" fill="' + item.color + '"/>' +
      '<text x="' + (x + 16) + '" y="439" font-weight="700" font-size="15">' + positions[index] + '</text>' +
      '<text x="' + x + '" y="462">' + ornamentNames[item.kind] + ' · ' + item.mass + ' g · ' + item.cord + ' cm</text>'
  }).join('')
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<svg xmlns="http://www.w3.org/2000/svg" width="912" height="526" viewBox="0 0 912 526" role="img">',
    '<title>' + escapeXml(project.title) + ' balance sheet</title>',
    '<desc>Front elevation at rest with arm dimensions, pivot locations, loads, and four ornament cords.</desc>',
    '<rect width="912" height="526" fill="#faf6ed"/>',
    '<g fill="#203a31" font-family="system-ui, sans-serif" font-size="13">',
    '<text x="56" y="46" fill="#785529" font-weight="700" letter-spacing="2">KINETIC MOBILE · BALANCE SHEET</text>',
    '<text x="56" y="82" font-family="Georgia, serif" font-size="' + titleSize + '">' + escapeXml(project.title) + '</text>',
    '<path d="M56 99H856 M56 407H856 M56 483H856" fill="none" stroke="#d3c7b1"/>',
    line(scene.hook, main.pivot, '#718078', 1.4),
    line(main.from, left.pivot, '#718078', 1.4),
    line(main.to, right.pivot, '#718078', 1.4),
    pins, pendants, rows, details,
    '<text x="56" y="505" fill="#625d51">Front elevation · Hook load ' + table.main.mass.toFixed(1) + ' g · Positive torque lowers the right end</text>',
    '</g></svg>',
  ].join('\n')
}
