import * as THREE from 'three'
import { type Make, type Touch, V, canvas, clamp, lerp, mesh, phys, std, studio } from '../lib/stage.ts'
import { Rope } from '../lib/rope.ts'
import { random, stroke } from '../lib/digits.ts'
import { places } from '../lib/time.ts'

const N = 64, SHELLS = 13, FACE = V(0, 0, 1), SIZE = 1.2
interface Coat { base: string; dark: string; pale: string; face: string; eye: string; paint: (x: CanvasRenderingContext2D, r: () => number) => void }
const COATS: Coat[] = [
  { base: '#f2963a', dark: '#c9611a', pale: '#fff0dc', face: '#f2963a', eye: '#a9c934', paint(x) { for (let k = 0; k < 15; k++) { x.fillStyle = '#c9611a'; x.beginPath(); x.ellipse(24 + k * 34, 64, 8 + (k % 3) * 2, 42 + (k % 2) * 12, .1, 0, 7); x.fill() } } },
  { base: '#2b2a31', dark: '#17161b', pale: '#fbf8f3', face: '#2b2a31', eye: '#ffd23f', paint(x) { x.fillStyle = '#fbf8f3'; x.beginPath(); x.ellipse(52, 64, 26, 50, 0, 0, 7); x.fill(); x.fillRect(486, 0, 40, 128) } },
  { base: '#fbf4e8', dark: '#e98b35', pale: '#fffaf2', face: '#fbf4e8', eye: '#69b7e8', paint(x, r) { for (let k = 0; k < 11; k++) { x.fillStyle = k % 2 ? '#2f2a2c' : '#ec8c36'; x.beginPath(); x.ellipse(46 + k * 43, 30 + r() * 70, 17 + r() * 14, 20 + r() * 24, r() * 3, 0, 7); x.fill() } } },
  { base: '#8f97a6', dark: '#5d6473', pale: '#e9ecf2', face: '#8f97a6', eye: '#f2a53a', paint(x) { for (let k = 0; k < 19; k++) { x.fillStyle = k % 2 ? '#5d6473' : '#767e8e'; x.beginPath(); x.ellipse(20 + k * 27, 64, 5 + (k % 3), 50, -.12, 0, 7); x.fill() } } },
]
/** Fur as stacked see-through layers; each instance is one layer further out. */
function fur(o: THREE.MeshStandardMaterialParameters, length: number, nx: number, ny: number) {
  const m = std({ roughness: .95, envMapIntensity: .7, ...o })
  m.onBeforeCompile = (s) => {
    s.vertexShader = 'attribute float shell; varying float vS; varying vec2 vF;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nvS=shell; vF=uv; transformed+=normal*shell*${length.toFixed(3)}; transformed.y-=shell*shell*${(length * .35).toFixed(3)};`)
    s.fragmentShader = 'varying float vS; varying vec2 vF; float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec2 g=vF*vec2(${nx}.,${ny}.); vec2 c=floor(g); vec2 f=fract(g)-.5; float h=h21(c); if(vS>.01){ if(h<vS*.92+.04) discard; if(length(f-(vec2(h21(c+7.),h21(c+3.))-.5)*.3)>.62*(1.-vS*.75)) discard; } diffuseColor.rgb*=mix(.5,1.12,vS)*(.88+.24*h);`)
  }; m.customProgramCacheKey = () => `fur${length}${nx}${ny}`; return m
}
function shells(g: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D) {
  g.setAttribute('shell', new THREE.InstancedBufferAttribute(Float32Array.from({ length: SHELLS }, (_, i) => i / (SHELLS - 1)), 1)); const a = new THREE.InstancedMesh(g, m, SHELLS), I = new THREE.Matrix4(); for (let i = 0; i < SHELLS; i++) a.setMatrixAt(i, I); a.receiveShadow = true; a.frustumCulled = false; parent.add(a); return a
}

const make: Make = ({ renderer, sound, calm }) => {
  const scene = studio(renderer, '#c9b8ff', { flat: true, key: 2.6, env: .75, dark: '#5a4a90', light: [-4, 7, 10], span: 6, soft: 7 }), rnd = random(5)
  const rug = canvas(1024, 1024, (x) => { x.fillStyle = '#c9b8ff'; x.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 1024; i += 8) for (let j = 0; j < 1024; j += 8) { x.fillStyle = `rgba(${(i / 8 + j / 8) % 2 ? '255,255,255' : '88,60,170'},${.05 + rnd() * .1})`; x.fillRect(i, j, 7, 7) } }); rug.wrapS = rug.wrapT = THREE.RepeatWrapping; rug.repeat.set(22, 22); const gm = scene.userData.ground.material; gm.map = rug; gm.color.set('#fff')
  const pink = std({ color: '#f59aa8', roughness: .5 }), ink = std({ color: '#1b1420', roughness: .4 }), white = phys({ color: '#fff', roughness: .15, clearcoat: 1 }), hair = std({ color: '#fff', roughness: .6 })
  const cats = COATS.map((c, n) => {
    const root = new THREE.Group(); scene.add(root); const map = canvas(512, 128, (x) => { x.fillStyle = c.base; x.fillRect(0, 0, 512, 128); x.filter = 'blur(2.500px)'; c.paint(x, rnd) }), rope = new Rope(N, 16), body = shells(rope.g, fur({ map }, .085, 260, 74), root)
    const solid = mesh(rope.g, std({ map, roughness: 1 }), root); solid.frustumCulled = false
    const head = new THREE.Group(); root.add(head); const hg = new THREE.SphereGeometry(.37, 36, 24); hg.scale(1.14, .96, .82); const hm = std({ color: c.face, roughness: 1 }); mesh(hg, hm, head); shells(hg.clone(), fur({ color: c.face }, .07, 90, 60), head)
    const ears = [-1, 1].map((s) => { const e = new THREE.Group(); e.position.set(s * .25, .27, .02); e.rotation.z = -s * .34; head.add(e); const g = new THREE.ConeGeometry(.16, .3, 4, 4); g.rotateY(Math.PI / 4); g.scale(1, 1, .5); mesh(g, std({ color: c.face, roughness: 1 }), e, 0, .06, 0); const i = new THREE.ConeGeometry(.1, .21, 3); i.scale(1, 1, .3); mesh(i, pink, e, 0, .035, .075); return e })
    if (n === 0 || n === 3) for (const x of [-.09, 0, .09]) { const s = mesh(new THREE.CapsuleGeometry(.018, .11, 4, 8), std({ color: c.dark, roughness: 1 }), head, x, .27 - Math.abs(x) * .3, .315); s.rotation.x = -.62; s.rotation.z = -x * 1.6 }
    if (n === 2) { const p = mesh(new THREE.SphereGeometry(.17, 20, 16), std({ color: '#ec8c36', roughness: 1 }), head, .2, .17, .2); p.scale.set(1, 1, .72) }
    const muzzle = std({ color: c.pale, roughness: 1 }); for (const s of [-1, 1]) { const m = mesh(new THREE.SphereGeometry(.105, 20, 16), muzzle, head, s * .075, -.115, .335); m.scale.set(1, .8, .75) } const nose = mesh(new THREE.SphereGeometry(.04, 16, 12), pink, head, 0, -.045, .42); nose.scale.set(1.25, .8, .7)
    const wg = new THREE.CylinderGeometry(.004, .002, .42, 4); for (const s of [-1, 1]) for (const k of [-1, 0, 1]) { const w = mesh(wg, n === 2 ? ink : hair, head, s * .32, -.11 + k * .035, .36); w.rotation.z = s * (Math.PI / 2 + k * .16); w.rotation.y = -s * .3; w.castShadow = false }
    const eyes = [-1, 1].map((s) => { const g = new THREE.Group(); g.position.set(s * .165, .055, .3); g.rotation.y = s * .32; head.add(g); const shut = mesh(new THREE.TorusGeometry(.062, .013, 8, 20, Math.PI), n === 1 ? std({ color: '#fbe9c8' }) : ink, g, 0, 0, .045); shut.castShadow = false; const open = new THREE.Group(); g.add(open); const b = mesh(new THREE.SphereGeometry(.085, 24, 18), phys({ color: c.eye, roughness: .08, clearcoat: 1 }), open); b.scale.z = .55; const pu = mesh(new THREE.SphereGeometry(.05, 20, 14), ink, open, 0, 0, .026); pu.scale.set(.72, 1.1, .5); const gl = mesh(new THREE.SphereGeometry(.014, 10, 8), white, open, -.02, .035, .055); gl.castShadow = false; return { shut, open, pu } })
    const paws = [0, 1, 2, 3].map(() => { const p = mesh(new THREE.CapsuleGeometry(.088, .13, 6, 16), std({ color: n === 3 ? c.base : c.pale, roughness: 1 }), root); return p })
    return { n, c, root, rope, body, head, ears, eyes, paws, pts: Array.from({ length: N }, () => V(0, 0, .3)), from: [] as THREE.Vector2[], to: [] as THREE.Vector2[], ch: '', t: 9, wake: 0, pet: -1, bliss: 0, bump: 0, twitch: 0, on: true, at: V(), seed: rnd() * 9, love: 0 }
  }); type Cat = typeof cats[number]
  const colon = [0, 1].map(() => { const g = new THREE.Group(); scene.add(g); mesh(new THREE.SphereGeometry(.2, 28, 20), std({ color: '#ff5d7d', roughness: .9 }), g, 0, 0, .2); for (let k = 0; k < 14; k++) { const r = mesh(new THREE.TorusGeometry(.2, .018, 6, 36), std({ color: k % 2 ? '#ff7d97' : '#f04468', roughness: 1 }), g, 0, 0, .2); r.rotation.set(k * .5, k * .9, 0) } return g })
  let digits = [' ', ' ', ' ', ' '], look = V(0, 0, 3), held: Cat | null = null, turn = 0, purr = 0
  const near = (p: Touch) => { const a = p.at('z', .3); let best: Cat | null = null, bi = 0, bd = .5; for (const c of cats) if (c.on) { c.pts.forEach((q, i) => { const d = Math.hypot(q.x - a.x, q.y - a.y); if (d < bd) { bd = d; best = c; bi = i } }); const d = Math.hypot(c.head.position.x - a.x, c.head.position.y - a.y); if (d < bd + .05) { bd = d; best = c; bi = 0 } } return best ? { c: best as Cat, i: bi } : null }
  const stroked = (c: Cat, i: number) => { c.bump = lerp(c.bump, i, .5); c.pet = .35; c.bliss = 1.6; c.love += .02; if (purr <= 0) { purr = .85; sound.purr() } }
  return {
    scene, tilt: 0,
    frame: (tall) => tall ? { w: 3.8, h: 5.25, at: [0, .06, 0] } : { w: digits[0] === ' ' ? 6.6 : 8.4, h: 3, at: [0, .06, 0] },
    show(t, instant) {
      cats.forEach((c, i) => { const ch = t.digits[i]; c.on = c.root.visible = ch !== ' '; if (!c.on) { c.ch = ch; return } if (c.ch === ch) return
        c.from = c.ch.trim() ? stroke(c.ch, N) : stroke(ch, N); c.to = stroke(ch, N); c.ch = ch; if (instant || calm) { c.from = c.to; c.t = 9 } else { c.t = -i * .12; c.wake = 2.6; if (i === 3) sound.chirp() } }); digits = t.digits
    },
    act() { const on = cats.filter((c) => c.on), c = on[turn++ % on.length]; let i = 0; const go = () => { stroked(c, i); i += 3; if (i < N) setTimeout(go, 38); else { c.wake = 1.8; sound.chirp() } }; go() },
    down(p) { const h = near(p); if (!h) return false; held = h.c; h.c.twitch = 1; h.c.wake = Math.max(h.c.wake, 1.5); stroked(h.c, h.i); if (Math.random() < .5) sound.chirp(); return true },
    move(p) { const h = near(p); if (h && held) { stroked(h.c, h.i); h.c.wake = 0 } look.copy(p.at('z', 1)) },
    up() { held = null }, hover(p) { if (!p) return; look.copy(p.at('z', 1)); const h = near(p); if (h && Math.abs(p.dx) + Math.abs(p.dy) > 14) h.c.twitch = Math.max(h.c.twitch, .6) },
    tick(dt, t, tall) {
      const pl = places(digits, tall, tall ? 1.86 : 1.84, 2.62, .72); purr -= dt
      cats.forEach((c, n) => {
        if (!c.on) return; const q = pl.at[n]; c.at.lerp(V(q.x, q.y, 0), c.at.lengthSq() ? 1 - Math.exp(-dt * 6) : 1); c.t += dt; c.wake -= dt; c.pet -= dt; c.bliss -= dt; c.twitch = Math.max(0, c.twitch - dt * 1.6); const moving = c.t < 2
        for (let i = 0; i < N; i++) {
          const u = i / (N - 1), k = clamp((c.t - u * .75) / .8, 0, 1), e = k * k * (3 - 2 * k), a = c.from[i], b = c.to[i], tail = Math.max(0, (u - .8) / .2), wag = calm ? 0 : Math.sin(t * (c.bliss > 0 ? 5 : 1.6) + c.seed + u * 5) * tail * tail * (c.bliss > 0 ? .16 : .07), creep = moving ? Math.sin(u * 14 - c.t * 9) * .09 * Math.sin(k * Math.PI) : 0
          const j = Math.min(i + 1, N - 1), h = Math.max(i - 1, 0), tx = c.to[j].x - c.to[h].x, ty = c.to[j].y - c.to[h].y, l = Math.hypot(tx, ty) || 1
          c.pts[i].set(c.at.x + lerp(a.x, b.x, e) * SIZE - ty / l * (wag + creep), c.at.y + lerp(a.y, b.y, e) * SIZE + tx / l * (wag + creep), .27 - tail * .13 + Math.sin(k * Math.PI) * .18)
        }
        const breathe = calm ? 0 : Math.sin(t * 1.7 + c.seed)
        c.rope.update(c.pts, (i) => { const u = i / (N - 1), taper = u > .74 ? lerp(1, .36, clamp((u - .74) / .16, 0, 1)) : 1, neck = Math.min(1, .74 + u * 2.4), pet = c.pet > 0 ? .055 * Math.exp(-(((i - c.bump) / 5) ** 2)) : 0; return (.238 * taper * neck * (1 + breathe * .035 * Math.sin(u * Math.PI)) + pet) * (i === N - 1 ? .5 : 1) }, FACE)
        const p0 = c.pts[0], p5 = c.pts[6], want = Math.atan2(-(p0.x - p5.x), p0.y - p5.y), up = clamp(want > 2 ? want - Math.PI : want < -2 ? want + Math.PI : want, -1, 1) * .42, awake = c.wake > 0 && c.bliss <= 0 || moving
        c.head.position.set(p0.x, p0.y, .42 + (awake ? .1 : 0)); c.head.rotation.z = lerp(c.head.rotation.z, up + Math.sin(c.twitch * 14) * c.twitch * .06, .2); const lx = clamp((look.x - p0.x) * .16, -.4, .4), ly = clamp((look.y - p0.y) * .16, -.35, .35)
        c.head.rotation.y = lerp(c.head.rotation.y, awake ? lx : 0, .12); c.head.rotation.x = lerp(c.head.rotation.x, awake ? -ly : c.bliss > 0 ? -.22 : .12, .12)
        const blink = Math.sin(t * .9 + c.seed * 3) > .985; for (const e of c.eyes) { e.open.visible = awake && !blink; e.shut.visible = !e.open.visible; e.shut.rotation.z = c.bliss > 0 ? 0 : Math.PI; e.pu.position.x = lx * .06; e.pu.position.y = ly * .06 }
        c.ears.forEach((e, k) => { e.rotation.x = Math.sin(c.twitch * 26 + k) * c.twitch * .35 + (calm ? 0 : Math.max(0, Math.sin(t * .7 + c.seed + k * 2) - .97) * 9 * Math.sin(t * 40)) })
        c.paws.forEach((p, k) => { const i = k < 2 ? 11 : 42, s = k % 2 ? 1 : -1, a = c.pts[i], b = c.pts[i + 2], tx = b.x - a.x, ty = b.y - a.y, l = Math.hypot(tx, ty) || 1, out = .25; p.position.set(a.x - ty / l * s * out, a.y + tx / l * s * out, .13); p.rotation.set(0, 0, Math.atan2(-tx * 0 - (-ty * s), tx * s) + (k < 2 ? .35 : -.35) * s) })
      })
      colon.forEach((g, i) => { g.visible = pl.colon !== null; g.position.set((pl.colon ?? 0) + Math.sin(t * .5 + i) * .02, i ? -.45 : .45, 0); g.rotation.z = Math.sin(t * .4 + i * 2) * .3 })
    },
  }
}
export default make
