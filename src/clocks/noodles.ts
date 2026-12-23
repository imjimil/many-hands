import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { type Make, V, Wisps, canvas, clamp, lerp, many, mesh, phys, std, studio } from '../lib/stage.ts'
import { Rope } from '../lib/rope.ts'
import { random, stroke } from '../lib/digits.ts'
import { places } from '../lib/time.ts'

const N = 60, TOP = 1.42, UP = V(0, 1, 0)
const make: Make = ({ renderer, sound, calm }) => {
  const scene = studio(renderer, '#ea4426', { key: 2.9, env: .8, dark: '#3a0a00', light: [-5, 11, 4], span: 7, ground: .74 }), rnd = random(11), bowl = new THREE.Group(); scene.add(bowl)
  const waves = canvas(2048, 256, (x) => { // seigaiha waves, hand-drawn in cobalt
    x.fillStyle = '#fdfaf2'; x.fillRect(0, 0, 2048, 256); x.lineWidth = 6; x.strokeStyle = '#1b3fae'; for (let r = 5; r >= 0; r--) for (let c = -1; c < 33; c++) { const X = c * 64 + (r % 2) * 32, Y = 256 - r * 34 + 20; x.fillStyle = '#fdfaf2'; x.beginPath(); x.arc(X, Y, 40, 0, 7); x.fill(); for (const q of [38, 26, 14]) { x.beginPath(); x.arc(X, Y, q, 0, 7); x.stroke() } }
    x.fillStyle = '#fdfaf2'; x.fillRect(0, 0, 2048, 54); x.fillStyle = '#1b3fae'; x.fillRect(0, 62, 2048, 9)
  }); waves.wrapS = THREE.RepeatWrapping; waves.repeat.set(2, 1)
  const glaze = phys({ color: '#fdfaf2', roughness: .12, clearcoat: 1, side: THREE.DoubleSide }), lathe = (pts: number[][], m: THREE.Material, seg = 96) => mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg), m, bowl)
  lathe([[1.5, .02], [1.55, .2], [2.1, .42], [2.75, .85], [3.12, 1.4], [3.26, 1.86]], phys({ map: waves, roughness: .12, clearcoat: 1 })); lathe([[3.26, 1.86], [3.24, 1.93], [3.16, 1.94], [3.1, 1.86], [2.98, 1.4], [2.6, .8], [0, .5]], glaze)
  lathe([[3.085, 1.8], [3.06, 1.74]], std({ color: '#1b3fae', roughness: .3, side: THREE.DoubleSide }))
  // broth, with noodles lost underneath it
  const under = new THREE.Group(); bowl.add(under); const parts: THREE.BufferGeometry[] = []
  for (let k = 0; k < 44; k++) { const a = rnd() * 6.28, r = rnd() * 2, cx = Math.cos(a) * r, cz = Math.sin(a) * r, w = .5 + rnd() * .9, f = rnd() * 6.28, pts = Array.from({ length: 9 }, (_, i) => { const t = f + i * .62, q = w * (1 + Math.sin(i * 1.7 + k) * .22); let x = cx + Math.cos(t) * q, z = cz + Math.sin(t) * q * .8; const l = Math.hypot(x, z); if (l > 2.7) { x *= 2.7 / l; z *= 2.7 / l } return V(x, 1.18 + rnd() * .1, z) }); parts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 50, .06, 6)) }
  const sunk = mesh(mergeGeometries(parts), std({ color: '#e2a94f', roughness: .6 }), under); sunk.castShadow = false
  const broth = mesh(new THREE.CircleGeometry(3.03, 96), phys({ color: '#5e1b02', roughness: .05, transparent: true, opacity: .84, clearcoat: .6, envMapIntensity: .22 }), bowl, 0, TOP - .05, 0); broth.rotation.x = -Math.PI / 2; broth.castShadow = false
  const float = new THREE.Group(); bowl.add(float); const oil = many(new THREE.CircleGeometry(1, 28), phys({ color: '#ffb347', transparent: true, opacity: .34, roughness: .02, clearcoat: 1, depthWrite: false }), 70, float); oil.castShadow = false; const Q = new THREE.Object3D()
  for (let k = 0; k < 70; k++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 2.85; Q.position.set(Math.cos(a) * r, TOP - .042 + k * .0002, Math.sin(a) * r); Q.rotation.set(-Math.PI / 2, 0, 0); Q.scale.setScalar(.03 + rnd() ** 3 * .17); Q.updateMatrix(); oil.setMatrixAt(k, Q.matrix) }
  const ring = many(new THREE.LatheGeometry([[.6, -.35], [1, -.35], [1, .35], [.6, .35], [.6, -.35]].map(([x, y]) => new THREE.Vector2(x, y)), 18), std({ roughness: .5, side: THREE.DoubleSide }), 34, float), greens = ['#57b13a', '#8fd05a', '#2f8a2d', '#c9ea9a'].map((c) => new THREE.Color(c))
  for (let k = 0; k < 34; k++) { const a = rnd() * 6.28, r = 2.5 + rnd() * .36; Q.position.set(Math.cos(a) * r, TOP, Math.sin(a) * r); Q.rotation.set((rnd() - .5) * .7, 0, (rnd() - .5) * .7); Q.scale.setScalar(.07 + rnd() * .06); Q.updateMatrix(); ring.setMatrixAt(k, Q.matrix); ring.setColorAt(k, greens[k % 4]) }
  const at = (a: number, r: number, y = TOP) => V(Math.cos(a) * r, y, Math.sin(a) * r), topping = (o: THREE.Object3D, a: number, r = 2.44) => { o.position.copy(at(a, r, o.position.y)); float.add(o) }
  const egg = (a: number, turn: number) => { const g = new THREE.Group(); const w = mesh(new THREE.SphereGeometry(.5, 40, 24, 0, 6.283, 0, 1.5708), phys({ color: '#fff8ea', roughness: .35, sheen: .3 }), g); w.scale.set(1.18, -.5, .88); const f = mesh(new THREE.CircleGeometry(.5, 40), phys({ color: '#fffaf0', roughness: .3, clearcoat: .3 }), g, 0, .001, 0); f.rotation.x = -Math.PI / 2; f.scale.set(1.18, .88, 1); const y = mesh(new THREE.SphereGeometry(.28, 32, 20), phys({ color: '#ff8a00', roughness: .12, clearcoat: 1 }), g, .05, 0, 0); y.scale.y = .3; g.position.y = TOP + .1; g.rotation.set(.08, turn, .1); topping(g, a) }
  egg(.02, .4); egg(2.75, 1.2)
  const swirl = canvas(256, 256, (x) => { x.fillStyle = '#fffdf8'; x.fillRect(0, 0, 256, 256); x.strokeStyle = '#ff5d8f'; x.lineWidth = 20; x.lineCap = 'round'; x.beginPath(); for (let t = 0; t < 15; t += .1) x.lineTo(128 + Math.cos(t) * t * 5.6, 128 + Math.sin(t) * t * 5.6); x.stroke() })
  const cog = new THREE.Shape(); for (let k = 0; k <= 96; k++) { const a = k / 96 * 6.283, r = .4 + Math.abs(Math.sin(a * 7)) * .055; k ? cog.lineTo(Math.cos(a) * r, Math.sin(a) * r) : cog.moveTo(r, 0) }
  swirl.repeat.set(1.1, 1.1); swirl.offset.set(.5, .5); for (const [a, h] of [[3.35, .06], [.55, .04]]) { const m = mesh(new THREE.ExtrudeGeometry(cog, { depth: .11, bevelSize: .015, bevelThickness: .015, bevelSegments: 2 }), std({ map: swirl, roughness: .5 }), float, 0, TOP + h, 0); m.rotation.set(-Math.PI / 2 + .08, .06, a * 3); topping(m, a) }
  const nori = mesh(new THREE.BoxGeometry(1.3, 1.15, .035, 8, 8, 1), std({ color: '#10261a', roughness: .75 }), bowl, 1.35, TOP + .42, -2.62); { const p = nori.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + Math.sin(p.getX(i) * 4) * .035 + Math.cos(p.getY(i) * 5) * .02); nori.geometry.computeVertexNormals() } nori.rotation.set(-.38, -.45, .1)
  // chopsticks
  const sticks = new THREE.Group(); scene.add(sticks); const lac = phys({ color: '#14100e', roughness: .2, clearcoat: 1 }); for (const s of [-1, 1]) { const m = mesh(new THREE.CylinderGeometry(.075, .035, 5.4, 16), lac, sticks, s * .12, 2.7, 0); m.rotation.z = -s * .035; mesh(new THREE.CylinderGeometry(.079, .073, .6, 16), phys({ color: '#ffd9a0', roughness: .3 }), m, 0, 2.2, 0) }
  // the time, three strands to a digit
  interface Knot { p: THREE.Vector3; vx: number; vz: number; tx: number; tz: number; next: number; nx: number; nz: number }
  const dough = phys({ color: '#ffd985', roughness: .36, clearcoat: .55, clearcoatRoughness: .25, sheen: .3 }), strands = Array.from({ length: 12 }, (_, k) => { const r = new Rope(N, 8), m = mesh(r.g, dough, bowl); m.frustumCulled = false; return { r, m, pts: Array.from({ length: N }, () => V(0, TOP, 0)), a: Array.from({ length: N }, (): Knot => ({ p: V(0, TOP, 0), vx: 0, vz: 0, tx: 0, tz: 0, next: -1, nx: 0, nz: 0 })), d: k / 3 | 0, s: k % 3 - 1 } })
  const steam = new Wisps(scene, 22, '#fff4e4', .2, V(.05, .75, -.1)); let digits = [' ', ' ', ' ', ' '], spin = 0, auto = 0, puff = 0, hand: THREE.Vector3 | null = null, sl = 0
  function targets(instant: boolean, only?: boolean[]) {
    const pl = places(digits, true, 1.62, 2.28, 0)
    for (const s of strands) { const q = pl.at[s.d], on = q.on; s.m.visible = on; if (!on || (only && !only[s.d])) continue; const c = stroke(digits[s.d], N)
      s.a.forEach((k, i) => { const a = c[Math.max(i - 1, 0)], b = c[Math.min(i + 1, N - 1)], l = Math.hypot(b.x - a.x, b.y - a.y) || 1, w = .125 * s.s * (1 + Math.sin(i * .5 + s.d + s.s) * .14), x = q.x + (c[i].x - (b.y - a.y) / l * w) * 1.12, z = -(q.y + (c[i].y + (b.x - a.x) / l * w) * 1.12) + .06; if (instant) { k.p.set(x, TOP, z); k.tx = x; k.tz = z; k.next = -1 } else { k.nx = x; k.nz = z; k.next = i * .013 + (s.s + 1) * .07 } }) }
  }
  function push(x: number, z: number, fx: number, fz: number, r: number) { for (const s of strands) for (const k of s.a) { const d = Math.hypot(k.p.x - x, k.p.z - z); if (d < r) { const f = (1 - d / r) ** 2; k.vx += fx * f; k.vz += fz * f } } spin += clamp((x * fz - z * fx) * -.012, -.3, .3) }
  return {
    scene, tilt: 1.0, frame: () => ({ w: 6.7, h: 5.9, at: [0, 1.45, .08] }),
    show(t, instant) { const only = t.digits.map((d, i) => d !== digits[i] || (t.digits[0] === ' ') !== (digits[0] === ' ')); digits = t.digits; targets(instant || calm, only); if (!instant) sound.slosh() },
    act() { if (auto <= 0) { auto = 1.7; sound.slosh() } },
    down(p) { const a = p.at('y', TOP); if (Math.hypot(a.x, a.z) > 3.2) return false; hand = a; push(a.x, a.z, (Math.random() - .5) * 2, (Math.random() - .5) * 2, .7); sound.plop(); return true },
    move(p) { const a = p.at('y', TOP); if (!hand) return; const f = 5; push(a.x, a.z, clamp((a.x - hand.x) * f, -3, 3), clamp((a.z - hand.z) * f, -3, 3), .85); if ((sl += a.distanceTo(hand)) > 2) { sl = 0; sound.slosh() } hand.copy(a) },
    up() { hand = null },
    tick(dt, t) {
      auto -= dt; if (auto > 0) { const a = t * 7.5, r = 1.25; push(Math.cos(a) * r, Math.sin(a) * r, -Math.sin(a) * 120 * dt, Math.cos(a) * 120 * dt, 1.5) }
      const busy = auto > 0 || !!hand, a = t * 7.5, to = hand ? V(clamp(hand.x, -2.6, 2.6), .9, clamp(hand.z, -2.6, 2.6)) : V(Math.cos(a) * 1.25, .9, Math.sin(a) * 1.25), k = 1 - Math.exp(-dt * (busy ? 16 : 5))
      sticks.position.lerp(busy ? to : V(2.75, 2.0, 1.05), k); sticks.rotation.set(lerp(sticks.rotation.x, busy ? -.25 : -1.47, k), 0, lerp(sticks.rotation.z, busy ? -.45 : -.62, k))
      spin *= Math.exp(-1.1 * dt); float.rotation.y += spin * dt * 6 + (calm ? 0 : dt * .008); under.rotation.y += spin * dt * 4
      for (const s of strands) { if (!s.m.visible) continue
        s.a.forEach((q, i) => {
          if (q.next >= 0 && (q.next -= dt) < 0) { q.tx = q.nx; q.tz = q.nz; q.next = -1 }
          const j = calm ? 0 : .012, tx = q.tx + Math.sin(t * .9 + i * .16 + s.d) * j, tz = q.tz + Math.cos(t * .8 + i * .13 + s.s) * j, l = s.a[i - 1] ?? q, r = s.a[i + 1] ?? q, slack = busy ? 5 : 26
          q.vx += ((tx - q.p.x) * slack + ((l.p.x + r.p.x) / 2 - q.p.x) * 110) * dt; q.vz += ((tz - q.p.z) * slack + ((l.p.z + r.p.z) / 2 - q.p.z) * 110) * dt; const f = Math.exp(-5.2 * dt); q.vx *= f; q.vz *= f
        })
        s.a.forEach((q, i) => { q.p.x += q.vx * dt; q.p.z += q.vz * dt; const d = Math.hypot(q.p.x, q.p.z); if (d > 2.85) { q.p.x *= 2.85 / d; q.p.z *= 2.85 / d; q.vx *= .4; q.vz *= .4 } s.pts[i].set(q.p.x, TOP + .035 + s.s * .012 + Math.sin(i * .33 + s.s * 2 + s.d) * .02, q.p.z) })
        s.r.update(s.pts, (i) => .072 * Math.min(1, .55 + Math.min(i, N - 1 - i) * .25), UP)
      }
      if (!calm && (puff -= dt) < 0) { puff = .3; const b = Math.random() * 6.28, r = Math.random() * 2.2; steam.add(V(Math.cos(b) * r, 1.7, Math.sin(b) * r - .5), 1.1 + Math.random(), 2.8) } steam.tick(dt)
    },
  }
}
export default make
