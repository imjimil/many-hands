import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { type Make, clamp, many, mesh, phys, std, studio } from '../lib/stage.ts'
import { glyphCanvas } from '../lib/digits.ts'
import { places } from '../lib/time.ts'

const GAP = .118, REACH = .74
const make: Make = ({ renderer, sound, calm }) => {
  const scene = studio(renderer, '#2438e0', { key: 3.2, env: 1.05, dark: '#050a3a', light: [-7, 8, 7], span: 7, soft: 3, room: .55 })
  const MAX = 5200, tip = new THREE.LatheGeometry([[0, .053], [.02, .049], [.037, .036], [.045, .015], [.045, -.004], [.021, -.012], [.0205, -.95]].map(([x, y]) => new THREE.Vector2(x, y)), 10).rotateX(Math.PI / 2)
  const push = new THREE.InstancedBufferAttribute(new Float32Array(MAX), 1); push.setUsage(THREE.DynamicDrawUsage); tip.setAttribute('push', push)
  const steel = std({ color: '#ffffff', metalness: .55, roughness: .24 }); steel.onBeforeCompile = (s) => { s.vertexShader = 'attribute float push; varying float vP; varying float vz;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n vP=push; vz=position.z; transformed.z+=push*${REACH.toFixed(2)};`)
    s.fragmentShader = 'varying float vP; varying float vz;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n float low=smoothstep(.0,.8,vP); vec3 cold=vec3(.075,.1,.36), hot=vec3(1.,.985,.94); diffuseColor.rgb*=mix(cold,hot,low); diffuseColor.rgb*=mix(1.,smoothstep(-.8,.0,vz),.8);') }
  const all = many(tip, steel, MAX, scene); const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); dm.onBeforeCompile = (s) => { s.vertexShader = 'attribute float push;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n transformed.z+=push*${REACH.toFixed(2)};`) }; all.customDepthMaterial = dm
  const toy = new THREE.Group(); scene.add(toy); toy.add(all); const board = std({ color: '#0b1040', roughness: .55 }), rim = phys({ color: '#ff5a1f', roughness: .2, clearcoat: 1 }), bolt = std({ color: '#f1f3fa', metalness: .4, roughness: .25 }); let frame: THREE.Object3D | null = null
  let digits = [' ', ' ', ' ', ' '], tall = false, laid = '', nx = 0, ny = 0, n = 0, goal = new Float32Array(MAX), now = new Float32Array(MAX), vel = new Float32Array(MAX), late = new Float32Array(MAX), px = new Float32Array(MAX), py = new Float32Array(MAX), width = 0, height = 0, wave = -1, clock = 0, tickle = 0
  const press: { x: number; y: number; r: number; on: boolean; hold: number } = { x: 0, y: 0, r: .62, on: false, hold: 0 }, Q = new THREE.Object3D()
  const box = (w: number, h: number, d: number, r: number, m: THREE.Material, p: THREE.Object3D, x: number, y: number, z: number) => mesh(new RoundedBoxGeometry(w, h, d, 5, r), m, p, x, y, z)
  function build() {
    const lone = digits[0] === ' '; width = tall ? 4.05 : lone ? 6.5 : 8.3; height = tall ? 5.6 : 3.2; nx = Math.floor(width / GAP); ny = Math.floor(height / (GAP * .866)); n = 0
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx - (j % 2); i++) if (n < MAX) { px[n] = (i - (nx - 1) / 2 + (j % 2) / 2) * GAP; py[n] = (j - (ny - 1) / 2) * GAP * .866; Q.position.set(px[n], py[n], .1); Q.updateMatrix(); all.setMatrixAt(n, Q.matrix); n++ } all.count = n; all.instanceMatrix.needsUpdate = true
    if (frame) { toy.remove(frame); frame.traverse((o: any) => o.geometry?.dispose()) } frame = new THREE.Group(); toy.add(frame); const w = width + .5, h = height + .5; box(w, h, .12, .06, board, frame, 0, 0, 0); for (const s of [-1, 1]) { box(.24, h + .24, .62, .12, rim, frame, s * w / 2, 0, .1); box(w + .24, .24, .62, .12, rim, frame, 0, s * h / 2, .1); for (const q of [-1, 1]) { const b = mesh(new THREE.CylinderGeometry(.075, .075, .05, 24), bolt, frame, s * w / 2, q * h / 2, .42); b.rotation.x = Math.PI / 2 } box(.5, .16, 1.5, .08, rim, frame, s * w * .34, -h / 2 - .19, 0) }
    toy.position.y = h / 2 + .27
  }
  function relief(instant: boolean) { // read the numerals into pin heights, with a soft shoulder
    const k = 60, c = document.createElement('canvas'); c.width = Math.ceil(width * k); c.height = Math.ceil(height * k); const x = c.getContext('2d', { willReadFrequently: true })!; x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.filter = 'blur(2.500px)'
    const pl = places(digits, tall, tall ? 1.86 : 1.76, 2.62, .74), H = 2.42 * k; pl.at.forEach((q, d) => { if (!q.on) return; const g = glyphCanvas(digits[d], 300, 4), w = g.width / 300 * H; const t = document.createElement('canvas'); t.width = g.width; t.height = 300; const y = t.getContext('2d')!; y.drawImage(g, 0, 0); y.globalCompositeOperation = 'source-in'; y.fillStyle = '#fff'; y.fillRect(0, 0, g.width, 300); x.drawImage(t, c.width / 2 + q.x * k - w / 2, c.height / 2 - q.y * k - H * .49, w, H) })
    if (pl.colon !== null) for (const s of [-.42, .42]) { x.fillStyle = '#fff'; x.beginPath(); x.arc(c.width / 2 + pl.colon * k, c.height / 2 + s * k, .29 * k, 0, 7); x.fill() }
    const im = x.getImageData(0, 0, c.width, c.height).data; for (let i = 0; i < n; i++) { const X = Math.round(c.width / 2 + px[i] * k), Y = Math.round(c.height / 2 - py[i] * k); const v = im[(Y * c.width + X) * 4] / 255, g = v > .5 ? .86 + (v - .5) * .28 : v * .12; if (Math.abs(g - goal[i]) > .05 && !instant) late[i] = clock + (px[i] + width / 2) * .09 + Math.random() * .12; goal[i] = g; if (instant) { now[i] = g; vel[i] = 0; late[i] = 0 } }
    laid = digits.join('') + tall
  }
  const where = (p: any) => { const a = p.at('z', .5); return { x: a.x, y: a.y - toy.position.y } }
  return {
    scene, tilt: .16,
    frame: (t) => t ? { w: 5.0, h: 6.75, at: [0, 3.35, 0] } : { w: digits[0] === ' ' ? 7.5 : 9.3, h: 4.25, at: [0, 2.12, 0] },
    show(t, instant) { const lone = (digits[0] === ' ') !== (t.digits[0] === ' '); digits = t.digits; if (instant || calm || lone || !n) { laid = ''; return } relief(false); for (let k = 0; k < 14; k++) setTimeout(() => sound.click(.7 + Math.random() * .8, .1), k * 55) },
    act() { wave = 0; for (let k = 0; k < 12; k++) setTimeout(() => sound.click(1.2 - k * .05, .12), k * 60) },
    down(p) { const a = where(p); if (Math.abs(a.x) > width / 2 + .2 || Math.abs(a.y) > height / 2 + .2) return false; press.x = a.x; press.y = a.y; press.on = true; press.hold = 0; sound.click(.6, .25); return true },
    move(p) { const a = where(p); tickle += Math.hypot(a.x - press.x, a.y - press.y); if (tickle > .16) { tickle = 0; sound.click(.7 + Math.random() * .7, .1) } press.x = a.x; press.y = a.y }, up() { press.on = false; sound.click(1.1, .16) },
    hover(p) { if (!p) return; const a = where(p); for (let i = 0; i < n; i++) { const d = (px[i] - a.x) ** 2 + (py[i] - a.y) ** 2; if (d < .05) vel[i] -= 1.6 } },
    tick(dt, t, isTall) {
      clock += dt; if (isTall !== tall || !laid || laid !== digits.join('') + tall) { tall = isTall; build(); relief(true) } if (wave >= 0 && (wave += dt * (tall ? 5 : 8)) > width + height) wave = -1; press.hold += dt
      const h = Math.min(dt, .02), r = press.r
      for (let i = 0; i < n; i++) {
        let to = clock > late[i] ? goal[i] : now[i]; if (wave >= 0) { const d = px[i] + width / 2 + (py[i] + height / 2) * .5 - wave; if (Math.abs(d) < 1) to = clamp(to + Math.cos(d * Math.PI / 2) ** 2 * (goal[i] > .5 ? -.85 : .75), 0, 1.1) }
        let stiff = 150, damp = 15; if (press.on) { const d = Math.hypot(px[i] - press.x, py[i] - press.y); if (d < r) { to = Math.min(to, 0); stiff = 420; damp = 34 } else if (d < r + .34) to = Math.min(1.08, to + (1 - (d - r) / .34) * .14) }
        if (!calm && to < .3) to += .018 * Math.sin(t * 1.3 + px[i] * 1.4 + py[i]); vel[i] += ((to - now[i]) * stiff - vel[i] * damp) * h; now[i] = clamp(now[i] + vel[i] * h, -.04, 1.15); push.setX(i, now[i])
      } push.needsUpdate = true
    },
  }
}
export default make
