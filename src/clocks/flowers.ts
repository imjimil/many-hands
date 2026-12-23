import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { type Make, Bits, V, clamp, many, mesh, phys, spring, std, studio } from '../lib/stage.ts'
import { random, spread } from '../lib/digits.ts'
import { places } from '../lib/time.ts'

const GAP = .088, SPOTS = 900
const make: Make = ({ renderer, sound, calm }) => {
  const scene = studio(renderer, '#ffb38f', { key: 3, env: .6, dark: '#5a2a30', light: [-7, 7, 3], span: 9, soft: 4, keyColor: '#fff6ea' }), U = { time: { value: 0 }, gx: { value: 0 }, gz: { value: 0 }, gp: { value: 0 } }
  const WIND = `uniform float time,gx,gz,gp; vec2 wind(vec3 w){ float a=sin(time*1.3+w.x*.8+w.z*.5)*.5+sin(time*2.1+w.x*1.7-w.z)*.28; vec2 o=vec2(a*.05+.03,a*.02); vec2 d=w.xz-vec2(gx,gz); float l=length(d)+.05; return o+d/l*gp*exp(-l*l*1.4)*.34; }`
  // the meadow bed: a soft green mound with grass on it
  const bed = new THREE.Group(); scene.add(bed); const soil = mesh(new THREE.BoxGeometry(1, 1, 1), std({ color: '#1f5a2c', roughness: 1 }), bed)
  const blade = new THREE.PlaneGeometry(.045, 1, 1, 4).translate(0, .5, 0); { const p = blade.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) * (1 - y * .85)); p.setZ(i, y * y * .28) } blade.computeVertexNormals(); const n = blade.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, .92, .38) }
  const gm = std({ roughness: .8, side: THREE.DoubleSide }); const windy = (m: THREE.Material, extra = '') => { m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = WIND + '\n' + (extra ? 'attribute float open; varying float vR;\n' : 'varying float vH;\n') + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (extra || 'vH=position.y;')).replace('#include <project_vertex>', `vec4 mvPosition=vec4(transformed,1.); mvPosition=instanceMatrix*mvPosition; vec4 root=instanceMatrix*vec4(0.,0.,0.,1.); float hh=max(mvPosition.y,0.); vec2 wd=wind(root.xyz)*hh*hh*3.2; mvPosition.xz+=wd; mvPosition.y-=length(wd)*.35; mvPosition=modelViewMatrix*mvPosition; gl_Position=projectionMatrix*mvPosition;`)
    s.fragmentShader = (extra ? 'varying float vR;\n' : 'varying float vH;\n') + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + (extra ? 'diffuseColor.rgb=mix(vec3(1.,.78,.25),diffuseColor.rgb,smoothstep(.16,.42,vR)); diffuseColor.rgb*=mix(1.,.82,smoothstep(.55,1.,vR));' : 'diffuseColor.rgb*=mix(.42,1.2,vH);')) }; m.customProgramCacheKey = () => 'windy' + extra.length }
  windy(gm); const GRASS = 15000, grass = many(blade, gm, GRASS, scene); grass.castShadow = false
  // five fused petals; `open` folds them from bud to trumpet
  const petals: THREE.BufferGeometry[] = []; { const g = new THREE.RingGeometry(.02, 1, 45, 7); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), r = Math.hypot(x, y), a = Math.atan2(y, x), l = Math.abs(Math.cos(a * 2.5)), R = r * (.8 + .24 * l ** .6 * r); p.setXYZ(i, Math.cos(a) * R, r, Math.sin(a) * R) } g.computeVertexNormals(); petals.push(g) }
  const bloomG = mergeGeometries(petals), openA = new THREE.InstancedBufferAttribute(new Float32Array(SPOTS), 1); openA.setUsage(THREE.DynamicDrawUsage); bloomG.setAttribute('open', openA)
  const pm = phys({ roughness: .55, side: THREE.DoubleSide, sheen: .5, sheenRoughness: .4 }); windy(pm, `float r=position.y; vR=r; float o=open; float ang=atan(position.z,position.x); float R=length(position.xz); float fold=1.-o; float rr=R*mix(.2+.1*sin(ang*2.5+r*5.),1.,o); transformed=vec3(cos(ang+fold*r*2.2)*rr, mix(r*1.25, .34*pow(r,.55)+.1*r*r*sin(ang*5.)*.4 - .1*pow(r,4.), o), sin(ang+fold*r*2.2)*rr);`)
  const bloom = many(bloomG, pm, SPOTS, scene), stemG = new THREE.CylinderGeometry(.012, .018, 1, 5, 3).translate(0, .5, 0), sm = std({ color: '#3f8f3a', roughness: .8 }); windy(sm); const stem = many(stemG, sm, SPOTS, scene); stem.castShadow = false
  const sprigM = std({ color: '#fff', emissive: '#665544', emissiveIntensity: .3 }); windy(sprigM); const sprig = many(new THREE.IcosahedronGeometry(.022, 0).translate(0, 0, 0), sprigM, 420, scene); sprig.castShadow = false
  const petalG = new THREE.CircleGeometry(.5, 10); { const p = petalG.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getX(i) ** 2 * .7) } const bits = new Bits(scene, petalG, std({ roughness: .6, side: THREE.DoubleSide }), 260, { g: 1.1, drag: 1.3, floor: .4 })
  const tones = ['#ff1f7d', '#ff4fa0', '#e4006a', '#ff2f8f'].map((c) => new THREE.Color(c)), yellow = new THREE.Color('#ffd52e'), white = new THREE.Color('#fff4ee'), greens = ['#5fd04a', '#46b84a', '#9be055', '#37a552'].map((c) => new THREE.Color(c).multiplyScalar(1.5))
  const bees = [0, 1, 2].map((i) => { const g = new THREE.Group(); scene.add(g); const b = mesh(new THREE.SphereGeometry(.07, 18, 12), std({ color: '#ffc21a', roughness: .8 }), g); b.scale.set(.8, .8, 1.25); for (const z of [-.03, .02]) { const s = mesh(new THREE.TorusGeometry(.052, .013, 6, 18), std({ color: '#23180c' }), g, 0, 0, z); s.scale.setScalar(z > 0 ? 1.02 : .98) } mesh(new THREE.SphereGeometry(.038, 12, 10), std({ color: '#23180c' }), g, 0, .005, .085); const w = [-1, 1].map((s) => { const m = mesh(new THREE.CircleGeometry(.065, 14), phys({ color: '#fff', transparent: true, opacity: .55, side: THREE.DoubleSide }), g, s * .055, .06, 0); m.castShadow = false; return m }); return { g, w, i, p: V(i * 2 - 2, 1, 0) } })
  interface Spot { x: number; z: number; h: number; o: { x: number; v: number }; full: number; wait: number; size: number; key: string; dead: number; c: THREE.Color; dirty: boolean }
  const spots: Spot[] = Array.from({ length: SPOTS }, () => ({ x: 0, z: 0, h: .5, o: { x: 0, v: 0 }, full: 0, wait: 0, size: 0, key: '', dead: 0, c: tones[0], dirty: true })), Q = new THREE.Object3D()
  let digits = [' ', ' ', ' ', ' '], tall = false, laid = '', time = 0, last = V()
  function sow() { // grass and wild flowers for this screen shape
    const hw = tall ? 2.3 : 5.1, hh = tall ? 3.25 : 1.95, r = random(8), inBed = () => { let x = 0, z = 0; do { x = (r() * 2 - 1); z = (r() * 2 - 1) } while (Math.abs(x) ** 5 + Math.abs(z) ** 5 > 1); return [x * hw, z * hh] }
    const s = new THREE.Shape(); for (let k = 0; k < 80; k++) { const a = k / 80 * 6.2832, c = Math.cos(a), q = Math.sin(a), l = (Math.abs(c) ** 5 + Math.abs(q) ** 5) ** -.2; k ? s.lineTo(c * l * (hw - .04), q * l * (hh - .04)) : s.moveTo(hw - .04, 0) } soil.geometry.dispose(); soil.geometry = new THREE.ExtrudeGeometry(s, { depth: .1, bevelSize: .06, bevelThickness: .06, bevelSegments: 4 }).rotateX(-Math.PI / 2)
    for (let i = 0; i < GRASS; i++) { const [x, z] = inBed(); Q.position.set(x, .1, z); Q.rotation.set((r() - .5) * .5, r() * 6.28, 0); Q.scale.set(1, .2 + r() * .24, 1); Q.updateMatrix(); grass.setMatrixAt(i, Q.matrix); if (i < 1e9) grass.setColorAt(i, greens[(r() * 4) | 0]) } grass.instanceMatrix.needsUpdate = true; grass.instanceColor!.needsUpdate = true
    for (let i = 0; i < 420; i++) { const [x, z] = inBed(); Q.position.set(x, .3 + r() * .14, z); Q.rotation.set(0, 0, 0); Q.scale.setScalar(.8 + r() * .7); Q.updateMatrix(); sprig.setMatrixAt(i, Q.matrix); sprig.setColorAt(i, i % 3 ? white : yellow) } sprig.instanceMatrix.needsUpdate = true
  }
  function plant(instant: boolean) {
    const size = tall ? 1.5 : 1.7, pl = places(digits, tall, tall ? 2.12 : 2.3, 3, .9), want = new Map<string, { x: number; z: number; colon?: boolean }>()
    pl.at.forEach((q, d) => { if (q.on) spread(digits[d], GAP).forEach((p, i) => want.set(d + digits[d] + i + tall + (digits[0] === ' '), { x: q.x + p.x * size, z: -(q.y + p.y * size) })) }); if (pl.colon !== null) for (const z of [-.5, .5]) for (let k = 0; k < 5; k++) want.set('c' + z + k + (digits[0] === ' '), { x: pl.colon + Math.cos(k * 1.257) * .15, z: z + Math.sin(k * 1.257) * .15, colon: true })
    const free: Spot[] = []; for (const s of spots) { if (want.has(s.key)) want.delete(s.key); else { s.full = 0; s.key = ''; s.wait = instant ? 0 : Math.random() * .4; if (instant) { s.o.x = 0; s.size = 0 } if (s.o.x < .02) free.unshift(s); else free.push(s) } }
    for (const [k, w] of want) { const s = free.shift(); if (!s) break; const n = Math.random(); s.key = k; s.x = w.x; s.z = w.z; s.h = .56 + n * .12; s.full = .9 + n * .1; s.c = w.colon ? yellow : tones[(n * 4) | 0]; s.o.x = instant ? s.full : 0; s.o.v = 0; s.size = .084 + n * .014; s.wait = instant ? 0 : .5 + Math.hypot(w.x, w.z) * .12 + n * .35; s.dirty = true } laid = digits.join('') + tall
  }
  function blow(x: number, z: number, r: number, f = 1) { let n = 0; for (const s of spots) { const d = Math.hypot(s.x - x, s.z - z); if (s.key && s.o.x > .5 && s.wait <= 0 && d < r) { n++; for (let k = 0; k < 3; k++) bits.add(V(s.x, s.h + .1, s.z), V((s.x - x) * 2 * f + (Math.random() - .5) * 1.4 + .7, 1 + Math.random() * 1.8, (s.z - z) * 2 * f + (Math.random() - .5) * 1.2), .13, s.c, 3); s.o.x = .03; s.o.v = 0; s.wait = 1.5 + Math.random() * 1.2 } } U.gx.value = x; U.gz.value = z; U.gp.value = Math.min(1.3, U.gp.value + .5); if (n) sound.paper(.16); return n }
  return {
    scene, tilt: 1.0,
    frame: (t) => t ? { w: 4.75, h: 6.05, at: [0, .3, 0] } : { w: 10.3, h: 3.75, at: [0, .3, 0] },
    show(t, instant) { digits = t.digits; if (instant) return; plant(calm); sound.blow(.7) },
    act() { const s = spots.filter((s) => s.key && s.o.x > .5), c = s[(Math.random() * s.length) | 0]; if (c) blow(c.x, c.z, .75, 1.3); sound.blow(.45) },
    down(p) { const a = p.at('y', .5); if (Math.abs(a.x) > (tall ? 2.4 : 5.2) || Math.abs(a.z) > (tall ? 3.4 : 2.1)) return false; last.copy(a); blow(a.x, a.z, .24); return true },
    move(p) { const a = p.at('y', .5); if (a.distanceTo(last) > .07) { last.copy(a); blow(a.x, a.z, .26) } },
    hover(p) { if (!p) return; const a = p.at('y', .5); U.gx.value = a.x; U.gz.value = a.z; U.gp.value = Math.min(.8, U.gp.value + (Math.abs(p.dx) + Math.abs(p.dy)) * .006) },
    tick(dt, t, isTall) {
      time += calm ? 0 : dt; U.time.value = time; U.gp.value *= Math.exp(-1.8 * dt); if (isTall !== tall || !laid) { tall = isTall; sow(); plant(true) } if (laid !== digits.join('') + tall) plant(true)
      let any = false
      spots.forEach((s, i) => {
        s.wait -= dt; const was = s.o.x; if (s.wait <= 0) { if (calm) s.o.x = s.full; else spring(s.o, s.full, s.full ? 34 : 14, s.full ? 6.5 : 7, dt) } if (Math.abs(was - s.o.x) < .0004 && !s.dirty) return; any = true; s.dirty = Math.abs(was - s.o.x) >= .0004
        const o = clamp(s.o.x, 0, 1.15), k = clamp(o * 3, 0, 1), alive = s.key || o > .02; Q.position.set(s.x, s.h * (.55 + .45 * k), s.z); Q.rotation.set(.12 + Math.sin(i) * .14, i, Math.cos(i * 2) * .14); Q.scale.setScalar(alive ? s.size * (.55 + .45 * k) : 0); Q.updateMatrix(); bloom.setMatrixAt(i, Q.matrix); bloom.setColorAt(i, s.c); openA.setX(i, clamp(o, 0, 1.08)); Q.position.y = .08; Q.rotation.set(0, i, 0); Q.scale.set(1, alive ? s.h * (.55 + .45 * k) - .08 : 0, 1); Q.updateMatrix(); stem.setMatrixAt(i, Q.matrix)
      })
      if (any) { bloom.instanceMatrix.needsUpdate = stem.instanceMatrix.needsUpdate = openA.needsUpdate = true; if (bloom.instanceColor) bloom.instanceColor.needsUpdate = true }
      bees.forEach((b) => { const q = time * .42 + b.i * 2.1, w = tall ? 1.8 : 4, to = V(Math.sin(q * 1.3 + b.i) * w, 1.05 + Math.sin(time * 2.3 + b.i) * .16, Math.sin(q * 2.1 + b.i * 2) * (tall ? 2.6 : 1.3)), d = to.clone().sub(b.p); b.p.addScaledVector(d, 1 - Math.exp(-dt * 2)); b.g.position.copy(b.p); if (d.lengthSq() > 1e-5) b.g.rotation.y = Math.atan2(d.x, d.z); b.w.forEach((m, k) => m.rotation.set(-1.2, 0, (k ? 1 : -1) * (.3 + Math.sin(t * 90) * .6))) })
      bits.tick(dt)
    },
  }
}
export default make
