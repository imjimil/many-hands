import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { type Make, type Touch, V, canvas, clamp, lerp, many, mesh, phys, spring, std, studio } from '../lib/stage.ts'
import { puffGeometry } from '../lib/puff.ts'
import { glyphCanvas, random } from '../lib/digits.ts'

const THICK = .5, mould = (ch: string) => puffGeometry(ch, { wrinkle: 0, rim: -13, depth: THICK / 2.3 * 420, round: 30, cell: 3, flat: true })
const make: Make = ({ renderer, sound, calm }) => {
  const scene = studio(renderer, '#aeeed4', { key: 2.4, env: .8, dark: '#1f6a52', light: [-5, 10, 4], span: 8, ground: .8 })
  const china = phys({ color: '#f3cf74', roughness: .16, clearcoat: .8, envMapIntensity: .5 }), gold = std({ color: '#f0b95a', metalness: 1, roughness: .2 })
  const dish = new THREE.LatheGeometry([[0, .02], [.8, 0], [.95, .02], [1.28, .13], [1.5, .3], [1.53, .33], [1.5, .345], [1.42, .3], [1.2, .17], [1.08, .13], [0, .12]].map(([x, y]) => new THREE.Vector2(x, y)), 128); { const q = dish.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), l = Math.hypot(x, z), f = l > 1.1 ? 1 + .018 * Math.cos(Math.atan2(z, x) * 28) * (l - 1.1) * 2.5 : 1; q.setX(i, x * f); q.setZ(i, z * f) } dish.scale(1.74, 1, 1.12); dish.computeVertexNormals() }
  const plates = [0, 1].map(() => { const g = new THREE.Group(); scene.add(g); mesh(dish, china, g); const l = mesh(new THREE.TorusGeometry(1.46, .014, 8, 128).rotateX(Math.PI / 2).scale(1.74, 1, 1.12), gold, g, 0, .334, 0); l.castShadow = false; return g })
  // raspberries: some set inside, some on the side
  const drupe: THREE.BufferGeometry[] = []; for (let r = 0; r < 5; r++) for (let k = 0; k < [6, 9, 9, 7, 3][r]; k++) { const a = k / [6, 9, 9, 7, 3][r] * 6.28 + r * .4, q = [.085, .115, .105, .075, .03][r]; drupe.push(new THREE.SphereGeometry(.042, 8, 6).translate(Math.cos(a) * q, r * .052, Math.sin(a) * q)) }
  const berryG = mergeGeometries(drupe), berryM = phys({ color: '#c4063f', roughness: .32, clearcoat: .5, sheen: 1, sheenColor: new THREE.Color('#ff9ab8'), sheenRoughness: .5 })
  const loose = many(berryG, berryM, 10, scene), Q = new THREE.Object3D()
  const swirlG = (() => { const pts: THREE.Vector2[] = []; for (let i = 0; i <= 30; i++) { const t = i / 30; pts.push(new THREE.Vector2(.42 * (1 - t) ** .75 * (1 + .07 * Math.sin(t * 24)), t * .5)) } const g = new THREE.LatheGeometry(pts, 60), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = p.getY(i), a = Math.atan2(z, x) + y * 5, r = Math.hypot(x, z) * (1 + .13 * Math.cos(a * 7)), b = Math.atan2(z, x); p.setX(i, Math.cos(b) * r); p.setZ(i, Math.sin(b) * r) } g.computeVertexNormals(); return g })()
  const cream = [0, 1].map(() => { const g = new THREE.Group(); scene.add(g); mesh(new THREE.CylinderGeometry(.55, .4, .1, 48), china, g, 0, .05, 0); mesh(swirlG, phys({ color: '#fffaf0', roughness: .5, sheen: .4 }), g, 0, .1, 0); const b = mesh(berryG, berryM, g, .02, .53, 0); b.rotation.set(.2, 0, .3); b.scale.setScalar(1.25); return g })
  const spoon = new THREE.Group(); scene.add(spoon); { const m = std({ color: '#f2f0ec', metalness: 1, roughness: .12 }), b = mesh(new THREE.SphereGeometry(.42, 40, 20, 0, 6.283, 1.5708, 1.5708), std({ color: '#f2f0ec', metalness: 1, roughness: .12, side: THREE.DoubleSide }), spoon, 0, .24, 0); b.scale.set(.8, .5, 1.15); const h = mesh(new THREE.CapsuleGeometry(.05, 2.5, 8, 16), m, spoon, 0, .22, 1.75); h.rotation.x = Math.PI / 2 - .02; h.scale.x = 1.5 }
  const jellies = [0, 1, 2, 3].map((i) => {
    const u = { sx: { value: 0 }, sz: { value: 0 }, sq: { value: 0 }, rp: { value: 0 }, tm: { value: 0 } }, m = phys({ color: '#fff', roughness: .05, clearcoat: 1, clearcoatRoughness: .02, transparent: true, opacity: .9, envMapIntensity: .8, specularIntensity: 1 })
    m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = 'uniform float sx,sz,sq,rp,tm; varying float vK; varying vec3 vO,vP;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float k=position.z/${THICK.toFixed(2)}; vK=k; vO=normal; vP=position; float lag=sin(position.y*2.6+position.x*1.7+tm*13.); transformed.x+=sx*k*k+rp*k*lag*.09; transformed.y-=sz*k*k-rp*k*cos(position.x*3.1-tm*11.)*.07; transformed.z*=1.+sq+rp*lag*.14; transformed.xy*=1.-sq*.32;`)
      // gummy light: deep where thick, glowing on the side where the light leaves, with a few trapped bubbles
      s.fragmentShader = 'varying float vK; varying vec3 vO,vP; float hb(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); }\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec3 o=normalize(vO); float leave=smoothstep(-.1,.95,dot(o.xy,normalize(vec2(.8,-.62)))); vec3 deep=vec3(.36,.0,.03), mid=vec3(.72,.0,.075), pale=vec3(1.,.1,.2); float body=smoothstep(.0,1.,vK); vec3 jc=mix(mid,deep,body*.62); jc=mix(jc,pale,leave*.85*(1.-body*.35)); jc+=vec3(.12,.0,.02)*(1.-body);
      vec2 bg=vP.xy*7.; vec2 bc=floor(bg); float br=hb(bc); vec2 bo=vec2(hb(bc+3.),hb(bc+9.))*.6+.2; float bd=length(fract(bg)-bo); if(br>.72) jc+=vec3(.5,.2,.22)*smoothstep(.09*br,.05*br,abs(bd-.1*br))*.55; diffuseColor.rgb=jc;`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=jc*(.1+leave*.4);') }; m.customProgramCacheKey = () => 'jelly2'
    const g = new THREE.Group(); scene.add(g); const j = mesh(mould('0'), m, g); j.rotation.x = -Math.PI / 2; j.castShadow = false; const cast = mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false }), g, 0, .004, 0); cast.rotation.x = -Math.PI / 2; cast.castShadow = cast.receiveShadow = false; const fruit = many(berryG, berryM, 3, g); fruit.castShadow = false
    return { i, u, g, j, cast, fruit, ch: '', next: '', on: true, x: { x: 0, v: 0 }, z: { x: 0, v: 0 }, q: { x: 0, v: 0 }, y: 0, vy: 0, melt: 0, phase: 'set' as 'set' | 'melt' | 'wait' | 'drop', wait: 0, rip: 0 }
  }); type J = typeof jellies[number]
  const glows = new Map<string, { map: THREE.Texture; w: number; h: number }>() // the pink light a jelly throws on its plate
  function glow(ch: string) { if (!glows.has(ch)) { const a = glyphCanvas(ch, 210, 13), W = a.width + 60, H = 270; glows.set(ch, { w: W / 210 * 2.3 * 1.05, h: H / 210 * 2.3 * 1.05, map: canvas(W, H, (x) => { const t = document.createElement('canvas'); t.width = W; t.height = H; const y = t.getContext('2d')!; y.drawImage(a, 30, 30); y.globalCompositeOperation = 'source-in'; y.fillStyle = '#e8386f'; y.fillRect(0, 0, W, H); x.filter = 'blur(9px)'; x.globalAlpha = .62; x.drawImage(t, 0, 0); x.filter = 'blur(5px)'; x.globalAlpha = .55; x.globalCompositeOperation = 'source-atop'; y.fillStyle = '#ff9fb4'; y.fillRect(0, 0, W, H); x.drawImage(t, 0, 0, W, H, W * .1, H * .1, W * .8, H * .8) }) }) } return glows.get(ch)! }
  function pour(j: J, ch: string) { // fruit goes where the jelly is thickest: walk the outline's inside
    j.ch = ch; if (ch === ' ') return; j.j.geometry = mould(ch); const c = glow(ch); j.cast.material.map = c.map; j.cast.material.needsUpdate = true; j.cast.scale.set(c.w, c.h, 1); const p = j.j.geometry.attributes.position, r = random(+ch + 3), used: THREE.Vector2[] = []; let n = 0
    for (let t = 0; t < 4000 && n < 3; t++) { const k = r() * p.count | 0; if (p.getZ(k) < THICK * .985) continue; const a = new THREE.Vector2(p.getX(k), p.getY(k)); if (used.some((b) => b.distanceTo(a) < .55)) continue; used.push(a); Q.position.set(a.x, .14, -a.y); Q.rotation.set(r() * 3, r() * 6, r() * 3); Q.scale.setScalar(.95); Q.updateMatrix(); j.fruit.setMatrixAt(n++, Q.matrix) } j.fruit.count = n; j.fruit.instanceMatrix.needsUpdate = true
  }
  function poke(j: J, x: number, z: number, f = 1) { j.x.v += x * 7 * f; j.z.v += z * 7 * f; j.q.v -= 3.2 * f; j.rip = Math.min(1, j.rip + .7 * f); sound.squish(.8 + j.i * .12) }
  let digits = [' ', ' ', ' ', ' '], held: { j: J; from: THREE.Vector3 } | null = null, turn = 0, tap = 9, tapAt = V()
  const grab = (p: Touch) => { for (const j of jellies) if (j.on && j.phase === 'set') { const h = p.hit(j.j); if (h) return { j, h } } }
  return {
    scene, tilt: 1.22,
    frame: (tall) => tall ? { w: 5.4, h: 6.7, at: [0, .2, .05] } : { w: 11.2, h: 3.4, at: [0, .2, .1] },
    show(t, instant) { jellies.forEach((j, i) => { const ch = t.digits[i]; j.on = ch !== ' '; if (j.ch === ch && !j.next) return; if (instant || calm || !j.ch.trim() || !j.on) { pour(j, ch); j.phase = 'set'; j.y = 0; j.melt = 0; j.next = '' } else { j.next = ch; j.phase = 'melt'; j.wait = i * .1; sound.squish(.6) } }); digits = t.digits },
    act() { const on = jellies.filter((j) => j.on), j = on[turn++ % on.length]; tap = 0; tapAt.copy(j.g.position); setTimeout(() => { poke(j, .8, -.5, 1.3); for (const o of on) if (o !== j) { o.rip += .25; o.x.v += (Math.random() - .5) * 2 } }, calm ? 0 : 260) },
    down(p) { const g = grab(p); if (!g) return false; const c = g.j.g.position; held = { j: g.j, from: p.at('y', .7) }; poke(g.j, clamp(c.x - g.h.point.x, -1, 1), clamp(c.z - g.h.point.z, -1, 1)); return true },
    move(p) { if (!held) return; const a = p.at('y', .7), j = held.j; j.x.x = clamp(a.x - held.from.x, -.6, .6); j.z.x = clamp(a.z - held.from.z, -.6, .6); j.x.v = j.z.v = 0; j.rip = Math.max(j.rip, .2) },
    up() { if (held) { held.j.rip = .8; sound.squish(1.2) } held = null }, hover(p) { const g = p && grab(p); if (g && p) { g.j.x.v += clamp(p.dx, -20, 20) * .05; g.j.z.v += clamp(p.dy, -20, 20) * .05 } },
    tick(dt, t, tall) {
      const lone = digits[0] === ' '; plates.forEach((g, i) => { g.position.x = lerp(g.position.x, tall ? 0 : i ? 3.0 : -3.0, 1); g.position.z = tall ? (i ? 1.72 : -1.72) : 0 }); cream.forEach((g, i) => { g.visible = !tall; g.position.set(0, 0, i ? .8 : -.8) })
      spoon.position.set(tall ? 1.6 : 0, 0, tall ? 4 : 2.6); if (tap < 1.2) { tap += dt; const k = Math.sin(clamp(tap / .5, 0, 1) * Math.PI); spoon.position.lerp(V(tapAt.x, 1.5 - Math.sin(clamp((tap - .1) / .3, 0, 1) * Math.PI) * .75, tapAt.z + .2), clamp(k * 1.6, 0, 1)) } spoon.rotation.set(0, tap < .5 ? .3 : 1.35, 0); spoon.visible = !tall || tap < .55
      for (let k = 0; k < 10; k++) { const c = plates[k % 2].position, e = [[-2.02, .62], [2.04, -.6], [-1.86, .98], [1.9, .92], [-2.12, -.42]][k >> 1]; Q.position.set(c.x + e[0] * 1.0, .33, c.z + e[1] * .97); Q.rotation.set(k % 3 * .3, k, k % 2 * .4); Q.scale.setScalar(.95); Q.updateMatrix(); loose.setMatrixAt(k, Q.matrix) } loose.instanceMatrix.needsUpdate = true
      jellies.forEach((j, i) => {
        j.g.visible = j.on; if (!j.on) return; const pl = plates[i < 2 ? 0 : 1].position; j.g.position.set(pl.x + (i < 2 && lone ? 0 : i % 2 ? 1.03 : -1.03), .125 + j.y, pl.z)
        if (j.phase === 'melt' && (j.wait -= dt) < 0) { j.melt += dt * 2.3; if (j.melt >= 1) { pour(j, j.next); j.next = ''; j.phase = 'drop'; j.melt = 0; j.y = 5.5 + i * .3; j.vy = 0 } }
        if (j.phase === 'drop') { j.vy -= 26 * dt; j.y += j.vy * dt; if (j.y <= 0) { j.y = 0; j.phase = 'set'; j.q.v = -9; j.rip = 1; j.x.v = (Math.random() - .5) * 5; sound.plop(); sound.squish(.7); for (const o of jellies) if (o !== j) { o.rip = Math.max(o.rip, .3); o.q.v -= 1 } } }
        if (held?.j !== j) { spring(j.x, 0, 190, 3.6, dt); spring(j.z, 0, 175, 3.6, dt) } spring(j.q, 0, 230, 4.4, dt); j.rip *= Math.exp(-1.5 * dt); const idle = calm ? 0 : .022
        const u = j.u, m = j.melt; u.sx.value = clamp(j.x.x, -.7, .7) + Math.sin(t * 2.1 + i) * idle; u.sz.value = clamp(j.z.x, -.7, .7) + Math.cos(t * 1.8 + i * 2) * idle; u.sq.value = clamp(j.q.x, -.5, .5); u.rp.value = j.rip; u.tm.value = t
        j.cast.position.set(.17 + u.sx.value * .3, .004, .15 + u.sz.value * .3); j.cast.material.opacity = j.phase === 'drop' ? clamp(1 - j.y / 4, 0, 1) : 1; j.j.scale.set((1 + m * .14) * 1.16, (1 + m * .14) * 1.16, Math.max(.03, 1 - m)); j.fruit.visible = m < .4; j.fruit.position.set(u.sx.value * .12, 0, u.sz.value * .12); j.fruit.scale.setScalar(1.16)
      })
    },
  }
}
export default make
