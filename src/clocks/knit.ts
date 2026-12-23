import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { type Make, V, canvas, clamp, lerp, many, mesh, phys, std, studio } from '../lib/stage.ts'
import { PIX, random } from '../lib/digits.ts'

const make: Make = ({ renderer, sound, calm }) => {
  const scene = studio(renderer, '#0a8a55', { key: 2.5, env: .5, dark: '#06402a', light: [-5, 9, 6] }), rnd = random(3)
  const twist = canvas(64, 128, (x) => { x.fillStyle = '#777'; x.fillRect(0, 0, 64, 128); for (let k = -2; k < 12; k++) { x.lineWidth = 9; x.strokeStyle = '#111'; x.beginPath(); x.moveTo(-4, k * 21.33); x.lineTo(68, k * 21.33 + 42.6); x.stroke() } for (let k = 0; k < 500; k++) { x.lineWidth = 1; x.strokeStyle = k % 2 ? '#fff8' : '#0006'; const a = rnd() * 64, b = rnd() * 128; x.beginPath(); x.moveTo(a, b); x.lineTo(a + 9, b + 6); x.stroke() } }, false); twist.wrapS = twist.wrapT = THREE.RepeatWrapping
  const wool = (o = {}) => phys({ roughness: 1, bumpMap: twist, bumpScale: 1.6, sheen: .18, sheenRoughness: .7, sheenColor: '#ffd9c0', ...o })
  function leg(s: number) { // one half of a stitch, with a few stray fibres
    const cu = new THREE.CatmullRomCurve3([[.03, -.42, -.16], [.13, -.12, .1], [.3, .3, .14], [.42, .72, -.14]].map((p) => V(p[0] * s, p[1], p[2]))), N = 7, g = new THREE.TubeGeometry(cu, N, .25, 7), p = g.attributes.position, v = V(), a = V()
    for (let i = 0; i <= N; i++) { cu.getPointAt(i / N, a); for (let j = 0; j <= 7; j++) { const k = i * 8 + j; v.fromBufferAttribute(p, k).sub(a).multiplyScalar(.72 + .4 * Math.sin(i / N * Math.PI)).add(a); p.setXYZ(k, v.x, v.y, v.z) } }
    g.computeVertexNormals(); const pos: number[] = [], idx: number[] = []
    for (let k = 0; k < 9; k++) { cu.getPointAt(.1 + rnd() * .8, a); const t = rnd() * 6.28, d = V(Math.cos(t), rnd() - .5, Math.abs(Math.sin(t)) * .8), b = a.clone().addScaledVector(d, .22), c = a.clone().addScaledVector(d, .34 + rnd() * .16).add(V((rnd() - .5) * .3, (rnd() - .5) * .3, 0)), n = pos.length / 3; pos.push(b.x, b.y, b.z, b.x + .012, b.y + .016, b.z, c.x, c.y, c.z); idx.push(n, n + 1, n + 2, n, n + 2, n + 1) }
    const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); f.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 2 ? 1 : 0), 3)); f.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0), 2)); f.setIndex(idx); return mergeGeometries([g, f])
  }
  const MAX = 2100, legs = [1, -1].map((s) => many(leg(s), wool(), MAX, scene)), back = many(new THREE.PlaneGeometry(1.1, 1.2).translate(0, 0, -.2), std({ roughness: 1, side: THREE.DoubleSide }), MAX, scene)
  const loops = many(new THREE.TorusGeometry(.52, .2, 7, 14), wool({ color: '#ff5a1f' }), 44, scene)
  const wood = phys({ color: '#e9b36b', roughness: .45, clearcoat: .5 }), cap = phys({ color: '#ff5a1f', roughness: .22, clearcoat: 1 })
  const needle = (len: number) => { const g = new THREE.Group(); scene.add(g); mesh(new THREE.CylinderGeometry(.075, .075, len, 20), wood, g, len / 2).rotation.z = Math.PI / 2; mesh(new THREE.ConeGeometry(.075, .42, 20), wood, g, -.21).rotation.z = Math.PI / 2; mesh(new THREE.SphereGeometry(.2, 28, 20), cap, g, len); return g }
  const hold = needle(1), work = needle(4.4), holdRod = hold.children[0] as THREE.Mesh, holdCap = hold.children[2]
  const ball = new THREE.Group(); scene.add(ball); mesh(new THREE.SphereGeometry(.62, 32, 24), wool({ color: '#c93c0c' }), ball)
  for (let k = 0; k < 46; k++) { const t = mesh(new THREE.TorusGeometry(.6 + (k % 4) * .018, .05, 6, 56), wool({ color: '#ff5a1f', bumpMap: null }), ball), a = Math.floor(k / 9) * 1.9; t.rotation.set(a + (k % 9) * .1, a * 1.7 + (k % 9) * .05, 0) }
  const strand = mesh(new THREE.BufferGeometry(), std({ color: '#ff5a1f', roughness: 1 }), scene)
  const O = new THREE.Color('#ff5a1f'), C = new THREE.Color('#fffaf0').multiplyScalar(1.15), P = new THREE.Color('#ffb3cc'), N = new THREE.Color('#12335c'), M = new THREE.Matrix4(), X = V(), Y = V(), Z = V(), A = V(), B = V(), D = V(), dim = new THREE.Color(), Q = new THREE.Object3D()

  let digits = [...' 000'], next = digits, tall = false, cols = 42, hang = 22, w = .1, h = .1, top = 3, now = 0
  let done = 0 /* rows knitted, may be a fraction */, floor = 0 /* unpick to here first */, mode: 'knit' | 'pull' | 'hand' = 'knit', pause = 0, click = 0, spin = 0
  const pull = { x: 0, y: 0, start: 0, at: V() }
  function shape(t: boolean) { const was = done / hang; tall = t; const wide = digits[0] === ' ' ? 34 : 42; cols = t ? 22 : wide; hang = t ? 34 : 22; w = (t ? 3.3 : wide / 6) / cols; h = w * .84; top = .07 + hang * h; done = Math.min(was, 1) * hang }
  const surf = (u: number, v: number, o: THREE.Vector3) => { // the cloth: hangs, bends at the floor and runs towards you
    const s = v * h, len = hang * h, R = .7, still = Math.min(1, Math.max(0, s)), sw = calm ? 0 : Math.sin(now * .8 + v * .12) * .04 * still, x = (u - cols / 2) * w; let y, z
    if (s < len - R) { y = top - s; z = 0 } else { const a = Math.min((s - len + R) / R, Math.PI / 2); y = top - len + R - Math.sin(a) * R; z = R - Math.cos(a) * R + Math.max(0, s - len + R - R * Math.PI / 2) }
    const f = Math.sin(u / cols * 9 + .6) * .08 * Math.min(1, still * .6); return o.set(x + sw, y + (z > R ? Math.sin(z * 2.4 + u * .12) * .06 + .09 : 0), z + (z > .3 ? f * .3 : f) + sw)
  }
  const dig = (n: number, a: number, b: number, c: number, r: number) => c >= a && c < a + 7 && r >= b && r < b + 10 && digits[n] !== ' ' && PIX[+digits[n]][r - b][c - a] === '1'
  function bit(c: number, r: number) {
    if (tall) return (digits[0] === ' ' ? dig(1, 7.5 | 0, 6, c, r) : dig(0, 3, 6, c, r) || dig(1, 12, 6, c, r)) || dig(2, 3, 18, c, r) || dig(3, 12, 18, c, r)
    const o = digits[0] === ' ' ? -8 : 0; return dig(0, 3, 6, c, r) || dig(1, 11 + o, 6, c, r) || dig(2, 24 + o, 6, c, r) || dig(3, 32 + o, 6, c, r) || (c >= 20 + o && c < 22 + o && [8, 9, 12, 13].includes(r))
  }
  shape(false)
  return {
    scene, tilt: .09,
    frame: (t) => t ? { w: 3.65, h: 5.2, at: [0, 2.3, 0] } : { w: digits[0] === ' ' ? 8.6 : 9.7, h: 4.7, at: [.2, 1.75, 0] },
    show(t, instant) {
      next = t.digits; if (instant) { digits = next; shape(tall); done = hang; return }
      const lower = next[2] !== digits[2] || next[3] !== digits[3]; floor = hang - (tall && lower ? 28 : 16); if (mode !== 'hand') mode = 'pull'; pause = .15
    },
    act() { floor = Math.min(3, done); mode = 'pull'; pause = .3 },
    down(p) { const a = p.at('z', 0), g = p.hit(ball); if (!g && (Math.abs(a.x) > cols * w / 2 + .3 || a.y > top + .5 || a.y < 0)) return false; mode = 'hand'; pull.x = pull.y = 0; pull.start = done; pull.at.copy(a).setZ(.6); return true },
    move(p) { pull.x += p.dx; pull.y += p.dy; pull.at.copy(p.at('z', .6)); done = clamp(Math.min(done, pull.start - Math.max(0, Math.hypot(pull.x, pull.y) - 6) / 13), 1, hang) },
    up() { mode = 'knit'; pause = .25; if (done < hang - 16) digits = next },
    tick(dt, t, isTall) {
      now = t; if (isTall !== tall) shape(isTall); const before = done; if ((digits[0] === ' ') !== (next[0] === ' ') && done <= floor + .01) { digits = next; shape(tall) }
      if (calm && mode !== 'hand') { digits = next; done = hang }
      else if (mode === 'pull') { done = Math.max(floor, done - dt * (done > floor + 1 ? 24 : 8)); if (done <= floor && (pause -= dt) < 0) { digits = next; mode = 'knit' } }
      else if (mode === 'knit' && (pause -= dt) < 0) done = Math.min(hang, done + dt * 9)
      spin += (done - before) * .35; click += Math.abs(done - before); if (click > (mode === 'knit' ? .5 : .8)) { click = 0; mode === 'knit' ? sound.click(.8 + Math.random() * .5, .12) : sound.paper(.08) }
      const whole = Math.floor(done), part = done - whole, first = hang - whole - (part > 0 ? 1 : 0), rows = hang + (tall ? 20 : 22), left = whole % 2 === 0; let n = 0
      const edge = tall ? 31 : 19
      for (let r = first; r < rows; r++) for (let c = 0; c < cols; c++) {
        if (r === first && part > 0 && (left ? c > part * cols : c < (1 - part) * cols)) continue
        surf(c + .5, r + .5, A); surf(c + .5, r - .5, B); surf(c + 1.5, r + .5, D); X.subVectors(D, A).normalize(); Y.subVectors(B, A).normalize(); Z.crossVectors(X, Y); M.makeBasis(X.multiplyScalar(w * 1.04), Y.multiplyScalar(h), Z.multiplyScalar(w)); M.setPosition(A)
        let co = O; if (r < hang && bit(c, r)) co = C; else if (r === 2 || r === edge) co = c % 2 ? C : N; else if (r === 1 || r === edge + 1) co = P; else if (r > hang && Math.floor(r / 4) % 3 === 1) co = P; else if (r > hang && Math.floor(r / 4) % 3 === 2) co = (c + r) % 4 < 2 ? C : N
        for (const m of legs) { m.setMatrixAt(n, M); m.setColorAt(n, co) } back.setMatrixAt(n, M); back.setColorAt(n, dim.copy(co).multiplyScalar(.45)); n++
      }
      for (const m of [...legs, back]) { m.count = n; m.instanceMatrix.needsUpdate = true; m.instanceColor!.needsUpdate = true }
      // needles: one carries the live loops, the other works along them
      const ny = top - (hang - done) * h + h * .55, rod = cols * w + 1.1; surf(cols / 2, hang - done, A)
      hold.position.set(-rod / 2 + .2, ny, A.z + .02); holdRod.scale.y = rod; holdRod.position.x = rod / 2; holdCap.position.x = rod; hold.rotation.z = Math.sin(t * .7) * .006
      loops.count = cols; for (let c = 0; c < cols; c++) { surf(c + .5, hang - done, B); Q.position.set(B.x, ny - .01, B.z + .02); Q.rotation.set(.25, Math.PI / 2 - .35, 0); Q.scale.setScalar(Math.max(w * .95, .13)); Q.updateMatrix(); loops.setMatrixAt(c, Q.matrix) } loops.instanceMatrix.needsUpdate = true
      const busy = mode === 'knit' && done < hang && pause < 0, u = busy ? (left ? part : 1 - part) : .8, wx = (u - .5) * cols * w, k = busy ? Math.sin(t * 30) : 0, sc = tall ? .55 : .95
      work.scale.setScalar(sc); work.position.lerp(V(wx - .12 + k * .05, ny - .05 + k * .03, A.z + .2), busy ? 1 : 1 - Math.exp(-dt * 6)); work.rotation.set(0, -.22, lerp(work.rotation.z, busy ? .5 + k * .05 : .24, .15))
      // the yarn: from the working edge to the ball, or to your finger
      const size = tall ? .58 : 1, bx = tall ? .95 : cols * w / 2 + .85, bz = tall ? 2.55 : .5; ball.position.set(bx + (mode === 'hand' ? Math.sin(spin) * .05 : 0), .62 * size + (tall ? .12 : 0), bz); ball.scale.setScalar(size); ball.rotation.set(0, 0, spin)
      surf(done >= hang ? cols : u * cols, hang - done + .2, B); const E = ball.position.clone().add(V(.18, .5, 0).multiplyScalar(size)), pts = [B.clone()]
      if (mode === 'hand') { for (let k = 1; k < 9; k++) { const f = k / 9, slack = clamp((pull.start - done) * .02, 0, .16); pts.push(B.clone().lerp(pull.at, f).add(V(Math.sin(k * 2.6) * slack, Math.cos(k * 3.1) * slack - Math.sin(f * Math.PI) * .25, .1))) } pts.push(pull.at.clone(), pull.at.clone().lerp(E, .5).add(V(.2, -.5, .3))) }
      else pts.push(V(Math.max(B.x + .3, lerp(B.x, E.x, .6)), B.y - .25, B.z + .35), V(E.x + .08, lerp(B.y, E.y, .6), lerp(B.z, E.z, .7) + .2))
      pts.push(E); strand.geometry.dispose(); strand.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, w * .2, 6)
    },
  }
}
export default make
