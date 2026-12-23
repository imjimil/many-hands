import './style.css'
import * as THREE from 'three'
import { CLOCKS } from './clocks/index.ts'
import { fontReady } from './lib/digits.ts'
import { Sound } from './lib/sound.ts'
import { prefers24, timeOf } from './lib/time.ts'
import { type Clock, type Ctx, type Touch, dispose } from './lib/stage.ts'

const $ = <T extends HTMLElement>(s: string) => document.querySelector(s) as T
const q = new URLSearchParams(location.search), calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const store = { get(k: string) { try { return localStorage.getItem(k) } catch { return null } }, set(k: string, v: string) { try { localStorage.setItem(k, v) } catch { /* private mode */ } } }

// --- time
let h24 = store.get('h24') ? store.get('h24') === '1' : prefers24()
let held = q.get('at') // ?at=10:48 holds the clocks at one time, for screenshots and tests
const date = () => { const d = new Date(); if (held) { const [h, m] = held.split(':').map(Number); d.setHours(h, m, 0, 0) } return d }
const time = () => timeOf(date(), h24)

// --- stage
const canvas = $<HTMLCanvasElement>('#stage'), renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
renderer.toneMapping = THREE.NeutralToneMapping; renderer.shadowMap.enabled = true; renderer.setScissorTest(true)
let ratio = Math.min(devicePixelRatio, 2)
const sound = new Sound(); sound.on = store.get('sound') !== '0'
const ctx: Ctx = { renderer, calm, sound, time, date }

interface Live { clock: Clock; cam: THREE.PerspectiveCamera; shown: string; used: number }
const live = new Map<number, Promise<Live>>(), ready = new Map<number, Live>(), mod = (i: number) => (i % 12 + 12) % 12
let W = 1, H = 1, safe = { l: 0, t: 0, r: 1, b: 1 }, tick = 0
function load(i: number) {
  if (!live.has(i)) live.set(i, Promise.all([CLOCKS[i].load(), fontReady()]).then(([m]) => {
    const clock = m.default(ctx), l: Live = { clock, cam: new THREE.PerspectiveCamera(26, 1, .5, 120), shown: '', used: ++tick }
    const t = time(); clock.show(t, true); l.shown = t.key; ready.set(i, l); aim(l, 0); renderer.compile(clock.scene, l.cam); trim(); return l
  }).catch((e) => { live.delete(i); throw e }))
  return live.get(i)!
}
function trim() { // keep at most four clocks in memory
  const keep = new Set([here, going?.to]), old = [...ready].filter(([i]) => !keep.has(i)).sort((a, b) => a[1].used - b[1].used)
  while (ready.size > 4 && old.length) { const [i, l] = old.shift()!; ready.delete(i); live.delete(i); dispose(l.clock.scene) }
}
function measure() {
  W = innerWidth; H = innerHeight; renderer.setPixelRatio(ratio); renderer.setSize(W, H, false)
  if (document.body.classList.contains('clean')) { const p = Math.min(W, H) * .07; safe = { l: p, r: W - p, t: p, b: H - p }; return }
  const top = $('header').getBoundingClientRect().bottom, tag = $('#tag').getBoundingClientRect(), bar = $('nav').getBoundingClientRect()
  safe = { l: W * .035, r: W * .965, t: top + 14, b: Math.min(tag.top + 4, bar.top) - 12 }
}
const tall = () => (safe.r - safe.l) / (safe.b - safe.t) < 1.2
function aim(l: Live, shift: number) { // fit the clock's frame into the free part of the screen
  const f = l.clock.frame(tall()), sw = safe.r - safe.l, sh = safe.b - safe.t, px = Math.min(sw / f.w, sh / f.h), c = l.cam
  const d = H / (2 * Math.tan(c.fov * Math.PI / 360) * px), a = l.clock.tilt - lean.y * .06, b = lean.x * .09
  c.aspect = W / H; c.position.set(f.at[0] + d * Math.sin(b) * Math.cos(a), f.at[1] + d * Math.sin(a), f.at[2] + d * Math.cos(a) * Math.cos(b)); c.lookAt(...f.at)
  c.setViewOffset(W, H, W / 2 - (safe.l + safe.r) / 2 - shift, H / 2 - (safe.t + safe.b) / 2, W, H); c.updateMatrixWorld()
}
function draw(l: Live, x0: number, x1: number) { const a = Math.max(0, Math.round(x0)), b = Math.min(W, Math.round(x1)); if (b <= a) return; renderer.setViewport(0, 0, W, H); renderer.setScissor(a, 0, b - a, H); renderer.render(l.clock.scene, l.cam) }

// --- moving between clocks
let here = 0, going: { to: number; dir: number; p: number; v: number; drag: boolean; keep: boolean } | null = null
function paint(i: number) {
  const c = CLOCKS[i], s = document.body.style; for (const k of ['bg', 'ink', 'paper', 'head'] as const) s.setProperty('--' + k, c[k])
  $('meta[name=theme-color]').setAttribute('content', c.bg); $('#tag h2').textContent = c.name; $('.line').textContent = c.line; $('#act').textContent = c.verb
  $('#hand').style.rotate = `${handTo(i)}deg`; dots.forEach((d, k) => d.setAttribute('r', k === i ? '4.500' : '2.400'))
  const t = $('#tag'); t.classList.remove('kick'); void t.offsetWidth; t.classList.add('kick'); measure()
}
let hand = 0; const handTo = (i: number) => { const a = (i + 1) * 30; hand += ((a - hand) % 360 + 540) % 360 - 180; return hand }
let want = -1
async function go(i: number, dir = 0) {
  i = mod(i); if (i === here && !going) return; want = i
  dir ||= mod(i - here) <= 6 ? 1 : -1; history.replaceState(null, '', `${location.search}#${CLOCKS[i].id}`)
  const l = await load(i).catch(() => null); if (!l || want !== i) return
  if (going) { here = going.p > .5 ? going.to : here; going = null; if (i === here) { paint(here); return } }
  going = { to: i, dir, p: 0, v: 0, drag: false, keep: true }; l.used = ++tick; painted = false; sound.paper(.2)
  if (calm) { here = i; going = null; paint(i) }
}
let painted = false
const idle = (f: () => void) => 'requestIdleCallback' in window ? requestIdleCallback(f, { timeout: 2500 }) : setTimeout(f, 900)
const warm = () => { idle(() => load(mod(here + 1)).catch(() => {})); setTimeout(() => idle(() => load(mod(here - 1)).catch(() => {})), 1200) }

// --- touch
const lean = new THREE.Vector2(), leanTo = new THREE.Vector2(), ray = new THREE.Raycaster(), nd = new THREE.Vector2()
function touch(e: PointerEvent, l: Live): Touch {
  nd.set(e.clientX / W * 2 - 1, 1 - e.clientY / H * 2); ray.setFromCamera(nd, l.cam); const r = ray.ray.clone(), sx = e.clientX, sy = e.clientY, t = { x: sx, y: sy, dx: sx - lx, dy: sy - ly }
  return { ...t, ray: r, at(ax, v) { const k = (v - r.origin[ax]) / r.direction[ax]; return r.at(Math.min(Math.abs(k), 200), new THREE.Vector3()) }, hit(o) { return new THREE.Raycaster(r.origin, r.direction).intersectObject(o, true)[0] } }
}
let held0: { x: number; mine: boolean; moved: boolean } | null = null, lx = 0, ly = 0
canvas.addEventListener('pointerdown', (e) => {
  if (document.body.classList.contains('clean') && e.pointerType !== 'mouse') { setClean(false); return }
  const l = ready.get(here); if (!l || held0 || (going && !going.drag)) return
  sound.wake(); canvas.setPointerCapture(e.pointerId); lx = e.clientX; ly = e.clientY; held0 = { x: lx, mine: !!l.clock.down?.(touch(e, l)), moved: false }
})
canvas.addEventListener('pointermove', (e) => {
  leanTo.set(e.clientX / W * 2 - 1, e.clientY / H * 2 - 1); if (e.pointerType !== 'mouse') leanTo.set(0, 0)
  const l = ready.get(here); if (!l) return
  if (!held0) { if (e.pointerType === 'mouse' && !going) l.clock.hover?.(touch(e, l)) }
  else if (held0.mine) l.clock.move?.(touch(e, l))
  else { // empty backdrop: swipe to the next clock
    const d = e.clientX - held0.x; if (Math.abs(d) > 8) { const dir = d < 0 ? 1 : -1, to = mod(here + dir); if (ready.has(to)) { if (!going || going.to !== to) painted = false; going = { to, dir, p: Math.min(Math.abs(d) / W, .98), v: 0, drag: true, keep: true } } else load(to).catch(() => {}) }
  }
  lx = e.clientX; ly = e.clientY
})
const lift = (e: PointerEvent) => {
  const h = held0, l = ready.get(here); held0 = null; if (!h || !l) return
  if (h.mine) l.clock.up?.(touch(e, l)); else if (going?.drag) { going.drag = false; going.keep = going.p > .14; if (going.keep) history.replaceState(null, '', `${location.search}#${CLOCKS[going.to].id}`) }
}
canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift)
canvas.addEventListener('pointerleave', () => { leanTo.set(0, 0); if (!held0) ready.get(here)?.clock.hover?.(null) })

// --- controls
const act = () => { sound.wake(); if (!going) ready.get(here)?.clock.act() }
$('#act').onclick = act; $('#next').onclick = () => { sound.wake(); go((going?.to ?? here) + 1, 1) }; $('#prev').onclick = () => { sound.wake(); go((going?.to ?? here) - 1, -1) }
$('#tag').addEventListener('animationend', () => $('#tag').classList.remove('kick'))
const sb = $('#sound'), setSound = (on: boolean) => { sound.on = on; sb.setAttribute('aria-pressed', `${on}`); store.set('sound', on ? '1' : '0'); if (on) { sound.wake(); setTimeout(() => sound.tock(), 60) } }
sb.setAttribute('aria-pressed', `${sound.on}`); sb.onclick = () => setSound(!sound.on)
function setClean(on: boolean) { document.body.classList.toggle('clean', on); for (const s of ['#tools', '#tag', 'nav']) $(s).inert = on; if (on) document.documentElement.requestFullscreen?.().catch(() => {}); else if (document.fullscreenElement) document.exitFullscreen(); measure() }
$('#clean').onclick = () => setClean(true); document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) setClean(false) })
let stir = 0; addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && document.body.classList.contains('clean')) { document.body.style.cursor = ''; canvas.style.cursor = ''; clearTimeout(stir); stir = window.setTimeout(() => canvas.style.cursor = 'none', 1500) } })
addEventListener('keydown', (e) => {
  if (dial.open || e.metaKey || e.ctrlKey || e.altKey) return
  if (e.key === 'ArrowRight') $('#next').click(); else if (e.key === 'ArrowLeft') $('#prev').click(); else if (e.key === 'Escape') setClean(false)
  else if (e.key === ' ' && !(e.target as HTMLElement).closest('button')) { e.preventDefault(); act() }
})

// --- the dial of clocks
const dial = $<HTMLDialogElement>('#dial'), NS = 'http://www.w3.org/2000/svg'
const dots = CLOCKS.map((_, i) => { const a = (i + 1) * Math.PI / 6, d = document.createElementNS(NS, 'circle'); d.setAttribute('cx', `${32 + Math.sin(a) * 25}`); d.setAttribute('cy', `${32 - Math.cos(a) * 25}`); $('#dots').append(d); return d })
const point = (i: number) => { $('.bighand').style.setProperty('--h', `${(i + 1) * 30}deg`); $('.mid strong').textContent = CLOCKS[i].name; $('.mid span').textContent = CLOCKS[i].verb }
const faces = CLOCKS.map((c, i) => {
  const b = document.createElement('button'); b.setAttribute('aria-label', `${i + 1}: ${c.name}`); b.style.cssText = `--i:${i};--a:${(i + 1) * 30}deg;--c:${c.bg}`; b.onclick = () => { dial.close(); go(i) }
  b.onpointerenter = b.onfocus = () => point(i); b.onpointerleave = b.onblur = () => point(here); $('.face').append(b); return b
})
$('#open').onclick = () => {
  sound.wake(); const r = $('#open').getBoundingClientRect(); dial.style.setProperty('--ox', `${r.left + r.width / 2}px`); dial.style.setProperty('--oy', `${r.top + r.height / 2}px`)
  faces.forEach((b, i) => { b.style.backgroundImage = `url(${import.meta.env.BASE_URL}thumbs/${i + 1}.webp)`; b.toggleAttribute('aria-current', false); if (i === here) b.setAttribute('aria-current', 'true') })
  document.querySelectorAll<HTMLInputElement>('[name=fmt]').forEach((r) => { r.checked = (r.value === '24') === h24; r.onchange = () => { h24 = r.value === '24'; store.set('h24', h24 ? '1' : '0') } }); point(here); dial.showModal(); faces[here].focus({ preventScroll: true })
}
$('#close').onclick = () => dial.close()
dial.addEventListener('keydown', (e) => { const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key], i = faces.indexOf(document.activeElement as HTMLButtonElement); if (k && i >= 0) { e.preventDefault(); faces[mod(i + k)].focus() } })

// --- loop
let last = 0, slow = 0, spoken = ''
function frame(ms: number) {
  const dt = Math.min((ms - last) / 1000, .04), gap = ms - last; last = ms; const t = ms / 1000; if (dial.open && !q.has('at')) return
  const now = time(); if (now.label !== spoken) { spoken = now.label; $('#time').textContent = now.label; document.title = `${now.label} · Many Hands` }
  lean.lerp(calm ? nd.set(0, 0) : leanTo, 1 - Math.exp(-dt * 4))
  const run = (i: number, shift: number) => { const l = ready.get(i)!; if (l.shown !== now.key) { l.clock.show(now, calm); l.shown = now.key } aim(l, shift); l.clock.tick(dt, t, tall()); return l }
  if (going) {
    if (!going.drag) { spring01(going, going.keep ? 1 : 0, dt); if (going.keep ? going.p > .999 : going.p < .001) { if (going.keep) { here = going.to; if (!painted) paint(here); trim(); warm() } else if (painted) paint(here); going = null } }
    if (going && going.keep && !going.drag && going.p > .45 && !painted) { painted = true; paint(going.to) }
  }
  if (going) { const o = going.p * W * going.dir, a = run(here, -o * .45), edge = going.dir > 0 ? W - o : -o; const b = run(going.to, (going.dir * W - o) * .45); if (going.dir > 0) { draw(a, 0, edge); draw(b, edge, W) } else { draw(b, 0, edge); draw(a, edge, W) } }
  else if (ready.has(here)) draw(run(here, 0), 0, W)
  // steady slowness: soften the picture before the motion suffers
  slow = gap > 24 && gap < 200 ? slow + 1 : Math.max(0, slow - 1); if (slow > 45 && ratio > 1 && !going) { ratio = Math.max(1, ratio * .8); slow = 0; measure() }
}
function spring01(s: { p: number; v: number }, to: number, dt: number) { const n = 3; for (let i = 0; i < n; i++) { s.v += ((to - s.p) * 90 - s.v * 18) * dt / n; s.p += s.v * dt / n } s.p = Math.min(1, Math.max(0, s.p)); if (Math.abs(to - s.p) < .002) s.p = to }

const find = () => CLOCKS.findIndex((c) => c.id === location.hash.slice(1))
addEventListener('resize', measure); addEventListener('hashchange', () => { const i = find(); if (i >= 0) go(i) })
document.addEventListener('visibilitychange', () => renderer.setAnimationLoop(document.hidden ? null : frame))
here = find() >= 0 ? find() : mod(date().getHours() - 1) // arrive at the clock that belongs to this hour
paint(here); document.fonts.ready.then(measure)
load(here).then(() => { measure(); document.body.classList.add('ready'); renderer.setAnimationLoop(frame); if (!q.has('at')) warm() }).catch((e) => { console.error(e); $('.line').textContent = 'This clock would not start. Reload the page, or try the next one.'; renderer.setAnimationLoop(frame) })
Object.assign(window, { mh: { hold: (t: string | null) => { held = t }, info: () => ({ here, ratio, calls: renderer.info.render.calls, tris: renderer.info.render.triangles, geo: renderer.info.memory.geometries, tex: renderer.info.memory.textures, live: ready.size, busy: !!going, safe, tall: tall() }) } })
