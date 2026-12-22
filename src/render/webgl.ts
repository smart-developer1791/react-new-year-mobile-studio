import {
  ACESFilmicToneMapping, AmbientLight, Color, CylinderGeometry, DirectionalLight, Group, HemisphereLight, Mesh,
  MeshPhysicalMaterial, MeshStandardMaterial, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial,
  SphereGeometry, SRGBColorSpace, TorusGeometry, Vector3, WebGLRenderer,
} from 'three'
import type { Layout, Point } from '../mobile/layout.ts'
import type { Project } from '../mobile/types.ts'
import type { Framing } from './camera.ts'
import { ornament } from './ornaments.ts'

const backVertex = `
varying vec2 uv0;
void main() {
  uv0 = uv;
  gl_Position = vec4(position.xy, .98, 1.0);
}`

const backFragment = `
varying vec2 uv0;
void main() {
  vec2 p = uv0 - vec2(.51,.43);
  float glow = exp(-dot(p * vec2(1.11,1.0), p * vec2(1.11,1.0)) * 3.5);
  float crown = exp(-length((uv0 - vec2(.27,.75))*vec2(1.0,.95))*4.);
  vec3 wall = mix(vec3(.026,.075,.069), vec3(.108,.199,.168), glow);
  wall += vec3(.053,.081,.038) * crown;
  float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898,78.233))) * 43758.5453);
  gl_FragColor = vec4(wall + (grain-.5)*.021,1.);
}`

export function createWebgl(view: HTMLCanvasElement, context: WebGL2RenderingContext) {
  const scene = new Scene()
  scene.background = new Color('#152e28')
  const renderer = new WebGLRenderer({ canvas: view, context, antialias: true, preserveDrawingBuffer: true })
  renderer.outputColorSpace = SRGBColorSpace
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.17
  const camera = new OrthographicCamera(-25, 25, 35, -35, .1, 600)
  const wallGeometry = new PlaneGeometry(2, 2)
  const wallMaterial = new ShaderMaterial({ vertexShader: backVertex, fragmentShader: backFragment, depthTest: false, depthWrite: false })
  const wall = new Mesh(wallGeometry, wallMaterial)
  wall.frustumCulled = false
  wall.renderOrder = -10
  scene.add(wall)

  const sun = new DirectionalLight('#fff0d6', 3.35)
  sun.position.set(-48, 77, 95)
  const cool = new DirectionalLight('#a9d8db', 1.65)
  cool.position.set(71, 37, -43)
  const edge = new DirectionalLight('#ffd18c', 1.45)
  edge.position.set(-55, 74, -77)
  scene.add(sun, cool, edge, new HemisphereLight('#f0e2d0', '#6f9884', 1.95), new AmbientLight('#e7caba', .39))

  const assembly = new Group()
  scene.add(assembly)
  const brass = new MeshStandardMaterial({ color: '#c19c60', metalness: .45, roughness: .26 })
  const clamps = new MeshPhysicalMaterial({ color: '#e5c597', metalness: .48, roughness: .23, clearcoat: .34 })
  const thread = new MeshStandardMaterial({ color: '#aab4a1', metalness: .22, roughness: .66 })
  const steel = new MeshStandardMaterial({ color: '#e5d3ae', metalness: .56, roughness: .28 })
  const barGeometry = new CylinderGeometry(.47, .47, 1, 18)
  const tipGeometry = new SphereGeometry(.53, 14, 10)
  const threadGeometry = new CylinderGeometry(.087, .087, 1, 7)
  const plateGeometry = new SphereGeometry(.83, 16, 10)
  const clampLoop = new TorusGeometry(.93, .12, 10, 28)
  const beams = Array.from({ length: 3 }, () => {
    const rod = new Mesh(barGeometry, brass)
    const from = new Mesh(tipGeometry, clamps)
    const to = new Mesh(tipGeometry, clamps)
    const slider = new Mesh(plateGeometry, steel)
    slider.scale.set(.74, .94, .74)
    const hanger = new Mesh(threadGeometry, steel)
    const eye = new Mesh(clampLoop, clamps)
    assembly.add(rod, from, to, slider, hanger, eye)
    return { rod, from, to, slider, hanger, eye }
  })
  const strings = Array.from({ length: 7 }, () => new Mesh(threadGeometry, thread))
  assembly.add(...strings)
  const attachments = Array.from({ length: 4 }, () => new Group())
  assembly.add(...attachments)
  const hookRing = new Mesh(new TorusGeometry(1.1, .16, 12, 36), clamps)
  assembly.add(hookRing)
  const ornamentModels: Array<ReturnType<typeof ornament> | undefined> = []
  const kinds: Array<Project['ornaments'][number]['kind']> = []
  const source = new Vector3()
  const destination = new Vector3()
  const dir = new Vector3()
  const vertical = new Vector3(0, 1, 0)

  function rodAt(mesh: Mesh, a: Point, b: Point) {
    source.fromArray(a)
    destination.fromArray(b)
    dir.subVectors(destination, source)
    mesh.scale.y = dir.length()
    mesh.position.copy(source).lerp(destination, .5)
    mesh.quaternion.setFromUnitVectors(vertical, dir.normalize())
  }

  return {
    mode: 'webgl' as const,
    canvas: view,
    setSize(width: number, height: number, ratio: number) {
      renderer.setPixelRatio(ratio)
      renderer.setSize(width, height, false)
    },
    update(project: Project) {
      brass.color.set(project.metal)
      clamps.color.set(project.metal).lerp(steel.color, .57)
      for (const [index, item] of project.ornaments.entries()) {
        if (item.kind === kinds[index]) {
          ornamentModels[index]?.setColor(item.color)
        } else {
          ornamentModels[index]?.dispose()
          const model = ornament(item.kind, item.color)
          attachments[index].clear().add(model.group)
          ornamentModels[index] = model
          kinds[index] = item.kind
        }
      }
    },
    draw(layout: Layout, _project: Project, viewCamera: Framing) {
      const aspect = view.width / view.height
      const scale = viewCamera.height
      camera.left = -scale * aspect / 2
      camera.right = scale * aspect / 2
      camera.top = scale / 2
      camera.bottom = -scale / 2
      const distance = 220
      const horizontal = Math.cos(viewCamera.elevation) * distance
      camera.position.set(Math.sin(viewCamera.orbit) * horizontal, viewCamera.centerY + Math.sin(viewCamera.elevation) * distance,
        Math.cos(viewCamera.orbit) * horizontal)
      camera.lookAt(0, viewCamera.centerY, 0)
      camera.updateProjectionMatrix()
      hookRing.position.fromArray(layout.hook)
      hookRing.position.y += .93
      rodAt(strings[0], layout.hook, layout.arms[0].pivot)
      rodAt(strings[1], layout.arms[0].from, layout.arms[1].pivot)
      rodAt(strings[2], layout.arms[0].to, layout.arms[2].pivot)
      for (const [index, arm] of layout.arms.entries()) {
        const item = beams[index]
        rodAt(item.rod, arm.from, arm.to)
        item.from.position.fromArray(arm.from)
        item.to.position.fromArray(arm.to)
        item.slider.position.fromArray(arm.hang)
        item.eye.position.fromArray(arm.pivot)
        rodAt(item.hanger, arm.pivot, arm.hang)
      }
      for (const [index, item] of layout.ornaments.entries()) {
        const anchor = attachments[index]
        rodAt(strings[index + 3], item.from, item.to)
        anchor.position.fromArray(item.to)
        dir.fromArray(item.from).sub(source.fromArray(item.to)).normalize()
        anchor.quaternion.setFromUnitVectors(vertical, dir)
        anchor.rotateY(item.yaw)
        anchor.scale.setScalar(item.size)
      }
      renderer.render(scene, camera)
    },
    dispose() {
      for (const item of ornamentModels) item?.dispose()
      for (const geometry of [wallGeometry, barGeometry, tipGeometry, threadGeometry, plateGeometry, clampLoop, hookRing.geometry]) geometry.dispose()
      for (const material of [wallMaterial, brass, clamps, thread, steel]) material.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}

export type Renderer = ReturnType<typeof createWebgl> | ReturnType<typeof import('./canvas.ts').createCanvasRenderer>
