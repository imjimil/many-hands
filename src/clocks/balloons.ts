import * as THREE from 'three'
import { type Make, type Touch, Bits, V, clamp, mesh, phys, spring, std, studio } from '../lib/stage.ts'
import { puffGeometry } from '../lib/puff.ts'
import { places } from '../lib/time.ts'

const foot = (g: THREE.BufferGeometry) => g.userData.foot ??= (() => { const p = g.attributes.position; let y = 9, x = 0, n = 0; for (let i = 0; i < p.count; i++) y = Math.min(y, p.getY(i)); for (let i = 0; i < p.count; i++) if (p.getY(i) < y + .03) { x += p.getX(i); n++ } return { x: x / n, y: y - .03 } })()

const make: Make = ({ renderer, sound, calm }) => {
  const scene = studio(renderer, '#ff8fb1', { key: 2.2, env: 1.15, dark: '#4a0014' }); scene.userData.sun.position.set(-4, 10, 7)
  const foil = phys({ color: '#f0122d', metalness: 1, roughness: .13, clearcoat: .6, clearcoatRoughness: .05 }), silk = std({ color: '#c50d24', roughness: .35, metalness: .4 })
  const curl = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 61 }, (_, k) => { const t = k / 60, r = .02 + .13 * t; return V(Math.sin(t * 34) * r, -t * 2.7, Math.cos(t * 34) * r) })), 300, .016, 6), knot = new THREE.ConeGeometry(.07, .13, 14)
  const ribbon = (p: THREE.Object3D) => { const r = mesh(curl, silk, p); r.castShadow = false; mesh(knot, foil, r, 0, .02, 0); return r }
  interface B { g: THREE.Group; m: THREE.Mesh; r: THREE.Mesh; ch: string; p: THREE.Vector3; v: THREE.Vector3; tilt: { x: number; v: number }; f: { x: number; v: number }; full: number; wait: number; home: THREE.Vector3; on: boolean }
  const balloons: B[] = [0, 1, 2, 3].map((i) => { const g = new THREE.Group(); scene.add(g); const m = mesh(puffGeometry('0'), foil, g); return { g, m, r: ribbon(g), ch: '', p: V(0, -3, 0), v: V(), tilt: { x: 0, v: 0 }, f: { x: 0, v: 0 }, full: 1, wait: i * .12, home: V(), on: true } })
  const dots = [.42, -.42].map(() => mesh(puffGeometry('.'), foil, scene)); dots.forEach((d) => d.scale.setScalar(.8))
  const leaving = [0, 1, 2, 3].map(() => { const g = new THREE.Group(); g.visible = false; scene.add(g); return { g, m: mesh(puffGeometry('0'), foil, g), t: 9, p: V(), s: 0 } })
  const strays = [0, 1, 2, 3].map(() => { const g = new THREE.Group(); g.visible = false; scene.add(g); ribbon(g); return { g, v: V(), t: 9 } })
  const scrap = new THREE.PlaneGeometry(1, .7, 4, 1), sp = scrap.attributes.position; for (let i = 0; i < sp.count; i++) sp.setZ(i, Math.cos(sp.getX(i) * 3) * .22); scrap.computeVertexNormals()
  const bits = new Bits(scene, scrap, phys({ metalness: 1, roughness: .16, side: THREE.DoubleSide }), 220, { g: 6, drag: 1.5 }), red = new THREE.Color('#ff1734')
  let digits = [' ', ' ', ' ', ' '], hold: { b: B; off: THREE.Vector3; to: THREE.Vector3; far: number; at: THREE.Vector3 } | null = null, turn = 3, pops = 0

  function pop(b: B, at = b.g.position) {
    if (b.f.x < .4 || !b.on) return; sound.pop(); const c = b.g.position.clone()
    for (let k = 0; k < 52; k++) { const a = Math.random() * 6.28, r = Math.random() ** .5 * .9, p = V(c.x + Math.cos(a) * r * .7, c.y + Math.sin(a) * r, c.z), v = p.clone().sub(at).normalize().multiplyScalar(2 + Math.random() * 5); v.z += 1 + Math.random() * 3; v.y += 1; bits.add(p, v, .06 + Math.random() * .17, red, 3.5) }
    for (const o of balloons) if (o !== b) { const d = o.p.clone().sub(c), l = Math.max(d.length(), .6); o.v.addScaledVector(d, 2.8 / l / l); o.tilt.v += (Math.random() - .5) * 5 }
    const s = strays.find((s) => s.t > 3) ?? strays[0]; s.g.position.copy(c).add(b.r.position); s.g.rotation.set(0, 0, 0); s.g.visible = true; s.v.set((Math.random() - .5) * 1.5, .5, 1); s.t = 0
    pops++; setTimeout(() => pops--, 2600); fresh(b, calm ? 0 : .75); if (pops >= 4) for (const o of balloons) { o.full = 1.17; setTimeout(() => o.full = 1, 4200) }
  }
  function fresh(b: B, wait: number) { b.wait = wait; b.f.x = b.f.v = 0; b.v.set(0, 0, 0); b.p.set(b.home.x, -2.2, b.home.z); b.tilt.x = (Math.random() - .5) * .8 }
  const grab = (p: Touch) => { for (const b of balloons) if (b.on && b.f.x > .4) { const h = p.hit(b.m); if (h) return { b, h } } }
  return {
    scene, tilt: .05,
    frame: (tall) => tall ? { w: 3.55, h: 4.75, at: [0, 4.05, 0] } : { w: digits[0] === ' ' ? 6 : 7.5, h: 3, at: [0, 3.15, 0] },
    show(t, instant) {
      balloons.forEach((b, i) => {
        const ch = t.digits[i]; b.on = ch !== ' '; if (b.ch === ch) return
        if (!instant && b.ch.trim() && b.f.x > .4) { const l = leaving[i]; l.m.geometry = b.m.geometry; l.p.copy(b.g.position); l.t = 0; l.s = Math.random() * 6; l.g.visible = true; sound.raspberry(); fresh(b, .55 + i * .15); for (const o of balloons) if (o !== b) o.v.x += (o.p.x - b.p.x) * .25 }
        b.ch = ch; if (b.on) { b.m.geometry = puffGeometry(ch); const f = foot(b.m.geometry); b.r.position.set(f.x, f.y, 0) }
        if (instant) { b.f.x = 1; b.wait = 0; b.p.y = -9 }
      }); digits = t.digits
    },
    act() { for (let k = 0; k < 4; k++) { const b = balloons[turn]; turn = (turn + 3) % 4; if (b.on && b.f.x > .4) { pop(b, b.g.position.clone().add(V(.3, .2, .5))); return } } },
    down(p) { const g = grab(p); if (!g) return false; hold = { b: g.b, off: g.b.p.clone().sub(p.at('z', 0)), to: g.b.p.clone(), far: 0, at: g.h.point }; return true },
    move(p) { if (!hold) return; hold.to.copy(p.at('z', 0)).add(hold.off); hold.far += Math.abs(p.dx) + Math.abs(p.dy) },
    up() { if (hold && hold.far < 9) pop(hold.b, hold.at); hold = null },
    hover(p) { const g = p && grab(p); document.body.style.cursor = ''; if (g && p) { g.b.v.x += clamp(p.dx, -20, 20) * .012; g.b.v.y -= clamp(p.dy, -20, 20) * .008; g.b.tilt.v -= clamp(p.dx, -20, 20) * .02 } },
    tick(dt, t, tall) {
      const pl = places(digits, tall, tall ? 1.66 : 1.68, 2.2, .7)
      balloons.forEach((b, i) => {
        const a = pl.at[i]; b.g.visible = b.on; if (!b.on) return; b.home.set(a.x, (tall ? 4.1 : 3.2) + a.y, tall && i < 2 ? -.12 : (i % 2) * .1); if (b.p.y < -8) b.p.copy(b.home)
        b.wait -= dt; if (b.wait < 0) { const was = b.f.x; if (calm) b.f.x = b.full; else spring(b.f, b.full, 26, 5.2, dt); if (was < .3 && b.f.x >= .3) sound.creak(.9 + i * .1); if (was < .7 && b.f.x >= .7) sound.creak(1.2 + i * .1) }
        const f = clamp(b.f.x, 0, 1.3), held = hold?.b === b && hold.far > 9, to = held ? hold!.to : V(b.home.x, b.home.y + (calm ? 0 : Math.sin(t * .9 + i * 1.7) * .06), b.home.z)
        if (b.wait < 0) { b.v.addScaledVector(to.clone().sub(b.p), (held ? 90 : 9) * dt); b.v.multiplyScalar(Math.exp(-(held ? 12 : 2.4) * dt)); b.p.addScaledVector(b.v, dt) }
        b.tilt.v -= b.v.x * dt * 2.2; spring(b.tilt, 0, 22, 2.6, dt)
        b.g.position.copy(b.p); b.m.scale.set(.42 + .58 * f, .42 + .58 * f, .03 + .97 * f); b.m.visible = f > .02; b.r.position.set(foot(b.m.geometry).x * b.m.scale.x, foot(b.m.geometry).y * b.m.scale.y, tall ? -.3 : 0); b.r.visible = b.wait < 0
        b.g.rotation.set(Math.sin(t * .7 + i) * .04 - .03, Math.sin(t * .6 + i * 2) * .15 + b.v.x * .12, b.tilt.x + Math.sin(t * .8 + i * 1.3) * .03 + [.05, -.04, .05, -.06][i]); b.r.rotation.z = -b.tilt.x * 1.4 - b.v.x * .08
      })
      dots.forEach((m, i) => { m.visible = pl.colon !== null; m.position.set(pl.colon ?? 0, 3.2 + (i ? -.44 : .44) + Math.sin(t * 1.1 + i) * .03, 0); m.rotation.y = Math.sin(t + i) * .3 })
      leaving.forEach((l, i) => { // the old number lets go and tears around the room
        l.t += dt; l.g.visible = l.t < 1.5; if (!l.g.visible) return; const k = l.t, s = Math.max(.1, 1 - k * .62), e = Math.min(1, k * 3)
        l.g.position.set(l.p.x + (Math.sin(k * 7 + l.s) - Math.sin(l.s)) * 1.6 * e, l.p.y + k * k * 2.6 + Math.sin(k * 9 + l.s) * .7 * e, l.p.z + e * 1.2 + Math.cos(k * 8) * .5 * e); l.g.rotation.set(k * 5, k * 3, k * 13 * (i % 2 ? 1 : -1)); l.m.scale.set(s, s, s * Math.max(.05, 1 - k * .8))
      })
      strays.forEach((s) => { s.t += dt; if (!s.g.visible) return; s.v.y -= 5 * dt; s.v.multiplyScalar(Math.exp(-1.2 * dt)); s.g.position.addScaledVector(s.v, dt); s.g.rotation.z += s.v.x * dt * 1.5; s.g.rotation.x += dt * .5; if (s.t > 2.6) s.g.visible = false })
      bits.tick(dt)
    },
  }
}
export default make
