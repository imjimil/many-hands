import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { type Make, type Touch, canvas, clamp, many, mesh, phys, studio } from '../lib/stage.ts'
import { stroke } from '../lib/digits.ts'
import { places } from '../lib/time.ts'

const PER = 24, W = .3, H = .58, D = .085, SIZE = 1.5
interface Tile { x: number; z: number; a: number; nx: number; nz: number; na: number; tip: number; v: number; go: number; rise: number; state: 'up' | 'fall' | 'down' | 'rise' | 'off' }
const make: Make = ({ renderer, sound, calm }) => {
  const scene = studio(renderer, '#00a99a', { key: 3, env: .8, dark: '#003a35', light: [-6, 9, 5], span: 8, soft: 4, ground: .8 })
  const PIPS = [[], [[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, 1], [-1, 1], [1, -1]], [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], [[-1, -1], [1, 1], [-1, 1], [1, -1], [-1, 0], [1, 0]]]
  const faces = canvas(7 * 128, 256, (x) => { x.fillStyle = '#fff'; x.fillRect(0, 0, 896, 256); for (let k = 0; k < 7; k++) { x.fillStyle = '#1c1512'; x.fillRect(k * 128 + 14, 125, 100, 6); [[k, 62], [(k * 3 + 2) % 7, 194]].forEach(([n, y]) => PIPS[n].forEach(([a, b]) => { x.beginPath(); x.arc(k * 128 + 64 + a * 32, y + b * 32, 12.5, 0, 7); x.fill() })) } })
  const geo = new RoundedBoxGeometry(W, H, D, 3, .026).translate(0, H / 2, 0), uv = geo.attributes.uv, no = geo.attributes.normal, po = geo.attributes.position
  for (let i = 0; i < uv.count; i++) { if (Math.abs(no.getZ(i)) > .7) uv.setXY(i, (po.getX(i) / W + .5) / 7, po.getY(i) / H); else uv.setXY(i, .004, .02) }
  const kind = new THREE.InstancedBufferAttribute(new Float32Array(PER * 4 + 2).map((_, i) => (i * 5 + (i / 7 | 0)) % 7), 1); geo.setAttribute('kind', kind)
  const mat = phys({ map: faces, roughness: .22, clearcoat: .9, clearcoatRoughness: .08 }); mat.onBeforeCompile = (s) => { s.vertexShader = 'attribute float kind;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vMapUv.x+=kind/7.;') }
  const all = many(geo, mat, PER * 4, scene), Q = new THREE.Object3D(); Q.rotation.order = 'YXZ'; const tiles: Tile[][] = [0, 1, 2, 3].map(() => Array.from({ length: PER }, () => ({ x: 0, z: 0, a: 0, nx: 0, nz: 0, na: 0, tip: 0, v: 0, go: -1, rise: 0, state: 'off' })))
  const ivory = new THREE.Color('#fff4dc'), red = new THREE.Color('#ff4326'); for (let i = 0; i < PER * 4; i++) all.setColorAt(i, i % PER === 0 ? red : ivory)
  const dots = [0, 1].map(() => { const m = mesh(new THREE.SphereGeometry(.2, 40, 28), phys({ color: '#ff4326', roughness: .1, clearcoat: 1 }), scene, 0, .2, 0); return m })
  const FLAT = Math.PI / 2 - .19; let digits = [' ', ' ', ' ', ' '], tall = false, clock = 0, redo = -1, tick = 0, laid = ''
  function plan(d: number, now: boolean) { // stand a digit's dominoes along its stroke, evenly, skipping any that would collide where it crosses
    const q = places(digits, tall, tall ? 1.95 : 1.9, 3.05, .8).at[d], c = q.on ? stroke(digits[d], 400) : null, len = c ? c.reduce((s, p, i) => i ? s + p.distanceTo(c[i - 1]) : 0, 0) * SIZE : 1, n = c ? Math.min(PER, Math.round(len / .245)) : 0, put: THREE.Vector2[] = []
    tiles[d].forEach((t, i) => {
      if (i >= n) { t.na = NaN; if (now) t.state = 'off'; return } const k = Math.round((i + .5) / n * 399), a = c![Math.max(0, k - 5)], b = c![Math.min(399, k + 5)], p = c![k], v = new THREE.Vector2(q.x + p.x * SIZE, -(q.y + p.y * SIZE)), hit = put.some((o, j) => j < put.length - 2 && o.distanceTo(v) < .29)
      if (hit) { t.na = NaN; if (now) t.state = 'off'; return } put.push(v); t.nx = v.x; t.nz = v.y; t.na = Math.atan2(b.x - a.x, -(b.y - a.y)); if (now) { t.x = t.nx; t.z = t.nz; t.a = t.na; t.tip = t.v = 0; t.state = 'up'; t.go = -1; t.rise = 1 }
    })
  }
  const live = (d: number) => tiles[d].filter((t) => t.state !== 'off')
  function push(d: number, from = 0, dir = 1, wait = 0) { const l = live(d); if (from >= l.length || from < 0) return; for (let i = from, k = 0; i >= 0 && i < l.length; i += dir, k++) if (l[i].state === 'up' || l[i].state === 'rise') { l[i].go = clock + wait + k * .042; (l[i] as any).dir = dir } }
  function chain(first: number) { let w = 0; for (let k = 0; k < 4; k++) { const d = (first + k) % 4; if (digits[d] === ' ') continue; push(d, 0, 1, w); w += live(d).length * .042 + .08 } return w }
  const grab = (p: Touch) => { const h = p.hit(all); if (h?.instanceId === undefined) return null; const d = h.instanceId / PER | 0; return { d, i: live(d).indexOf(tiles[d][h.instanceId % PER]) } }
  return {
    scene, tilt: .98,
    frame: (t) => t ? { w: 4.1, h: 5.6, at: [0, .1, 0] } : { w: digits[0] === ' ' ? 6.7 : 8.6, h: 2.75, at: [0, .1, 0] },
    show(t, instant) { const old = digits; digits = t.digits; if (instant || calm) { for (let d = 0; d < 4; d++) plan(d, true); laid = digits.join('') + tall; return }
      const d = [0, 1, 2, 3].find((i) => old[i] !== digits[i]) ?? 3; redo = clock + chain(d) + .7 },
    act() { if (redo > 0) return; const d = digits[0] === ' ' ? 1 : 0; redo = clock + chain(d) + 1.3 },
    down(p) { const g = grab(p); if (!g) return false; push(g.d, g.i, 1); push(g.d, g.i - 1, -1); if (redo < 0) redo = clock + 2.6; else redo = Math.max(redo, clock + 1.6); return true },
    move(p) { const g = grab(p); if (g) { push(g.d, g.i, 1); redo = Math.max(redo, clock + 1.6) } },
    hover(p) { document.body.style.cursor = p && grab(p) ? 'pointer' : '' },
    tick(dt, _t, isTall) {
      clock += dt; if (isTall !== tall || laid !== digits.join('') + tall && redo < 0) { tall = isTall; for (let d = 0; d < 4; d++) plan(d, true); laid = digits.join('') + tall }
      if (redo > 0 && clock > redo) { redo = -1; laid = digits.join('') + tall; let w = 0; for (let d = 0; d < 4; d++) { plan(d, false); tiles[d].forEach((t, i) => { t.go = clock + w + i * .028; t.state = Number.isNaN(t.na) ? 'off' : 'rise'; t.rise = 0 }); w += .22 } }
      let clicks = 0
      tiles.forEach((row, d) => row.forEach((t, i) => {
        const dir = (t as any).dir ?? 1
        if (t.state === 'up' && t.go > 0 && clock > t.go) { t.state = 'fall'; t.v = 2.2; t.go = -1; clicks++ }
        if (t.state === 'fall') { t.v += Math.sin(Math.max(t.tip, .12)) * 34 * dt; t.tip += t.v * dt; if (t.tip > FLAT) { t.tip = FLAT; t.v *= -.22; if (Math.abs(t.v) < .4) { t.state = 'down'; t.v = 0 } } }
        if (t.state === 'rise') { if (clock < t.go) { /* waits lying down */ } else { if (t.rise === 0) clicks++; t.rise = Math.min(1, t.rise + dt * 3.4); const k = t.rise; t.tip = 0; if (k < .5) { t.tip = FLAT } else { t.x = t.nx; t.z = t.nz; t.a = t.na; (t as any).dir = 1 } if (k === 1) { t.state = 'up'; t.go = -1 } } }
        const hop = t.state === 'rise' && t.rise > 0 ? t.rise : 1, y = hop < 1 ? Math.sin(hop * Math.PI) * .75 : 0, s = hop < .5 ? 1 - hop * .9 : hop < 1 ? .55 + (hop - .5) * .9 : 1; Q.position.set(t.x, y, t.z); Q.rotation.set(t.tip * dir, Math.PI + t.a * -1, 0); if (hop < 1) Q.rotation.x += hop > .5 ? (1 - hop) * 5 : hop * 3; Q.scale.setScalar(t.state === 'off' ? 0 : s); if (t.tip > 0) { Q.position.y += Math.sin(Math.min(t.tip, 1.5708)) * D * .3 } Q.updateMatrix(); all.setMatrixAt(d * PER + i, Q.matrix)
      })); if (clicks && clock > tick) { sound.tock(1.1 + Math.random() * .5, .28); tick = clock + .03 }
      all.instanceMatrix.needsUpdate = true; const c = places(digits, tall, 1.9, 3.05, .8).colon; dots.forEach((m, i) => { m.visible = c !== null; m.position.set(c ?? 0, .2, clamp(i ? .5 : -.5, -1, 1)) })
    },
  }
}
export default make
