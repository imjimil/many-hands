import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { type Make, V, clamp, many, mesh, std, studio } from '../lib/stage.ts'
import { random, spread } from '../lib/digits.ts'
import { places } from '../lib/time.ts'

const GAP = .112, EXTRA = 26
const make: Make = ({ renderer, sound, calm }) => {
  const scene = studio(renderer, '#ffc200', { key: 2.7, env: .6, dark: '#7a5600', light: [-7, 7, 4], span: 8, soft: 3, ground: .97 }), rnd = random(9)
  const MAX = 540, coats = ['#e5342b', '#1f4fd8', '#0c8a5b', '#f4f1ea', '#23242b', '#ff7ab0', '#7a3fb0', '#0fa7b5', '#c2571a', '#30406e'].map((c) => new THREE.Color(c)), skins = ['#f3cba6', '#d99a6c', '#8d5a3a', '#5a3826', '#eab98a'].map((c) => new THREE.Color(c)), hairs = ['#2a1c14', '#14110f', '#7b4a22', '#d8a546', '#9a9a9a', '#a13a1c'].map((c) => new THREE.Color(c)), slacks = ['#23242b', '#30406e', '#6b5a45', '#efe9dc', '#4a4d57'].map((c) => new THREE.Color(c))
  // one person: coat, head, hair, two arms, two legs, sometimes a bag, hat or umbrella
  const cloth = () => std({ roughness: .85 }), P = (pts: number[][]) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 12)
  const coat = many(P([[0, .1], [.068, .105], [.064, .16], [.052, .225], [.034, .25], [0, .256]]), cloth(), MAX, scene), head = many(new THREE.SphereGeometry(.041, 14, 10).translate(0, .295, 0), std({ roughness: .7 }), MAX, scene)
  const hair = many(mergeGeometries([new THREE.SphereGeometry(.045, 14, 8, 0, 6.29, 0, 1.45).rotateX(-.35).translate(0, .3, -.004)]), cloth(), MAX, scene), leg = [0, 1].map(() => many(new THREE.CapsuleGeometry(.018, .085, 3, 7).translate(0, -.055, 0), cloth(), MAX, scene)), arm = [0, 1].map(() => many(new THREE.CapsuleGeometry(.0145, .085, 3, 7).translate(0, -.05, 0), cloth(), MAX, scene))
  const bag = many(mergeGeometries([new THREE.BoxGeometry(.03, .055, .075), new THREE.TorusGeometry(.018, .004, 5, 10).rotateY(Math.PI / 2).translate(0, .03, 0)]), std({ roughness: .5 }), 90, scene), hat = many(P([[0, .372], [.03, .37], [.036, .335], [.066, .33], [.066, .324], [0, .324]]), cloth(), 46, scene)
  const brolly = many(P([[0, .5], [.05, .492], [.105, .462], [.135, .415], [.1, .455], [0, .48]]), std({ roughness: .5, side: THREE.DoubleSide }), 22, scene), pole = many(new THREE.CylinderGeometry(.0035, .0035, .24, 5).translate(0, .37, 0), std({ color: '#33230a' }), 22, scene)
  interface Man { x: number; z: number; vx: number; vz: number; tx: number; tz: number; a: number; walk: number; go: number; fright: number; pace: number; s: number; idle: number; slot: string }
  const men: Man[] = Array.from({ length: MAX }, (_, i) => ({ x: (rnd() - .5) * 12, z: (rnd() - .5) * 7, vx: 0, vz: 0, tx: 0, tz: 0, a: rnd() * 6, walk: rnd() * 6, go: 0, fright: 0, pace: .85 + rnd() * .4, s: i % 17 === 5 ? .7 : .94 + rnd() * .14, idle: rnd() * 9, slot: '' }))
  men.forEach((_, i) => { const c = coats[(rnd() * 10) | 0], s = skins[(rnd() * 5) | 0], l = slacks[(rnd() * 5) | 0]; coat.setColorAt(i, c); head.setColorAt(i, s); hair.setColorAt(i, hairs[(rnd() * 6) | 0]); for (const m of arm) m.setColorAt(i, c); for (const m of leg) m.setColorAt(i, l) })
  for (let k = 0; k < 90; k++) bag.setColorAt(k, coats[(k * 7 + 2) % 10]); for (let k = 0; k < 46; k++) hat.setColorAt(k, coats[(k * 3 + 4) % 10]); for (let k = 0; k < 22; k++) brolly.setColorAt(k, coats[(k * 3) % 10])
  const dog = new THREE.Group(); scene.add(dog); { const m = std({ color: '#8a4b1f', roughness: .9 }); const b = mesh(new THREE.CapsuleGeometry(.03, .085, 4, 10), m, dog, 0, .07, 0); b.rotation.x = Math.PI / 2; mesh(new THREE.SphereGeometry(.031, 12, 9), m, dog, 0, .1, .075); for (const [x, z] of [[-.018, .04], [.018, .04], [-.018, -.04], [.018, -.04]]) mesh(new THREE.CapsuleGeometry(.008, .035, 3, 6), m, dog, x, .025, z); mesh(new THREE.CapsuleGeometry(.006, .04, 3, 6), m, dog, 0, .11, -.075).rotation.x = -.6 }
  const lamps = [0, 1].map(() => { const g = new THREE.Group(); scene.add(g); const m = std({ color: '#33230a', roughness: .5 }); mesh(new THREE.CylinderGeometry(.21, .24, .07, 28), std({ color: '#fffaea', roughness: .7 }), g, 0, .035, 0); mesh(new THREE.CylinderGeometry(.022, .03, .5, 10), m, g, 0, .3, 0); mesh(new THREE.SphereGeometry(.09, 22, 16), std({ color: '#fff6d8', emissive: '#ffe9a0', emissiveIntensity: .5, roughness: .3 }), g, 0, .62, 0); return g })
  let digits = [' ', ' ', ' ', ' '], tall = false, laid = ''; const threat = V(99, 0, 99), Q = new THREE.Object3D(), sub = new THREE.Object3D(), M = new THREE.Matrix4(), dogP = V(2, 0, 2)
  function assign(instant: boolean) { // everyone keeps their spot if it still exists; the rest take the nearest open one
    const size = tall ? 1.5 : 1.7, pl = places(digits, tall, tall ? 2.2 : 2.25, 3.3, .95), open: { x: number; z: number; k: string }[] = []; let n = 0
    pl.at.forEach((q, d) => { if (q.on) spread(digits[d], GAP).forEach((p, i) => { if (n++ < MAX - EXTRA) open.push({ x: q.x + p.x * size, z: -(q.y + p.y * size), k: d + digits[d] + i }) }) })
    const want = new Map(open.map((o) => [o.k + tall + (digits[0] === ' '), o])), idle: Man[] = []
    for (const m of men) { const o = want.get(m.slot); if (o) want.delete(m.slot); else { m.slot = ''; idle.push(m) } }
    for (const [k, o] of want) { let b = 0, bd = 1e9; idle.forEach((m, i) => { const d = (m.x - o.x) ** 2 + (m.z - o.z) ** 2; if (d < bd) { bd = d; b = i } }); const m = idle.splice(b, 1)[0]; if (!m) break; m.slot = k; m.tx = o.x; m.tz = o.z; m.go = instant ? 0 : Math.random() * .5; if (instant) { m.x = o.x; m.z = o.z; m.vx = m.vz = 0 } }
    const hw = tall ? 2.3 : 5.3, hh = tall ? 3.4 : 1.75; idle.forEach((m, i) => { m.slot = ''; const far = i >= EXTRA, side = i % 4, r = Math.random(); if (m.tx === 0 || far !== (Math.abs(m.tx) > 14) || instant) { m.tx = far ? (i % 2 ? 1 : -1) * (15 + r * 6) : side < 2 ? (side ? 1 : -1) * (hw + .2 + r * .9) : (r - .5) * 2 * hw; m.tz = far ? (Math.random() - .5) * 8 : side < 2 ? (Math.random() - .5) * 2 * hh : (side === 2 ? 1 : -1) * (hh + .15 + r * .45); if (instant) { m.x = m.tx; m.z = m.tz } } })
    laid = digits.join('') + tall
  }
  const boo = (x: number, z: number, f: number) => { threat.set(x, 0, z); for (const m of men) { const d = Math.hypot(m.x - x, m.z - z); if (d < f) m.fright = Math.max(m.fright, .7 + Math.random() * .8) } }
  const cell = new Map<number, Man[]>()
  return {
    scene, tilt: .92,
    frame: (t) => t ? { w: 4.7, h: 6.2, at: [0, .12, 0] } : { w: digits[0] === ' ' ? 7.7 : 9.9, h: 3, at: [0, .12, 0] },
    show(t, instant) { digits = t.digits; assign(instant || calm); if (!instant) sound.steps() },
    act() { boo((Math.random() - .5) * (tall ? 1.5 : 4), (Math.random() - .5) * 1.2, 2.3); sound.steps() },
    down(p) { const a = p.at('y', .1); boo(a.x, a.z, 1.15); sound.steps(); return true }, move(p) { const a = p.at('y', .1); boo(a.x, a.z, 1.0) },
    hover(p) { if (!p) return; const a = p.at('y', .1); for (const m of men) { const x = m.x - a.x, z = m.z - a.z, d = Math.hypot(x, z); if (d < .32 && m.fright <= 0) { m.vx += x / (d + .05) * .35; m.vz += z / (d + .05) * .35 } } },
    tick(dt, t, isTall) {
      if (isTall !== tall) { tall = isTall; assign(true) } if (laid !== digits.join('') + tall) assign(true)
      cell.clear(); for (const m of men) { const k = Math.floor(m.x / .2) * 1000 + Math.floor(m.z / .2); (cell.get(k) ?? cell.set(k, []).get(k)!).push(m) }
      let bn = 0, hn = 0, un = 0
      men.forEach((m, i) => {
        m.go -= dt; m.fright -= dt; let ax = 0, az = 0; const dx = m.tx - m.x, dz = m.tz - m.z, d = Math.hypot(dx, dz)
        if (m.fright > 0) { const x = m.x - threat.x, z = m.z - threat.z, l = Math.hypot(x, z) + .01; ax = x / l * 2.9; az = z / l * 2.9 } else if (m.go < 0 && d > .012) { const sp = Math.min(2.3 * m.pace, d * 5.5); ax = dx / d * sp; az = dz / d * sp }
        const moving = d > .22 || m.fright > 0, gx = Math.floor(m.x / .2), gz = Math.floor(m.z / .2); if (moving) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const o of cell.get((gx + a) * 1000 + gz + b) ?? []) if (o !== m) { const x = m.x - o.x, z = m.z - o.z, l = Math.hypot(x, z) + .001; if (l < .16) { const f = (.16 - l) * 13; ax += x / l * f - z / l * f * .35; az += z / l * f + x / l * f * .35 } }
        const k = 1 - Math.exp(-dt * 9); m.vx += (ax - m.vx) * k; m.vz += (az - m.vz) * k; m.x += m.vx * dt; m.z += m.vz * dt; const v = Math.hypot(m.vx, m.vz), run = clamp(v / 1.6, 0, 1)
        const face = v > .12 ? Math.atan2(m.vx, m.vz) : Math.sin(m.idle + Math.floor(t * .16 + m.idle) * 2.4) * 1.1; let da = (face - m.a) % 6.2832; if (da > Math.PI) da -= 6.2832; if (da < -Math.PI) da += 6.2832; m.a += da * (1 - Math.exp(-dt * (v > .12 ? 12 : 3)))
        m.walk += dt * (4 + v * 9) * (run > .05 ? 1 : 0); const sw = Math.sin(m.walk) * run, bob = Math.abs(Math.cos(m.walk)) * run * .022 + (calm ? 0 : Math.sin(t * 2 + m.idle) * .0015)
        Q.position.set(m.x, bob, m.z); Q.rotation.set(run * .16, m.a, 0, 'YXZ'); Q.scale.setScalar(m.s * 1.12); Q.updateMatrix(); coat.setMatrixAt(i, Q.matrix); head.setMatrixAt(i, Q.matrix); hair.setMatrixAt(i, Q.matrix)
        for (const s of [0, 1]) { const g = s ? 1 : -1; sub.position.set(g * .026, .122, 0); sub.rotation.set(sw * g * .95, 0, 0); sub.updateMatrix(); leg[s].setMatrixAt(i, M.multiplyMatrices(Q.matrix, sub.matrix)); const up = m.fright > 0 ? 2.7 : 0; sub.position.set(g * .05, .222, 0); sub.rotation.set(-sw * g * .9 - up, 0, g * (.2 + up * .1)); sub.updateMatrix(); arm[s].setMatrixAt(i, M.multiplyMatrices(Q.matrix, sub.matrix)) }
        if (i % 5 === 1 && bn < 90) { sub.position.set(.078, .098, sw * .03); sub.rotation.set(0, 0, 0); sub.updateMatrix(); bag.setMatrixAt(bn++, M.multiplyMatrices(Q.matrix, sub.matrix)) } if (i % 10 === 3 && hn < 46) hat.setMatrixAt(hn++, Q.matrix); if (i % 21 === 7 && un < 22) { sub.position.set(.045, 0, .02); sub.rotation.set(0, 0, 0); sub.updateMatrix(); M.multiplyMatrices(Q.matrix, sub.matrix); brolly.setMatrixAt(un, M); pole.setMatrixAt(un++, M) }
      })
      for (const m of [coat, head, hair, ...leg, ...arm, bag, hat, brolly, pole]) m.instanceMatrix.needsUpdate = true
      const owner = men[Math.max(0, men.findIndex((m) => !m.slot && Math.abs(m.tx) < 8))], tx = owner.x + Math.cos(t * .7) * .22, tz = owner.z + Math.sin(t * .9) * .2, d = V(tx - dogP.x, 0, tz - dogP.z); if (d.length() > 5) dogP.set(tx, 0, tz); else dogP.addScaledVector(d, Math.min(1, dt * 2.5)); dog.position.set(dogP.x, Math.abs(Math.sin(t * 13)) * Math.min(.02, d.length() * .1), dogP.z); if (d.length() > .02) dog.rotation.y = Math.atan2(d.x, d.z); dog.scale.setScalar(1.25)
      const c = places(digits, tall, 2.25, 3.3, .95).colon; lamps.forEach((g, i) => { g.visible = c !== null; g.position.set(c ?? 0, 0, i ? .52 : -.52) })
    },
  }
}
export default make
