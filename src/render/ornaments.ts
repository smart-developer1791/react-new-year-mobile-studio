import {
  BufferGeometry, Color, CylinderGeometry, DoubleSide, Float32BufferAttribute, Group, LatheGeometry, Mesh,
  MeshPhysicalMaterial, MeshStandardMaterial, SphereGeometry, TorusGeometry, Vector2, Vector3,
  type Material,
} from 'three'
import type { OrnamentKind } from '../mobile/types.ts'

function link(radius: number, x: number, y: number, material: Material) {
  const mesh = new Mesh(new TorusGeometry(radius, .043, 10, 28), material)
  mesh.position.set(x, y, 0)
  return mesh
}

function rod(group: Group, material: Material, from: Vector3, to: Vector3, width: number) {
  const axis = to.clone().sub(from)
  const length = axis.length()
  const mesh = new Mesh(new CylinderGeometry(width, width, length, 6), material)
  mesh.position.copy(from).addScaledVector(axis, .5)
  mesh.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), axis.normalize())
  group.add(mesh)
}

function star(material: MeshStandardMaterial) {
  const vertices: number[] = []
  const colors: number[] = []
  const count = 10
  const outline = Array.from({ length: count }, (_, index) => {
    const theta = Math.PI / 2 + index * Math.PI / 5
    const radius = index % 2 ? .46 : .97
    return [Math.cos(theta) * radius, Math.sin(theta) * radius, 0]
  })
  for (const sign of [-1, 1]) {
    for (let index = 0; index < count; index++) {
      const first = outline[index]
      const second = outline[(index + 1) % count]
      vertices.push(0, 0, sign * .255, ...(sign > 0 ? first : second), ...(sign > 0 ? second : first))
      const value = index % 2 ? .77 : 1
      for (let vertex = 0; vertex < 3; vertex++) colors.push(value, value, value)
    }
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  geo.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  material.vertexColors = true
  const mesh = new Mesh(geo, material)
  mesh.position.y = -1.14
  mesh.rotation.z = .045
  return mesh
}

function flake(material: Material) {
  const shape = new Group()
  const core = new Mesh(new SphereGeometry(.15, 16, 10), material)
  shape.add(core)
  for (let i = 0; i < 6; i++) {
    const angle = Math.PI / 2 + i * Math.PI / 3
    const dir = new Vector3(Math.cos(angle), Math.sin(angle), 0)
    const tangent = new Vector3(-dir.y, dir.x, 0)
    rod(shape, material, new Vector3(), dir.clone().multiplyScalar(.96), .042)
    for (const at of [.4, .64]) {
      const origin = dir.clone().multiplyScalar(at)
      for (const side of [-1, 1]) {
        rod(shape, material, origin, origin.clone().addScaledVector(dir, .20).addScaledVector(tangent, .19 * side), .035)
      }
    }
    const bead = new Mesh(new SphereGeometry(.071, 10, 7), material)
    bead.position.copy(dir).multiplyScalar(.96)
    shape.add(bead)
  }
  shape.position.y = -1.14
  return shape
}

function bauble(material: Material, trim: Material) {
  const shape = new Group()
  const sphere = new SphereGeometry(.88, 56, 32)
  const position = sphere.getAttribute('position')
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i)
    const z = position.getZ(i)
    const radius = 1 + .029 * Math.cos(Math.atan2(z, x) * 11)
    position.setXYZ(i, x * radius, position.getY(i) * .98, z * radius)
  }
  sphere.computeVertexNormals()
  const body = new Mesh(sphere, material)
  body.position.y = -1.07
  shape.add(body)
  for (const y of [-.7, -.83]) {
    const r = Math.sqrt(.88 ** 2 - (y + 1.07) ** 2)
    const stripe = new Mesh(new TorusGeometry(r + .014, .014, 8, 64), trim)
    stripe.rotation.x = Math.PI / 2
    stripe.position.y = y
    shape.add(stripe)
  }
  const cap = new Mesh(new CylinderGeometry(.21, .24, .19, 16), trim)
  cap.position.y = -.18
  shape.add(cap)
  return shape
}

function bell(material: Material, trim: Material) {
  const shape = new Group()
  const profile = [
    [0, -.18], [.18, -.18], [.24, -.25], [.37, -.36], [.48, -.49], [.48, -.65],
    [.53, -1.06], [.64, -1.43], [.75, -1.57], [.91, -1.66], [.93, -1.78],
    [.84, -1.82], [.78, -1.74], [.67, -1.61], [.50, -1.32], [.43, -.96], [.37, -.54], [0, -.34],
  ]
  const shell = new Mesh(new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), 44), material)
  const lip = new Mesh(new TorusGeometry(.91, .041, 10, 50), trim)
  lip.position.y = -1.76
  lip.rotation.x = Math.PI / 2
  const tie = new Mesh(new TorusGeometry(.57, .025, 8, 44), trim)
  tie.rotation.x = Math.PI / 2
  tie.position.y = -1.17
  const clapper = new Mesh(new SphereGeometry(.14, 14, 9), trim)
  clapper.position.y = -1.86
  shape.add(shell, lip, tie, clapper)
  return shape
}

export function ornament(kind: OrnamentKind, color: string) {
  const group = new Group()
  const material = new MeshPhysicalMaterial({
    color, metalness: kind === 'bauble' ? .27 : .48, roughness: kind === 'flake' ? .32 : .2,
    clearcoat: kind === 'bauble' ? .88 : .43, clearcoatRoughness: .19, side: DoubleSide,
  })
  const trim = new MeshStandardMaterial({ color: new Color('#e5ba79'), metalness: .53, roughness: .27 })
  group.add(link(.116, 0, -.065, trim))
  if (kind === 'star') group.add(star(material))
  else if (kind === 'flake') group.add(flake(material))
  else if (kind === 'bell') group.add(bell(material, trim))
  else group.add(bauble(material, trim))
  return {
    group,
    setColor(value: string) { material.color.set(value) },
    dispose() {
      group.traverse(object => { if (object instanceof Mesh) object.geometry.dispose() })
      material.dispose()
      trim.dispose()
    },
  }
}
