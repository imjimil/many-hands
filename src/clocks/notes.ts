import * as THREE from 'three'
import '@fontsource/nanum-pen-script'
import { type Make, V, canvas, clamp, many, mesh, std, studio } from '../lib/stage.ts'
import { PIX, random } from '../lib/digits.ts'

const CELL = .36, JOTS = ['milk', 'call mum', 'NO', 'gym?', 'pay rent', '3pm!!', 'eggs', 'later', 'who took\nmy mug', 'ask Dee', 'plants', 'why', 'breathe', 'lunch', 'print x40', 'be nice']
interface Note { c: number; r: number; hot: boolean; lift: { x: number; v: number }; fly: null | { p: THREE.Vector3; v: THREE.Vector3; w: THREE.Vector3; e: THREE.Euler; t: number }; land: number; wait: number; tilt: number; nx: number; tone: number; jot: number }
const make: Make = ({ renderer, sound, calm }) => {
  const scene = studio(renderer, '#d3dade', { flat: true, key: 2.5, env: .7, dark: '#56616a', light: [-5, 7, 9], span: 7, soft: 4 }), rnd = random(12); document.fonts.load('40px "Nanum Pen Script"', 'abc')
  const pen = canvas(1024, 1280, (x) => paintPens(x)), ptx = pen.image as HTMLCanvasElement; document.fonts.load('40px "Nanum Pen Script"', 'abc').then(() => { paintPens(ptx.getContext('2d')!); pen.needsUpdate = true })
  function paintPens(x: CanvasRenderingContext2D) { // a 4 x 5 sheet: 16 jottings, 3 doodles, 1 blank
    x.clearRect(0, 0, 1024, 1280); x.fillStyle = '#fff'; x.fillRect(0, 0, 1024, 1280); x.fillStyle = x.strokeStyle = '#26324a'; x.lineWidth = 7; x.lineCap = 'round'; x.textAlign = 'center'; x.textBaseline = 'middle'
    JOTS.forEach((s, i) => { const L = s.split('\n'); x.save(); x.translate((i % 4) * 256 + 128, (i / 4 | 0) * 256 + 138); x.rotate(((i * 7) % 5 - 2) * .05); x.font = `${s.length < 5 ? 132 : s.length < 8 ? 100 : 82}px "Nanum Pen Script"`; L.forEach((l, k) => x.fillText(l, 0, (k - (L.length - 1) / 2) * 74, 232)); x.restore() })
    const Y = 1024 + 128; x.beginPath(); x.arc(128, Y, 62, 0, 7); x.moveTo(108, Y - 18); x.lineTo(108, Y - 6); x.moveTo(148, Y - 18); x.lineTo(148, Y - 6); x.stroke(); x.beginPath(); x.arc(128, Y + 8, 32, .3, 2.8); x.stroke()
    x.beginPath(); for (let k = 0; k < 9; k++) x.lineTo(384 + (k % 2 ? 1 : -1) * (72 - k * 5), Y - 60 + k * 15); x.stroke(); x.strokeRect(640 - 62, Y - 40, 124, 92); x.beginPath(); x.moveTo(578, Y - 40); x.lineTo(640, Y + 10); x.lineTo(702, Y - 40); x.stroke()
  }
  const geo = new THREE.PlaneGeometry(.345, .345, 3, 8); geo.translate(0, -.1725, 0); const MAX = 46 * 17, lift = new THREE.InstancedBufferAttribute(new Float32Array(MAX), 1), slot = new THREE.InstancedBufferAttribute(new Float32Array(MAX), 1); lift.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('lift', lift); geo.setAttribute('slot', slot)
  // a strip of glue holds the top edge; the rest curls away from the wall
  const bend = `float s=-position.y/.345; float b=lift*s*s; transformed.z+=.012+b*.3; transformed.y+=b*b*.32*s;`, hook = (m: THREE.Material) => { m.onBeforeCompile = (s) => { s.vertexShader = 'attribute float lift,slot; varying float vs;\n' + s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n float sn=-position.y/.345; objectNormal=normalize(vec3(0.,lift*sn*1.7,1.));').replace('#include <begin_vertex>', '#include <begin_vertex>\n vs=sn;' + bend).replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_MAP\n vMapUv=(uv+vec2(mod(slot,4.),4.-floor(slot/4.)))/vec2(4.,5.);\n#endif'); s.fragmentShader = 'varying float vs;\n' + s.fragmentShader.replace('#include <map_fragment>', '#ifdef USE_MAP\n float inkA=1.-texture2D(map,vMapUv).r; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03,.05,.12),inkA*.82);\n#endif').replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb*=mix(.93,1.05,vs);') } ; m.customProgramCacheKey = () => 'note' + m.type }
  const mat = std({ roughness: .9, side: THREE.DoubleSide, map: pen }); hook(mat); const all = many(geo, mat, MAX, scene); const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); dm.onBeforeCompile = (s) => { s.vertexShader = 'attribute float lift;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + bend) }; all.customDepthMaterial = dm
  // office kit
  const pencil = new THREE.Group(); scene.add(pencil); mesh(new THREE.CylinderGeometry(.07, .07, 2.2, 6), std({ color: '#ff5a3c', roughness: .4 }), pencil); mesh(new THREE.CylinderGeometry(.07, .012, .24, 6), std({ color: '#f0cfa0' }), pencil, 0, -1.22, 0); mesh(new THREE.CylinderGeometry(.02, .004, .07, 8), std({ color: '#23262b' }), pencil, 0, -1.31, 0); mesh(new THREE.CylinderGeometry(.072, .072, .12, 16), std({ color: '#c9ced3', metalness: 1, roughness: .25 }), pencil, 0, 1.14, 0); mesh(new THREE.CylinderGeometry(.066, .066, .14, 16), std({ color: '#ff9db4', roughness: .8 }), pencil, 0, 1.26, 0)
  const fresh = ['#fff06a', '#ffe94f', '#fff48c', '#ffe23a'].map((c) => new THREE.Color(c)), pink = ['#ff3f8e', '#ff2f82', '#ff549a'].map((c) => new THREE.Color(c)); const Q = new THREE.Object3D(), notes: Note[] = []
  let digits = [' ', ' ', ' ', ' '], tall = false, laid = '', cols = 1, rows = 1, clock = 0, quiet = 0
  const bit = (c: number, r: number) => { const lone = digits[0] === ' ', D = (n: number, a: number, b: number) => c >= a && c < a + 7 && r >= b && r < b + 10 && digits[n] !== ' ' && PIX[+digits[n]][r - b][c - a] === '1'; if (tall) return (lone ? D(1, 6, 2) : D(0, 2, 2) || D(1, 11, 2)) || D(2, 2, 14) || D(3, 11, 14); const o = lone ? -8 : 0; return D(0, 2, 2) || D(1, 10 + o, 2) || D(2, 21 + o, 2) || D(3, 29 + o, 2) || (c >= 18 + o && c < 20 + o && [4, 5, 8, 9].includes(r)) }
  function wall() { cols = tall ? 20 : digits[0] === ' ' ? 30 : 38; rows = tall ? 26 : 14; notes.length = 0; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) notes.push({ c, r, hot: bit(c, r), lift: { x: .3, v: 0 }, fly: null, land: 1, wait: 0, tilt: (rnd() - .5) * .13, nx: rnd() * 6, tone: (rnd() * 12) | 0, jot: rnd() < .34 ? (rnd() * 19) | 0 : 19 }); laid = digits.join('') + tall }
  const spot = (n: Note, o = V()) => o.set((n.c - (cols - 1) / 2) * CELL, ((rows - 1) / 2 - n.r) * CELL + .172, 0)
  function drop(n: Note, x = 0, y = 0, wait = .5) { if (n.fly || n.land < 1) return; const p = spot(n); n.fly = { p: p.clone(), v: V(x + (Math.random() - .5) * 1.4, y + Math.random() * 1, 1.4 + Math.random() * 1.6), w: V((Math.random() - .5) * 9, (Math.random() - .5) * 7, (Math.random() - .5) * 5), e: new THREE.Euler(), t: 0 }; n.wait = wait }
  function gust(x: number, y: number, r: number, f: number, dx = 0, dy = 0) { let k = 0; for (const n of notes) { const p = spot(n), a = p.x - x, b = p.y - .17 - y, d = Math.hypot(a, b); if (d < r) { const g = (1 - d / r) * f; n.lift.v += g * 9; k++; if (g > .62 && Math.random() < g - .45) drop(n, a * 2 + dx, b * 2 + dy, .5 + Math.random() * .9) } } if (k && quiet <= 0) { sound.paper(.2); quiet = .06 } }
  return {
    scene, tilt: 0,
    frame: (t) => t ? { w: 20 * CELL + .1, h: 26 * CELL + .1, at: [0, 0, 0] } : { w: (digits[0] === ' ' ? 30 : 38) * CELL + .2, h: 14 * CELL + .1, at: [0, 0, 0] },
    show(t, instant) { const lone = (digits[0] === ' ') !== (t.digits[0] === ' '); digits = t.digits; if (instant || calm || lone) { wall(); return } laid = digits.join('') + tall; let k = 0; for (const n of notes) { const b = bit(n.c, n.r); if (b !== n.hot) { n.hot = b; n.wait = 0; if (n.fly) continue; const w = n.c * .012 + Math.random() * .35; setTimeout(() => { drop(n, 0, 0, .35 + Math.random() * .3); if (k++ % 3 === 0) sound.paper(.14) }, w * 1000) } } },
    act() { sound.blow(.7); const side = Math.random() < .5 ? -1 : 1; let k = 0; const go = () => { const x = side * (-cols / 2 + k / 13 * cols) * CELL; gust(x, Math.sin(k) * .5, tall ? 2.6 : 1.7, .78, side * 3, 0); if (++k < 14) setTimeout(go, 45) }; go() },
    down(p) { const a = p.at('z', 0); if (Math.abs(a.x) > cols * CELL / 2 || Math.abs(a.y) > rows * CELL / 2) return false; gust(a.x, a.y, .7, 1.2); return true },
    move(p) { const a = p.at('z', 0); gust(a.x, a.y, .8, clamp(Math.hypot(p.dx, p.dy) * .045, .1, 1), p.dx * .12, -p.dy * .12) },
    hover(p) { if (!p) return; const a = p.at('z', 0), f = clamp(Math.hypot(p.dx, p.dy) * .02, 0, .5); for (const n of notes) { const q = spot(n), d = Math.hypot(q.x - a.x, q.y - .17 - a.y); if (d < .75) n.lift.v += (1 - d / .75) * f * 9 } },
    tick(dt, t, isTall) {
      clock += dt; quiet -= dt; if (isTall !== tall || laid !== digits.join('') + tall) { tall = isTall; wall() }
      let i = 0; const sub = Math.min(dt, .02)
      for (const n of notes) { // resting note, then (if any) the loose one tumbling away
        const air = calm ? 0 : Math.max(0, Math.sin(t * .8 - n.c * .22 + n.r * .1)) ** 6 * .22, rest = .22 + Math.sin(n.nx) * .1 + air; n.lift.v += ((rest - n.lift.x) * 130 - n.lift.v * 9) * sub; n.lift.x = clamp(n.lift.x + n.lift.v * sub, .02, 1.5)
        const col = n.hot ? pink[n.tone % 3] : fresh[n.tone % 4]; spot(n, Q.position)
        if (n.fly) {
          const f = n.fly; f.t += dt; f.v.y -= 5.5 * dt; f.v.multiplyScalar(Math.exp(-1.5 * dt)); f.v.x += Math.sin(f.t * 7 + n.nx) * dt * 5; f.p.addScaledVector(f.v, dt); f.e.x += f.w.x * dt; f.e.y += f.w.y * dt; f.e.z += f.w.z * dt; n.wait -= dt
          if (n.wait < 0 && (f.p.y < -rows * CELL * .5 - 1.4 || f.t > 1.1)) { n.fly = null; n.land = 0; n.tone = (Math.random() * 12) | 0; n.jot = Math.random() < .34 ? (Math.random() * 19) | 0 : 19; n.tilt = (Math.random() - .5) * .13; continue }
          Q.position.copy(f.p); Q.rotation.copy(f.e); Q.scale.setScalar(clamp((1.5 - f.t) * 3, 0, 1)); lift.setX(i, .5 + Math.sin(f.t * 9) * .4)
        } else { if (n.land < 1) { n.land = Math.min(1, n.land + dt * 5.5); if (n.land === 1) { n.lift.v = -5; if (quiet <= 0) { sound.paper(.12); quiet = .05 } } } const k = 1 - (1 - n.land) ** 2; Q.position.z = (1 - k) * 1.6; Q.rotation.set(-(1 - k) * .8, 0, n.tilt); Q.scale.setScalar(.35 + .65 * k); lift.setX(i, n.lift.x) }
        Q.updateMatrix(); all.setMatrixAt(i, Q.matrix); all.setColorAt(i, col); slot.setX(i, n.hot ? 19 : n.jot); i++
      }
      all.count = i; all.instanceMatrix.needsUpdate = all.instanceColor!.needsUpdate = lift.needsUpdate = slot.needsUpdate = true
      pencil.visible = !tall; pencil.position.set(cols * CELL / 2 - 1.6, -rows * CELL / 2 - .5, .1); pencil.rotation.z = 1.42
    },
  }
}
export default make
