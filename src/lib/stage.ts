import * as THREE from 'three'
import type { Time } from './time.ts'
import type { Sound } from './sound.ts'

export interface Look { bg: string; ink: string; paper: string; head: string }
export interface Touch { ray: THREE.Ray; x: number; y: number; dx: number; dy: number; at(axis: 'x' | 'y' | 'z', level: number): THREE.Vector3; hit(o: THREE.Object3D): THREE.Intersection | undefined }
export interface Frame { w: number; h: number; at: [number, number, number] }
export interface Clock {
  scene: THREE.Scene
  tilt: number // camera height as an angle above the horizon, in radians
  frame(tall: boolean): Frame // what must stay visible
  show(t: Time, instant: boolean): void
  act(): void
  down?(p: Touch): boolean // true when the clock takes the gesture
  move?(p: Touch): void
  up?(p: Touch): void
  hover?(p: Touch | null): void
  tick(dt: number, t: number, tall: boolean): void
}
export interface Ctx { renderer: THREE.WebGLRenderer; calm: boolean; sound: Sound; time: () => Time; date: () => Date }
export type Make = (c: Ctx) => Clock

export const { lerp, clamp, smoothstep } = THREE.MathUtils
export const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o)
export const phys = (o: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial(o)
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
export function mesh<M extends THREE.Material | THREE.Material[]>(g: THREE.BufferGeometry, m: M, parent: THREE.Object3D, x = 0, y = 0, z = 0) { const a = new THREE.Mesh(g, m); a.position.set(x, y, z); a.castShadow = a.receiveShadow = true; parent.add(a); return a }
export function many<M extends THREE.Material>(g: THREE.BufferGeometry, m: M, n: number, parent: THREE.Object3D) { const a = new THREE.InstancedMesh(g, m, n); a.castShadow = a.receiveShadow = true; a.frustumCulled = false; parent.add(a); return a }
export const curve = (pts: number[][]) => new THREE.CatmullRomCurve3(pts.map(([x, y, z = 0]) => V(x, y, z)))

/** Critically-damped-ish spring: call with (value, velocity) held in an object. */
export function spring(s: { x: number; v: number }, to: number, k: number, d: number, dt: number) { s.v += ((to - s.x) * k - s.v * d) * dt; s.x += s.v * dt; return s.x }

interface Studio { key?: number; env?: number; dark?: string; room?: number; light?: [number, number, number]; flat?: boolean; span?: number; keyColor?: string; soft?: number; wall?: number; ground?: number }
/** A one-colour photo studio: seamless backdrop, big softboxes, one soft shadow. `flat` is a surface facing the camera. */
export function studio(renderer: THREE.WebGLRenderer, color: string, o: Studio = {}) {
  const { key = 3, env = 1, dark = '#222', room: glow = .75, light = [-4, 8, 6], flat = false, span = 8, keyColor = '#fff', soft = 5, wall = -5.7, ground: shade = 1 } = o
  const scene = new THREE.Scene(), room = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer)
  const box = (w: number, h: number, x: number, y: number, z: number, c: string, i: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m) }
  room.background = new THREE.Color(color).multiplyScalar(glow)
  box(5, 9, -9, 3, 5, '#fff', 9); box(12, 3, 0, 10, 2, '#fff', 7); box(1.2, 10, 8, 1, 6, '#fff', 11); box(5, 12, 11, 0, -1, dark, 1); box(3, 12, -3.4, 0, 11, dark, 1); box(20, 7, 0, -9, 4, dark, 1)
  const rt = pm.fromScene(room, .015); scene.environment = rt.texture; scene.environmentIntensity = env; pm.dispose(); scene.userData.rt = rt
  room.traverse((m: any) => { m.geometry?.dispose(); m.material?.dispose() })
  scene.background = new THREE.Color(color)
  const sun = new THREE.DirectionalLight(keyColor, key); sun.position.set(...light); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = soft; sun.shadow.normalBias = .025; sun.shadow.bias = -.0004
  Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span, far: 40 }); scene.add(sun); scene.userData.sun = sun
  const mat = std({ color: new THREE.Color(color).multiplyScalar(shade), roughness: .95, side: THREE.DoubleSide, envMapIntensity: .6 }); let g: THREE.PlaneGeometry
  if (flat) g = new THREE.PlaneGeometry(90, 90)
  else {
    const prof = [[40, 0]]; for (let i = 0; i <= 20; i++) { const a = i / 20 * Math.PI / 2; prof.push([wall + 3.5 - Math.sin(a) * 3.5, 3.5 - Math.cos(a) * 3.5]) } prof.push([wall, 40])
    g = new THREE.PlaneGeometry(1, 1, 1, prof.length - 1); const p = g.attributes.position; prof.forEach(([z, y], i) => { p.setXYZ(i * 2, 50, y, z); p.setXYZ(i * 2 + 1, -50, y, z) }); g.computeVertexNormals()
  }
  const ground = new THREE.Mesh(g, mat); ground.receiveShadow = true; scene.add(ground); scene.userData.ground = ground
  return scene
}

/** Little things that fly, fall and settle: foil, crumbs, petals. */
export class Bits {
  m: THREE.InstancedMesh; a: any[] = []; i = 0; o = new THREE.Object3D()
  floor: number; g: number; drag: number; axis: 'y' | 'z'
  constructor(parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, n: number, { floor = 0, g = 9, drag = .6, axis = 'y' as 'y' | 'z' } = {}) {
    this.m = many(geo, mat, n, parent); this.floor = floor; this.g = g; this.drag = drag; this.axis = axis
    this.o.scale.setScalar(0); this.o.updateMatrix(); for (let k = 0; k < n; k++) { this.m.setMatrixAt(k, this.o.matrix); this.a.push(null) }
  }
  add(p: THREE.Vector3, v: THREE.Vector3, size: number, color: THREE.Color, life = 2) {
    const k = this.i++ % this.a.length; this.a[k] = { p: p.clone(), v: v.clone(), s: size, life, t: 0, r: V(Math.random() * 6, Math.random() * 6, Math.random() * 6), w: V(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(18) }
    this.m.setColorAt(k, color); this.m.instanceColor!.needsUpdate = true
  }
  tick(dt: number) {
    let any = false; const f = Math.exp(-this.drag * dt), ax = this.axis
    this.a.forEach((b, k) => {
      if (!b) return; any = true; b.t += dt; b.v[ax] -= this.g * dt; b.v.multiplyScalar(f); b.p.addScaledVector(b.v, dt); b.r.addScaledVector(b.w, dt)
      if (b.p[ax] < this.floor + b.s * .3 && b.v[ax] < 0) { b.p[ax] = this.floor + b.s * .3; b.v[ax] *= -.3; b.v.multiplyScalar(.55); b.w.multiplyScalar(.4) }
      const s = b.s * clamp((b.life - b.t) * 3, 0, 1); this.o.position.copy(b.p); this.o.rotation.set(b.r.x, b.r.y, b.r.z); this.o.scale.setScalar(s); this.o.updateMatrix(); this.m.setMatrixAt(k, this.o.matrix); if (b.t > b.life) this.a[k] = null
    })
    if (any) this.m.instanceMatrix.needsUpdate = true; this.m.visible = any
  }
}

export function canvas(w: number, h: number, draw: (x: CanvasRenderingContext2D) => void, color = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!)
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; if (color) t.colorSpace = THREE.SRGBColorSpace; return t
}

/** Soft rising wisps for steam and smoke. */
export class Wisps {
  m: THREE.InstancedMesh; a: { p: THREE.Vector3; t: number; life: number; s: number; on: boolean; d: number }[] = []; i = 0; o = new THREE.Object3D(); up: THREE.Vector3; fade: THREE.InstancedBufferAttribute
  constructor(parent: THREE.Object3D, n: number, color: string, strength: number, up = V(0, .6, 0)) {
    const g = new THREE.PlaneGeometry(1, 1); this.fade = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); g.setAttribute('fade', this.fade); this.up = up
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { c: { value: new THREE.Color(color) }, k: { value: strength } },
      vertexShader: 'attribute float fade; varying float f; varying vec2 u; void main(){ f=fade; u=uv; vec4 q=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.); float s=length(instanceMatrix[0].xyz); float a=fade*2.+instanceMatrix[3].x*9.; q.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy*s; gl_Position=projectionMatrix*q; }',
      fragmentShader: 'uniform vec3 c; uniform float k; varying float f; varying vec2 u; void main(){ vec2 p=u*2.-1.; p.x+=sin(p.y*3.+f*9.)*.2; float a=smoothstep(1.,0.,length(p)); gl_FragColor=vec4(c,a*a*k*sin(f*3.1416)); \n#include <colorspace_fragment>\n }' })
    this.m = many(g, m, n, parent); this.m.castShadow = this.m.receiveShadow = false; this.m.renderOrder = 5
    for (let k = 0; k < n; k++) { this.a.push({ p: V(), t: 0, life: 1, s: 0, on: false, d: 0 }); this.o.scale.setScalar(0); this.o.updateMatrix(); this.m.setMatrixAt(k, this.o.matrix) }
  }
  add(p: THREE.Vector3, size: number, life: number) { const w = this.a[this.i++ % this.a.length]; w.p.copy(p); w.t = 0; w.life = life; w.s = size; w.on = true; w.d = Math.random() * 6 }
  tick(dt: number) {
    this.a.forEach((w, k) => { if (!w.on) return; w.t += dt / w.life; w.p.addScaledVector(this.up, dt); w.p.x += Math.sin(w.t * 5 + w.d) * dt * .12; if (w.t >= 1) w.on = false
      this.o.position.copy(w.p); this.o.scale.setScalar(w.on ? w.s * (.5 + w.t) : 0); this.o.updateMatrix(); this.m.setMatrixAt(k, this.o.matrix); this.fade.setX(k, clamp(w.t, 0, 1)) })
    this.m.instanceMatrix.needsUpdate = true; this.fade.needsUpdate = true
  }
}

export function dispose(scene: THREE.Scene) {
  scene.traverse((o: any) => { o.geometry?.dispose(); for (const m of [o.material].flat()) if (m) { for (const v of Object.values(m)) if ((v as any)?.isTexture) (v as THREE.Texture).dispose(); m.dispose() } o.dispose?.() })
  scene.userData.rt?.dispose()
}
