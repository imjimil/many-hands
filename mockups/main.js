import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { balloonGeometry } from './balloon.js'
// Throwaway mockup: judges look and feel only. The real build starts from the plan, not from this file.
const $ = s => document.querySelector(s), q = new URLSearchParams(location.search), calm = matchMedia('(prefers-reduced-motion:reduce)').matches
await Promise.all([document.fonts.load('40px "Bagel Fat One"', '0123456789'), document.fonts.load('700 18px "Instrument Sans Variable"')])
const now = () => { if (q.get('at')) return q.get('at'); const d = new Date(); return `${d.getHours()}`.padStart(2, '0') + ':' + `${d.getMinutes()}`.padStart(2, '0') }
const renderer = new THREE.WebGLRenderer({ canvas: $('#stage'), antialias: true, preserveDrawingBuffer: q.has('shot') })
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.toneMapping = THREE.NeutralToneMapping; renderer.shadowMap.enabled = true; renderer.setScissorTest(true)
const pmrem = new THREE.PMREMGenerator(renderer), lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp
const std = o => new THREE.MeshStandardMaterial(o), phys = o => new THREE.MeshPhysicalMaterial(o)
const mesh = (g, m, parent, x = 0, y = 0, z = 0) => { const a = new THREE.Mesh(g, m); a.position.set(x, y, z); a.castShadow = a.receiveShadow = true; parent.add(a); return a }
const tube = (pts, r, m, parent, seg = 80) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg, r, 8), m, parent)
const portrait = () => innerWidth / innerHeight < .8

function studio(color, { floor = 0, key = 3, env = 1, dark = '#222', light = [-4, 7, 7] } = {}) {
  const scene = new THREE.Scene(), room = new THREE.Scene(), box = (w, h, x, y, z, c, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m) }
  room.background = new THREE.Color(color).multiplyScalar(.75)
  box(5, 9, -9, 3, 5, '#fff', 9); box(12, 3, 0, 10, 2, '#fff', 7); box(1.2, 10, 8, 1, 6, '#fff', 11); box(5, 12, 11, 0, -1, dark, 1); box(3, 12, -3.4, 0, 11, dark, 1); box(20, 7, 0, -9, 4, dark, 1)
  scene.environment = pmrem.fromScene(room, .015).texture; scene.environmentIntensity = env
  scene.background = new THREE.Color(color)
  const sun = new THREE.DirectionalLight('#fff', key); sun.position.set(...light); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.normalBias = .03; sun.shadow.bias = -.0004
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, far: 30 }); scene.add(sun)
  const prof = [[40, 0]]; for (let i = 0; i <= 16; i++) { const a = i / 16 * Math.PI / 2; prof.push([-3.2 - Math.sin(a) * 2.5, 2.5 - Math.cos(a) * 2.5]) } prof.push([-5.7, 26])
  const g = new THREE.PlaneGeometry(1, 1, 1, prof.length - 1), p = g.attributes.position; prof.forEach(([z, y], i) => { p.setXYZ(i * 2, 40, y + floor, z); p.setXYZ(i * 2 + 1, -40, y + floor, z) }); g.computeVertexNormals()
  const cyc = new THREE.Mesh(g, std({ color, roughness: .95, side: 2, envMapIntensity: .6 })); cyc.receiveShadow = true; scene.add(cyc)
  return scene }

const foot = g => g.userData.foot ??= (() => { const p = g.attributes.position; let y = 9, x = 0, n = 0; for (let i = 0; i < p.count; i++) y = Math.min(y, p.getY(i)); for (let i = 0; i < p.count; i++) if (p.getY(i) < y + .03) { x += p.getX(i); n++ } return { x: x / n, y: y - .03 } })()
function hotAir() {
  const scene = studio('#ff8fb1', { floor: -2.6, key: 2.2, env: 1.15, dark: '#4a0014' }), foil = phys({ color: '#f0122d', metalness: 1, roughness: .13, clearcoat: .6, clearcoatRoughness: .05 }), ribbon = std({ color: '#c50d24', roughness: .35, metalness: .4 })
  const slots = [0, 1, 2, 3].map(i => { const g = new THREE.Group(); scene.add(g); const m = mesh(balloonGeometry('0'), foil, g); g.userData = { m, ch: '', f: 0, to: 1, wait: i * .12, v: 0 }
    const pts = []; for (let k = 0; k <= 60; k++) { const t = k / 60, r = .02 + .13 * t; pts.push([Math.sin(t * 34) * r, -t * 2.6, Math.cos(t * 34) * r]) } const r = tube(pts, .016, ribbon, g, 420); g.userData.r = r; r.castShadow = false; mesh(new THREE.ConeGeometry(.07, .13, 14), foil, r, 0, .02, 0); return g })
  const dots = [.42, -.42].map(y => { const m = mesh(balloonGeometry('.'), foil, scene); m.userData.y = y; m.scale.setScalar(.8); return m })
  return { scene, size: () => portrait() ? [3.5, 6.6, 0, .55] : [7.4, 4.8, 0, 0], ink: '#5a0016', paper: '#fff1f4', name: 'Hot Air', how: 'Four foil balloons. One goes down every minute, and another goes up.', act: 'Pop one', last: 0,
    tap() { const s = slots[(this.last = (this.last + 3) % 4)].userData; s.to = 0; s.back = .55 },
    tick(t, dt, time) { const ds = time.replace(':', ''), tall = portrait(); slots.forEach((g, i) => { const s = g.userData
        if (s.ch !== ds[i]) { if (s.ch && s.f > .05) { s.to = 0; s.back = .1 } else { s.ch = ds[i]; s.m.geometry = balloonGeometry(s.ch); s.to = 1 } }
        if (s.back !== undefined && s.f < .04 && (s.back -= dt) < 0) { delete s.back; s.ch = ds[i]; s.m.geometry = balloonGeometry(s.ch); s.to = 1 }
        s.wait -= dt; if (s.wait < 0) { s.v += ((s.to - s.f) * (s.to ? 60 : 180) - s.v * (s.to ? 8 : 22)) * dt; s.f = Math.max(0, s.f + s.v * dt) } if (calm) s.f = s.to
        const f = s.f, x = tall ? (i % 2 ? .82 : -.82) : [-2.75, -1.12, 1.12, 2.75][i], y = tall ? (i < 2 ? 1.85 : -.25) : .35
        s.m.scale.set(.35 + .65 * f, .35 + .65 * f, .04 + .96 * f); s.m.visible = f > .02; { const b = foot(s.m.geometry); s.r.position.set(b.x * s.m.scale.x, b.y * s.m.scale.y, tall ? -.35 : 0) }
        g.position.set(x, y + Math.sin(t * .9 + i * 1.7) * .06 - (1 - f) * .8, (i % 2) * .12); g.rotation.set(Math.sin(t * .7 + i) * .04 - .03, Math.sin(t * .6 + i * 2) * .16 + (i - 1.5) * -.04, Math.sin(t * .8 + i * 1.3) * .035 + [.05, -.04, .05, -.06][i]) })
      dots.forEach((m, i) => { m.visible = !tall; m.position.set(0, .35 + m.userData.y + Math.sin(t * 1.1 + i) * .03, 0); m.rotation.y = Math.sin(t + i) * .3 }) } } }

const PIX = ['0111110 1111111 1100011 1100011 1100011 1100011 1100011 1100011 1111111 0111110', '0011100 0111100 1111100 0011100 0011100 0011100 0011100 0011100 1111111 1111111', '0111110 1111111 1100011 0000011 0000111 0011110 0111100 1110000 1111111 1111111', '0111110 1111111 1100011 0000011 0011110 0011110 0000011 1100011 1111111 0111110', '0000110 0001110 0011110 0110110 1100110 1100110 1111111 1111111 0000110 0000110', '1111111 1111111 1100000 1100000 1111110 1111111 0000011 1100011 1111111 0111110', '0111110 1111111 1100000 1100000 1111110 1111111 1100011 1100011 1111111 0111110', '1111111 1111111 0000011 0000110 0000110 0001100 0001100 0011000 0011000 0011000', '0111110 1111111 1100011 1100011 0111110 0111110 1100011 1100011 1111111 0111110', '0111110 1111111 1100011 1100011 1111111 0111111 0000011 0000011 1111111 0111110'].map(s => s.split(' '))
function looseEnds() {
  const scene = studio('#0a8a55', { floor: -2, key: 2.5, env: .5, dark: '#06402a', light: [-5, 7, 6] })
  const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#777'; x.fillRect(0, 0, 64, 128)
  for (let k = -2; k < 12; k++) { x.lineWidth = 9; x.strokeStyle = '#111'; x.beginPath(); x.moveTo(-4, k * 21.33); x.lineTo(68, k * 21.33 + 42.6); x.stroke() } for (let k = 0; k < 500; k++) { x.lineWidth = 1; x.strokeStyle = k % 2 ? '#fff8' : '#0006'; const a = Math.random() * 64, b = Math.random() * 128; x.beginPath(); x.moveTo(a, b); x.lineTo(a + 9, b + 6); x.stroke() }
  const tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.anisotropy = 4
  const wool = (o = {}) => phys({ roughness: 1, bumpMap: tex, bumpScale: 1.6, sheen: .18, sheenRoughness: .7, sheenColor: '#ffd9c0', ...o })
  const leg = s => { const cu = new THREE.CatmullRomCurve3([[.03, -.42, -.16], [.13, -.12, .1], [.3, .3, .14], [.42, .72, -.14]].map(p => new THREE.Vector3(p[0] * s, p[1], p[2]))), g = new THREE.TubeGeometry(cu, 9, .25, 8), p = g.attributes.position, v = new THREE.Vector3(), a = new THREE.Vector3()
    for (let i = 0; i <= 9; i++) { cu.getPointAt(i / 9, a); for (let j = 0; j <= 8; j++) { const k = i * 9 + j; v.fromBufferAttribute(p, k).sub(a).multiplyScalar(.72 + .4 * Math.sin(i / 9 * Math.PI)).add(a); p.setXYZ(k, v.x, v.y, v.z) } } g.computeVertexNormals(); return g }
  const MAX = 3600, L = [1, -1].map(s => { const m = new THREE.InstancedMesh(leg(s), wool(), MAX); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m })
  const back = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.1, 1.2), std({ roughness: 1, side: 2 }), MAX); back.geometry.translate(0, 0, -.2); back.frustumCulled = false; scene.add(back); const dim = new THREE.Color()
  const wood = phys({ color: '#e9b36b', roughness: .45, clearcoat: .5 }), needles = [1, -1].map(s => { const g = new THREE.Group(); scene.add(g); const n = mesh(new THREE.CylinderGeometry(.085, .085, 5.6, 20), wood, g); n.rotation.z = Math.PI / 2; const tip = mesh(new THREE.ConeGeometry(.085, .4, 20), wood, g, -s * 3, 0, 0); tip.rotation.z = s * Math.PI / 2; mesh(new THREE.SphereGeometry(.2, 24, 16), phys({ color: '#ff5a1f', roughness: .25, clearcoat: 1 }), g, s * 2.85, 0, 0); return g })
  const ball = new THREE.Group(); scene.add(ball); mesh(new THREE.SphereGeometry(.62, 32, 24), wool({ color: '#d9430f' }), ball)
  for (let k = 0; k < 46; k++) { const t = mesh(new THREE.TorusGeometry(.6 + (k % 4) * .018, .05, 7, 64), wool({ color: '#ff5a1f' }), ball); t.material.bumpMap = null; const a = Math.floor(k / 9) * 1.9; t.rotation.set(a + (k % 9) * .1, a * 1.7 + (k % 9) * .05, 0) }
  const strand = mesh(new THREE.BufferGeometry(), std({ color: '#ff5a1f', roughness: 1 }), scene)
  const O = new THREE.Color('#ff5a1f'), C = new THREE.Color('#fffaf0').multiplyScalar(1.18), P = new THREE.Color('#ffb3cc'), N = new THREE.Color('#12335c'), M = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3()
  let done = 0, target = 1, hold = 0, key = ''
  return { scene, size: () => portrait() ? [3.75, 8, 0, -.62] : [10.6, 6.2, .1, -.75], ink: '#02200f', paper: '#fff0d2', head: '#fff0d2', name: 'Loose Ends', how: 'It knits a new scarf every minute. Pull the thread and it all comes undone.', act: 'Pull it',
    tap() { target = .12; hold = .25 },
    tick(t, dt, time) { const tall = portrait(), cols = tall ? 22 : 42, hang = tall ? 34 : 22, rows = hang + 24, w = (tall ? 3.3 : 7) / cols, h = w * .84, top = -1.93 + hang * h, k2 = time + tall
      if (key !== k2) { if (key) { target = .12; hold = .1 } key = k2 }
      if (target < 1 && done <= .13 && (hold -= dt) < 0) target = 1
      done = calm ? 1 : target < 1 ? Math.max(.12, done - dt * 1.1) : Math.min(1, done + dt * .42)
      const surf = (u, v, o) => { const s = v * h, len = hang * h, sw = Math.sin(t * .8 + v * .12) * .05 * Math.min(1, s), x = (u - cols / 2) * w; let y, z; const R = .7
          if (s < len - R) { y = top - s; z = 0 } else { const a = Math.min((s - len + R) / R, Math.PI / 2); y = top - len + R - Math.sin(a) * R; z = R - Math.cos(a) * R + Math.max(0, s - len + R - R * Math.PI / 2) }
          const f = Math.sin(u / cols * 9 + .6) * .09 * Math.min(1, s * .6); return o.set(x + sw, y + (z > R ? Math.sin(z * 2.4 + u * .12) * .07 + .1 : 0), z + (z > .3 ? f * .3 : f) + sw) }
      const bit = (c, r) => { const d = time.replace(':', ''); const dig = (n, a, b) => c >= a && c < a + 7 && r >= b && r < b + 10 && PIX[d[n]][r - b][c - a] === '1' // rows count from the top
          if (tall) { return dig(0, 3, 6) || dig(1, 12, 6) || dig(2, 3, 18) || dig(3, 12, 18) } return dig(0, 3, 6) || dig(1, 11, 6) || dig(2, 24, 6) || dig(3, 32, 6) || (c >= 20 && c < 22 && [8, 9, 12, 13].includes(r)) }
      const first = Math.floor((1 - done) * (hang + 2)); let n = 0
      for (let r = first; r < rows; r++) for (let c = 0; c < cols; c++) { surf(c + .5, r + .5, A); surf(c + .5, r - .5, B); surf(c + 1.5, r + .5, D); X.subVectors(D, A).normalize(); Y.subVectors(B, A).normalize(); Z.crossVectors(X, Y); M.makeBasis(X.multiplyScalar(w * 1.04), Y.multiplyScalar(h), Z.multiplyScalar(w)); M.setPosition(A)
          const on = r < hang && bit(c, r), e = tall ? 31 : 19; let co = on ? C : O; if (!on) { if (r === 2 || r === e) co = (c % 2) ? C : N; else if (r === 1 || r === e + 1) co = P; else if (r > hang && Math.floor(r / 4) % 3 === 1) co = P; else if (r > hang && Math.floor(r / 4) % 3 === 2) co = (c + r) % 4 < 2 ? C : N }
          for (const m of L) { m.setMatrixAt(n, M); m.setColorAt(n, co) } back.setMatrixAt(n, M); back.setColorAt(n, dim.copy(co).multiplyScalar(.45)); n++ }
      for (const m of [...L, back]) { m.count = n; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true }
      surf(cols / 2, first, A); const work = done < 1 && target === 1 ? Math.sin(t * 22) : 0; needles.forEach((g, i) => { const s = i ? -1 : 1; g.scale.setScalar(tall ? .6 : 1.22); g.position.set(s * (tall ? .5 : .95), A.y + .1 + i * .06, .1 + i * .13); g.rotation.set(0, s * .06, s * (.07 + work * .05)) })
      ball.position.set(tall ? .95 : 4.35, tall ? -1.62 : -1.35, tall ? 2.6 : .5); ball.rotation.set(0, 0, done * -9); ball.scale.setScalar(tall ? .58 : 1); surf(cols, first, B)
      strand.geometry.dispose(); strand.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([B, new THREE.Vector3(B.x + (tall ? .15 : .55), B.y - .5, .5), new THREE.Vector3(B.x + (tall ? .12 : .75), lerp(B.y, -2, .6), .8), new THREE.Vector3(ball.position.x + .3, ball.position.y + .4, ball.position.z)]), 50, w * .2, 7) } } }

function breadTexture(txt, stale) { const c = document.createElement('canvas'); c.width = c.height = 768; const b = document.createElement('canvas'); b.width = b.height = 768; const x = c.getContext('2d'), y = b.getContext('2d')
  const g = x.createRadialGradient(384, 400, 60, 384, 400, 500); g.addColorStop(0, stale ? '#d9a860' : '#e9b566'); g.addColorStop(.6, '#dd9c48'); g.addColorStop(.85, '#b96f28'); g.addColorStop(1, '#8a4a17'); x.fillStyle = g; x.fillRect(0, 0, 768, 768); y.fillStyle = '#999'; y.fillRect(0, 0, 768, 768)
  for (let i = 0; i < 260; i++) { const r = 20 + Math.random() * 70, a = Math.random() * 768, d = Math.random() * 768, k = x.createRadialGradient(a, d, 0, a, d, r), dk = Math.random() < .5; k.addColorStop(0, dk ? 'rgba(130,66,16,.16)' : 'rgba(255,222,150,.17)'); k.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = k; x.fillRect(a - r, d - r, r * 2, r * 2) }
  if (txt) { x.font = `${txt.length > 2 ? 270 : 500}px "Bagel Fat One"`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.save(); x.shadowColor = '#5a2406'; x.shadowBlur = 34; x.fillStyle = '#4a1d06'; x.fillText(txt, 384, 412); x.shadowBlur = 12; x.fillStyle = '#371303'; x.fillText(txt, 384, 412); x.restore() }
  for (let i = 0; i < 5200; i++) { const a = Math.random() * 768, d = Math.random() * 768, r = Math.random() ** 5 * 11 + 1, e = .4 + Math.random() * .6, o = Math.random() * 3; x.fillStyle = `rgba(${Math.random() < .55 ? '78,34,6' : '255,226,165'},${.12 + Math.random() * .22})`; x.beginPath(); x.ellipse(a, d, r, r * e, o, 0, 7); x.fill(); y.fillStyle = Math.random() < .7 ? `rgba(0,0,0,${.25 + Math.random() * .4})` : 'rgba(255,255,255,.35)'; y.beginPath(); y.ellipse(a, d, r, r * e, o, 0, 7); y.fill() }
  const map = new THREE.CanvasTexture(c), bump = new THREE.CanvasTexture(b); map.colorSpace = THREE.SRGBColorSpace; for (const m of [map, bump]) { m.anisotropy = 8; m.repeat.set(1 / 2.3, 1 / 2.3); m.offset.set(.5, .5) } return { map, bump } }
function toast() {
  const scene = studio('#5cb8ff', { floor: -2.5, key: 3.2, env: .95, dark: '#0a3a66', light: [-4, 7, 6] })
  const s = new THREE.Shape(); s.moveTo(-.82, -1); s.quadraticCurveTo(-1, -1, -1, -.82); s.lineTo(-.96, .2); s.bezierCurveTo(-1.28, .42, -1.2, 1.02, -.62, 1.02); s.bezierCurveTo(-.3, 1.14, .3, 1.14, .62, 1.02); s.bezierCurveTo(1.2, 1.02, 1.28, .42, .96, .2); s.lineTo(1, -.82); s.quadraticCurveTo(1, -1, .82, -1); s.closePath()
  const geo = new THREE.ExtrudeGeometry(s, { depth: .2, bevelThickness: .06, bevelSize: .055, bevelSegments: 5, curveSegments: 24 }); geo.translate(0, 0, -.1)
  const crust = std({ color: '#8f4c17', roughness: .8 }), slice = (txt, stale) => { const { map, bump } = breadTexture(txt, stale); return new THREE.Mesh(geo, [std({ map, bumpMap: bump, bumpScale: 5, roughness: .92 }), crust]) }
  const enamel = phys({ color: '#ffd21f', roughness: .22, clearcoat: 1, clearcoatRoughness: .04 }), chrome = std({ color: '#fff', metalness: 1, roughness: .07 }), black = std({ color: '#241a12', roughness: .5 })
  const T = new THREE.Group(); scene.add(T); mesh(new RoundedBoxGeometry(5.3, 1.9, 1.7, 8, .42), enamel, T, 0, -1.42, 0); mesh(new RoundedBoxGeometry(5, .12, 1.36, 4, .06), chrome, T, 0, -.46, 0); mesh(new RoundedBoxGeometry(5.42, .2, 1.8, 6, .1), chrome, T, 0, -2.24, 0)
  for (const x of [-1.24, 1.24]) mesh(new RoundedBoxGeometry(2.36, .1, .46, 4, .05), black, T, x, -.42, 0); for (const x of [-2, 2]) mesh(new THREE.CylinderGeometry(.17, .2, .16, 24), black, T, x, -2.42, .4)
  mesh(new RoundedBoxGeometry(.12, 1.1, .12, 3, .05), black, T, 2.66, -1.35, .1); const lever = mesh(new RoundedBoxGeometry(.5, .22, .56, 5, .1), black, T, 2.9, -.95, .1); const dial = mesh(new THREE.CylinderGeometry(.24, .27, .2, 40), black, T, 1.9, -1.4, .9); dial.rotation.x = Math.PI / 2; mesh(new RoundedBoxGeometry(.05, .2, .06, 2, .02), chrome, T, 1.9, -1.32, 1)
  const live = [null, null], stack = new THREE.Group(); scene.add(stack); const butter = mesh(new RoundedBoxGeometry(.62, .56, .17, 6, .07), phys({ color: '#ffe45e', roughness: .3, clearcoat: .7 }), stack, .1, 1.58, .3); butter.rotation.set(-Math.PI / 2, 0, .4); butter.scale.setScalar(1.3)
  let key = '', y = -2.4, v = 0, wait = .5
  const bake = time => { live.forEach(l => l && scene.remove(l)); time.split(':').forEach((p, i) => { const m = live[i] = slice(p); m.castShadow = m.receiveShadow = true; scene.add(m) }); y = -1.8; v = 0; wait = .45 }
  const [hh, mm] = now().split(':').map(Number); for (let k = 5; k > 0; k--) { const t = (hh * 60 + mm - k + 1440) % 1440, m = slice(`${`${t / 60 | 0}`.padStart(2, '0')}:${`${t % 60}`.padStart(2, '0')}`, true); m.castShadow = m.receiveShadow = true; m.rotation.set(-Math.PI / 2, 0, [.3, -.5, .2, -.15, .25][k - 1]); m.position.set((k % 2) * .1, (5 - k) * .33, (k % 3) * .06); stack.add(m) }
  return { scene, size: () => portrait() ? [6.1, 8.4, 0, -.35] : [11.6, 7, .75, -.6], ink: '#062c4f', paper: '#fff6d6', name: "Toast O'Clock", how: 'A fresh minute pops up, burnt to order. The old ones go stale on the pile.', act: 'Eject',
    tap() { y = -1.8; v = 0; wait = .25 },
    tick(t, dt, time) { const tall = portrait(); if (key !== time) { key = time; bake(time) } wait -= dt
      if (calm) y = 1.35; else if (wait < 0) { if (y < -1.7) v = 11.5; v += ((1.35 - y) * 26 - v * 3.4) * dt; y += v * dt }
      lever.position.y = wait > 0 ? -1.7 : -.95; T.position.x = tall ? 0 : 0; T.scale.y = 1 - (wait > 0 ? .03 : 0)
      live.forEach((m, i) => { const a = clamp((y + .5) / 2, 0, 1); m.position.set((i ? 1.24 : -1.24), y + Math.sin(t * 1.4 + i * 1.8) * .07 * a, a * .15); m.rotation.set(-.05 * a, Math.sin(t + i * 2) * .1 * a, ((i ? -.07 : .09) + Math.sin(t * 1.1 + i) * .03) * a) })
      stack.position.set(tall ? -1.45 : 4.55, -2.33, tall ? 2.7 : .7); stack.scale.setScalar(tall ? .62 : .86) } } }

const sets = [hotAir(), looseEnds(), toast()], cam = new THREE.PerspectiveCamera(26, 1, .1, 100)
const icon = ['<path d="M17 3c7 0 11 5 11 11 0 7-6 12-9 13l2 4h-8l2-4C12 26 6 21 6 14 6 8 10 3 17 3Z" fill="currentColor"/>', '<circle cx="17" cy="17" r="13" fill="currentColor"/><path d="M7 13c8-3 15 1 20 9M5 19c7-3 13 1 17 9M12 6c8 0 13 5 17 11" stroke="var(--cut)" stroke-width="2" fill="none"/>', '<path d="M7 30h20V16c5-3 4-12-4-12H11C3 4 2 13 7 16Z" fill="currentColor"/>']
let at = clamp(+q.get('c') || 0, 0, 2), slide = at
sets.forEach((s, i) => { const b = document.createElement('button'); b.setAttribute('aria-label', s.name); b.style.setProperty('--cut', '#fff'); b.innerHTML = `<svg viewBox="0 0 34 34" aria-hidden="true">${icon[i]}</svg>`; b.onclick = () => go(i); $('nav').append(b) })
function go(i) { at = clamp(i, 0, 2); const s = sets[at]; document.body.style.setProperty('--ink', s.ink); document.body.style.setProperty('--paper', s.paper); document.body.style.setProperty('--head', s.head ?? s.ink); $('h2').textContent = s.name; $('.how').textContent = s.how; $('#act').textContent = s.act; [...$('nav').children].forEach((b, k) => b.setAttribute('aria-current', k === at)); $('#tag').classList.remove('kick'); void $('#tag').offsetWidth; $('#tag').classList.add('kick') }
$('#tag').addEventListener('animationend', e => e.animationName === 'kick' && $('#tag').classList.remove('kick')); $('#act').onclick = () => sets[at].tap()
let dx = null, mx = 0, my = 0; const cv = $('#stage'); cv.onpointerdown = e => { dx = e.clientX; cv.setPointerCapture(e.pointerId) }; cv.onpointermove = e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; if (dx !== null && at - (e.clientX - dx) / innerWidth >= -.1) slide = at - (e.clientX - dx) / innerWidth }; cv.onpointerup = e => { const d = e.clientX - dx; dx = null; Math.abs(d) < 8 ? sets[at].tap() : Math.abs(d) > 50 && go(at - Math.sign(d)) }
addEventListener('keydown', e => { if (e.key === 'ArrowRight') go(at + 1); if (e.key === 'ArrowLeft') go(at - 1) })
const fit = () => renderer.setSize(innerWidth, innerHeight, false); addEventListener('resize', fit); fit(); go(at)
let last = 0, px = 0, py = 0, frames = 0; const t0 = performance.now()
renderer.setAnimationLoop(ms => { const t = ms / 1000, dt = Math.min(t - last, .033); last = t; const time = now(), W = innerWidth, HH = innerHeight; $('#time').textContent !== time && ($('#time').textContent = time); if (dx === null) slide = calm ? at : lerp(slide, at, 1 - Math.exp(-dt * 7)); if (Math.abs(slide - at) < .0008 && dx === null) slide = at
  px = lerp(px, mx, .06); py = lerp(py, my, .06)
  sets.forEach((s, i) => { const off = i - slide; if (Math.abs(off) >= 1) return; s.tick(t, dt, time); const [w, h, cx, cy] = s.size(), asp = W / HH, k = Math.tan(cam.fov * Math.PI / 360), d = Math.max(h / 2 / k, w / 2 / k / asp)
    cam.aspect = asp; cam.position.set(cx + px * 1.6, cy + .55 - py * .8, d); cam.lookAt(cx, cy, 0); cam.setViewOffset(W, HH, -off * W * .35, 0, W, HH); const a = Math.max(0, Math.round(off * W)), b = Math.min(W, Math.round((off + 1) * W)); renderer.setViewport(0, 0, W, HH); renderer.setScissor(a, 0, b - a, HH); renderer.render(s.scene, cam) })
  frames++; window.fps = frames / ((performance.now() - t0) / 1000) })
