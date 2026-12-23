import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { type Make, type Touch, Bits, V, Wisps, canvas, clamp, lerp, mesh, phys, spring, std, studio } from '../lib/stage.ts'
import { random } from '../lib/digits.ts'

const S = 200, R = 1.3 // outline canvas: S pixels across, covering -R..R
const outline = (x: CanvasRenderingContext2D) => { x.beginPath(); x.moveTo(-.82, -1); x.quadraticCurveTo(-1, -1, -1, -.82); x.lineTo(-.96, .2); x.bezierCurveTo(-1.28, .42, -1.2, 1.02, -.62, 1.02); x.bezierCurveTo(-.3, 1.14, .3, 1.14, .62, 1.02); x.bezierCurveTo(1.2, 1.02, 1.28, .42, .96, .2); x.lineTo(1, -.82); x.quadraticCurveTo(1, -1, .82, -1); x.closePath(); x.fill() }
function trace(a: Uint8ClampedArray) { // marching squares on the alpha channel: closed outlines in slice units
  const v = (i: number, j: number) => i < 0 || j < 0 || i >= S || j >= S ? 0 : a[(j * S + i) * 4 + 3], next = new Map<string, [number, number]>(), T = 127.5
  const key = (p: number[]) => p[0].toFixed(3) + ',' + p[1].toFixed(3), mix = (p: number, q: number) => (T - p) / (q - p)
  for (let j = -1; j < S; j++) for (let i = -1; i < S; i++) {
    const tl = v(i, j), tr = v(i + 1, j), br = v(i + 1, j + 1), bl = v(i, j + 1), k = (tl > T ? 8 : 0) | (tr > T ? 4 : 0) | (br > T ? 2 : 0) | (bl > T ? 1 : 0); if (!k || k === 15) continue
    const n: [number, number] = [i + mix(tl, tr), j], e: [number, number] = [i + 1, j + mix(tr, br)], s: [number, number] = [i + mix(bl, br), j + 1], w: [number, number] = [i, j + mix(tl, bl)]
    const seg: Record<number, [number, number][]> = { 1: [w, s], 2: [s, e], 3: [w, e], 4: [e, n], 5: [w, n, e, s], 6: [s, n], 7: [w, n], 8: [n, w], 9: [n, s], 10: [n, e, s, w], 11: [n, e], 12: [e, w], 13: [e, s], 14: [s, w] }
    const g = seg[k]; for (let q = 0; q < g.length; q += 2) next.set(key(g[q]), g[q + 1])
  }
  const loops: THREE.Vector2[][] = []
  while (next.size) { const [k0] = next.keys(); let k = k0; const loop: THREE.Vector2[] = []; while (next.has(k)) { const p = next.get(k)!; next.delete(k); loop.push(new THREE.Vector2((p[0] / (S - 1) * 2 - 1) * R, (p[1] / (S - 1) * 2 - 1) * R)); k = key(p) } if (loop.length > 14) loops.push(loop.filter((_, i) => i % 2 === 0)) }
  return loops
}

const make: Make = ({ renderer, sound, calm, date }) => {
  const scene = studio(renderer, '#5cb8ff', { key: 3.2, env: .95, dark: '#0a2a4a', light: [-4, 9, 6] })
  const crust = new THREE.Color('#8f4c17'), crumb = new THREE.Color('#f3cf8e'), sideMat = std({ vertexColors: true, roughness: .85 })
  let edge: THREE.Vector2[] = []
  function shapeOf(bites: THREE.Vector2[]) {
    const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d', { willReadFrequently: true })!; x.setTransform((S - 1) / 2 / R, 0, 0, (S - 1) / 2 / R, (S - 1) / 2, (S - 1) / 2); outline(x); x.globalCompositeOperation = 'destination-out'
    for (const b of bites) { x.beginPath(); x.arc(b.x, b.y, .34, 0, 7); x.fill(); for (let k = 0; k < 11; k++) { const a = k / 11 * 6.283 + b.x * 9; x.beginPath(); x.arc(b.x + Math.cos(a) * .31, b.y + Math.sin(a) * .31, .125, 0, 7); x.fill() } }
    const loops = trace(x.getImageData(0, 0, S, S).data); if (!bites.length) edge = loops[0]
    const area = loops.map((l) => THREE.ShapeUtils.area(l)), big = area.reduce((a, b) => Math.abs(b) > Math.abs(a) ? b : a, 0), shapes = loops.filter((_, i) => area[i] * big > 0).map((l) => new THREE.Shape(l))
    loops.forEach((l, i) => { if (area[i] * big < 0) shapes[0]?.holes.push(new THREE.Path(l)) }); if (!shapes.length) return null
    const g = new THREE.ExtrudeGeometry(shapes, { depth: .18, bevelThickness: .05, bevelSize: .035, bevelOffset: -.03, bevelSegments: 4 }); g.translate(0, 0, -.09)
    const p = g.attributes.position, col = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { let d = 9; if (bites.length) { const X = p.getX(i), Y = p.getY(i); for (const e of edge) d = Math.min(d, (e.x - X) ** 2 + (e.y - Y) ** 2) } else d = 0; (d < .009 ? crust : crumb).toArray(col, i * 3) }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g
  }
  const whole = shapeOf([])!
  let dark = 2 // the dial, 0 pale to 4 charcoal
  function bake(txt: string, size = 768, level = dark, seed = 1) {
    const r = random(seed + txt.length * 31 + (+txt.replace(':', '') || 0)), k = size / 768, tone = [['#f8dfa6', '#f0cb82', '#dba254', '#b9772f', '#8d5a24'], ['#f0c97f', '#e8b55f', '#cf8a3c', '#a05f22', '#6d3a12'], ['#e9b566', '#dd9c48', '#b96f28', '#8a4a17', '#4a1d06'], ['#bd7a35', '#a9652a', '#7f4417', '#55290c', '#260c02'], ['#4a2c17', '#3b210f', '#28140a', '#170a04', '#c98a45']][level]
    const spots = Array.from({ length: 5200 }, () => [r() * 768, r() * 768, r() ** 5 * 11 + 1, .4 + r() * .6, r() * 3, r(), r()])
    const map = canvas(size, size, (x) => {
      x.scale(k, k); const g = x.createRadialGradient(384, 400, 60, 384, 400, 500); g.addColorStop(0, tone[0]); g.addColorStop(.6, tone[1]); g.addColorStop(.85, tone[2]); g.addColorStop(1, tone[3]); x.fillStyle = g; x.fillRect(0, 0, 768, 768)
      for (let i = 0; i < 240; i++) { const q = 20 + r() * 70, a = r() * 768, d = r() * 768, f = x.createRadialGradient(a, d, 0, a, d, q); f.addColorStop(0, r() < .5 ? 'rgba(130,66,16,.16)' : 'rgba(255,222,150,.15)'); f.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = f; x.fillRect(a - q, d - q, q * 2, q * 2) }
      x.font = `${txt.length > 2 ? 250 : 500}px "Bagel Fat One"`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = tone[4]; x.shadowBlur = 34 * k; x.fillStyle = tone[4]; x.fillText(txt, 384, 408); x.shadowBlur = 12 * k; x.fillText(txt, 384, 408); x.shadowBlur = 0
      for (const [a, d, q, e, o, c, z] of spots) { x.fillStyle = `rgba(${c < .55 ? '78,34,6' : '255,226,165'},${.12 + z * .2})`; x.beginPath(); x.ellipse(a, d, q, q * e, o, 0, 7); x.fill() }
    }), bump = canvas(size / 2, size / 2, (x) => { x.scale(k / 2, k / 2); x.fillStyle = '#999'; x.fillRect(0, 0, 768, 768); for (const [a, d, q, e, o, c, z] of spots) { x.fillStyle = c < .7 ? `rgba(0,0,0,${.25 + z * .4})` : 'rgba(255,255,255,.35)'; x.beginPath(); x.ellipse(a, d, q, q * e, o, 0, 7); x.fill() } }, false)
    for (const m of [map, bump]) { m.repeat.set(1 / 2.3, 1 / 2.3); m.offset.set(.5, .5) }
    return std({ map, bumpMap: bump, bumpScale: 5, roughness: .92 })
  }
  // toaster
  const enamel = phys({ color: '#ffd21f', roughness: .2, clearcoat: 1, clearcoatRoughness: .03 }), chrome = std({ color: '#ffd8ae', metalness: 1, roughness: .1 }), black = std({ color: '#1d1713', roughness: .45 }), glow = std({ color: '#1a0f08', emissive: '#ff4a00', emissiveIntensity: 0, roughness: 1 })
  const T = new THREE.Group(); scene.add(T); const rb = (w: number, h: number, d: number, r: number, m: THREE.Material, x: number, y: number, z: number, p: THREE.Object3D = T) => mesh(new RoundedBoxGeometry(w, h, d, 6, r), m, p, x, y, z)
  rb(5.2, 1.8, 1.75, .5, enamel, 0, 1.18, 0); rb(4.75, .14, 1.2, .06, chrome, 0, 2.07, 0); rb(5.34, .22, 1.86, .1, chrome, 0, .3, 0); for (const s of [-1, 1]) { rb(.34, 1.5, 1.5, .16, chrome, s * 2.62, 1.12, 0); rb(.5, .14, 1.2, .07, black, s * 1.95, .12, 0) }
  for (const s of [-1, 1]) { rb(2.24, .07, .5, .03, chrome, s * 1.17, 2.135, 0); mesh(new THREE.PlaneGeometry(2.1, .36), glow, T, s * 1.17, 2.175, 0).rotation.x = -Math.PI / 2 }
  rb(.05, .95, .16, .02, black, 2.8, 1.2, .1); const lever = rb(.46, .2, .56, .09, black, 3, 1.6, .1)
  const knob = new THREE.Group(); knob.position.set(1.85, 1.02, .88); T.add(knob); mesh(new THREE.CylinderGeometry(.3, .33, .07, 48), chrome, knob).rotation.x = Math.PI / 2; mesh(new THREE.CylinderGeometry(.22, .25, .2, 48), black, knob, 0, 0, .1).rotation.x = Math.PI / 2; rb(.05, .18, .03, .015, chrome, 0, .09, .21, knob)
  const ticks = [-2, -1, 0, 1, 2].map((k) => { const m = mesh(new THREE.CircleGeometry(.028 + (k + 2) * .009, 16), std({ color: '#5a3200' }), T, 1.85 + Math.sin(k * .62) * .47, 1.02 + Math.cos(k * .62) * .47, .878); m.castShadow = false; return m })
  // slices
  interface Slice { g: THREE.Group; m: THREE.Mesh; txt: string; y: { x: number; v: number }; wait: number; bites: THREE.Vector2[]; shake: number; on: boolean; toss: { t: number; from: THREE.Vector3 } | null }
  const slices: Slice[] = [0, 1].map(() => { const g = new THREE.Group(); scene.add(g); const m = mesh(whole, [std({}), sideMat], g); return { g, m, txt: '', y: { x: .9, v: 0 }, wait: 0, bites: [], shake: 0, on: false, toss: null } })
  const pile = new THREE.Group(); scene.add(pile); const stale: THREE.Mesh[] = []; const d0 = date(), blank = bake('00', 384)
  const lay = (m: THREE.Mesh, i: number) => { m.rotation.set(-Math.PI / 2, 0, [.3, -.5, .2, -.15, .25, .05][m.userData.n % 6]); m.userData.y = .16 + i * .3; m.position.set((m.userData.n % 2) * .1, m.userData.y, (m.userData.n % 3) * .06) }
  for (let k = 4; k >= 0; k--) { const m = new THREE.Mesh(whole, [k ? blank : bake(`${(d0.getMinutes() + 59) % 60}`.padStart(2, '0'), 512), sideMat]); m.castShadow = m.receiveShadow = true; m.userData.n = 4 - k; pile.add(m); stale.push(m); lay(m, 4 - k) }
  const butter = rb(.62, .56, .16, .07, phys({ color: '#ffe45e', roughness: .3, clearcoat: .7 }), 0, 0, 0, pile); butter.rotation.set(-Math.PI / 2, 0, .4)
  const crumbs = new Bits(scene, new THREE.DodecahedronGeometry(.5, 0), std({ roughness: 1 }), 160, { g: 12, drag: .4 }), smoke = new Wisps(scene, 26, '#ffffff', .5, V(0, 1.1, 0)), crumbC = [new THREE.Color('#e0a350'), new THREE.Color('#8f4c17'), new THREE.Color('#f3cf8e')]
  let heat = 0, tall = false, puff = 0
  const SLOT = 1.0, UP = 3.72 // heights of a slice in the slot and on show

  function insert(s: Slice, txt: string, wait: number) { (s.m.material as THREE.Material[])[0].dispose(); s.m.material = [bake(txt), sideMat]; if (s.m.geometry !== whole) s.m.geometry.dispose(); s.m.geometry = whole; s.txt = txt; s.bites = []; s.y.x = SLOT; s.y.v = 0; s.wait = wait; s.toss = null; heat = Math.max(heat, wait); s.g.visible = true }
  function spray(p: THREE.Vector3, n: number, f = 1) { for (let k = 0; k < n; k++) crumbs.add(p.clone().add(V((Math.random() - .5) * .4, (Math.random() - .5) * .4, .15)), V((Math.random() - .5) * 3 * f, Math.random() * 2.4 * f, .6 + Math.random() * 2 * f), .025 + Math.random() * .07, crumbC[k % 3], 3) }
  function bite(s: Slice, at: THREE.Vector2) {
    if (s.wait > 0 || s.toss || !s.on) return; sound.crunch(); s.bites.push(at); s.shake = 1; spray(s.g.localToWorld(V(at.x, at.y, .1)), 20)
    const g = s.bites.length > 5 ? null : shapeOf(s.bites); if (g) { if (s.m.geometry !== whole) s.m.geometry.dispose(); s.m.geometry = g } else { spray(s.g.position, 30, 1.4); insert(s, s.txt, 1.1); sound.tock(.7) }
  }
  const pick = (p: Touch) => { for (const s of slices) if (s.on && !s.toss) { const h = p.hit(s.m); if (h) return { s, at: s.g.worldToLocal(h.point.clone()) } } }
  return {
    scene, tilt: .1,
    frame: (t) => t ? { w: 5.7, h: 5.6, at: [.05, 2.65, 0] } : { w: 9.7, h: 5.25, at: [1.05, 2.55, 0] },
    show(t, instant) {
      [t.digits.slice(0, 2).join('').trim(), t.digits.slice(2).join('')].forEach((txt, i) => {
        const s = slices[i]; s.on = true; if (s.txt === txt) return
        if (instant) { insert(s, txt, 0); s.y.x = UP; heat = 0; return }
        if (i === 1) { // last minute goes on the pile
          const m = new THREE.Mesh(s.m.geometry, s.m.material); m.castShadow = m.receiveShadow = true; m.userData = { n: stale.at(-1)!.userData.n + 1, from: pile.worldToLocal(s.g.position.clone()), t: 0 }; pile.add(m); stale.push(m); const old = stale.shift()!; pile.remove(old); s.m.material = [std({}), sideMat]; s.m.geometry = whole
        } else spray(s.g.position, 24)
        insert(s, txt, 1.5 - i * .2); sound.tock(.6)
      })
    },
    act() { const s = slices[slices[1].bites.length > slices[0].bites.length ? 0 : 1], k = s.bites.length, a = [.6, 2.5, -.5, 3.7, 1.55, -1.5][k % 6]; bite(s, new THREE.Vector2(Math.cos(a) * .95, Math.sin(a) * .95)) },
    down(p) { if (p.hit(knob)) { dark = (dark + 1) % 5; sound.click(.6 + dark * .15); slices.forEach((s, i) => s.on && insert(s, s.txt, .9 + i * .18)); return true } const h = pick(p); if (h) { bite(h.s, new THREE.Vector2(h.at.x, h.at.y)); return true } if (p.hit(T)) { slices.forEach((s, i) => { if (s.on) insert(s, s.txt, .8 + i * .15) }); sound.tock(.6); return true } return false },
    tick(dt, t, isTall) {
      tall = isTall; heat = Math.max(0, heat - dt); const hot = heat > 0; glow.emissiveIntensity = lerp(glow.emissiveIntensity, hot ? 5 : 0, 1 - Math.exp(-dt * (hot ? 5 : 2))); lever.position.y = lerp(lever.position.y, hot ? .82 : 1.6, 1 - Math.exp(-dt * (hot ? 18 : 40))); T.scale.y = lerp(T.scale.y, 1, .2)
      knob.rotation.z = lerp(knob.rotation.z, (2 - dark) * .62, 1 - Math.exp(-dt * 12)); ticks.forEach((m, k) => m.scale.setScalar(k === dark ? 1.5 : 1))
      if (!calm && (hot || dark === 4) && (puff -= dt) < 0) { puff = dark > 2 ? .09 : .2; smoke.add(V((Math.random() - .5) * 4, 2.4, 0), .5 + Math.random() * .5, 1.6) }
      slices.forEach((s, i) => {
        s.g.visible = s.on; const was = s.wait; s.wait -= dt; if (s.wait > 0) { s.y.x = SLOT; s.y.v = 0 } else { if (was > 0) { s.y.v = 13; T.scale.y = 1.05; sound.ping(); spray(V(i ? 1.17 : -1.17, 2.3, 0), 10) } if (calm) s.y.x = UP; else spring(s.y, UP, 46, 6.6, dt) }
        const a = clamp((s.y.x - 1.6) / 1.6, 0, 1); s.shake = Math.max(0, s.shake - dt * 3); s.g.position.set(i ? 1.19 : -1.19, s.y.x + (calm ? 0 : Math.sin(t * 1.4 + i * 1.8) * .05 * a), a * .12)
        s.g.rotation.set(-.04 * a, Math.sin(t + i * 2) * .1 * a + Math.sin(s.shake * 20) * s.shake * .15, ((i ? -.06 : .08) + Math.sin(t * 1.1 + i) * .025) * a + Math.sin(s.shake * 26) * s.shake * .06); s.g.scale.setScalar(lerp(1, 1.08, a))
      })
      pile.position.set(tall ? -1.75 : 4.95, 0, tall ? 2.5 : .4); pile.scale.setScalar(tall ? .56 : .84); let peak = 0
      stale.forEach((m, i) => { const u = m.userData; if (u.t !== undefined) { u.t += dt * 1.5; const k = Math.min(u.t, 1), y = .16 + i * .3; m.position.lerpVectors(u.from, V(.05, y, .06), k); m.position.y += Math.sin(k * Math.PI) * 1.6; m.rotation.set(-Math.PI / 2 * k - Math.PI * 2 * k, 0, k * .2); if (k === 1) { delete u.t; lay(m, i); sound.tock(.8, .3); for (const o of stale) o.position.x += (Math.random() - .5) * .05 } } else { m.position.y = lerp(m.position.y, .16 + i * .3, 1 - Math.exp(-dt * 10)); peak = m.position.y } })
      butter.position.set(.1, lerp(butter.position.y, peak + .26, .3), .1); crumbs.tick(dt); smoke.tick(dt)
    },
  }
}
export default make
