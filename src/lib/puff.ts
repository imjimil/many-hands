import * as THREE from 'three'
import { glyphCanvas } from './digits.ts'
// Turns a font glyph into a foil balloon: distance field for the outline, Poisson solve for the inflation, puckers along the seam.
const H = 420
const hash = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s) }
function noise(x: number, y: number) { const i = Math.floor(x), j = Math.floor(y); let a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b)
  return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b }
function edt(on: Uint8Array, w: number, h: number) { // distance to, and index of, the nearest "on" pixel
  const g = new Float32Array(w * h).fill(1e6), src = new Int32Array(w * h), d = new Float32Array(w * h), idx = new Int32Array(w * h)
  for (let x = 0; x < w; x++) { let l = -1e6
    for (let y = 0; y < h; y++) { const k = y * w + x; if (on[k]) l = y; g[k] = y - l; src[k] = l } l = 1e6
    for (let y = h - 1; y >= 0; y--) { const k = y * w + x; if (on[k]) l = y; if (l - y < g[k]) { g[k] = l - y; src[k] = l } } }
  const v = new Int32Array(w), z = new Float32Array(w + 1)
  for (let y = 0; y < h; y++) { const f = (x: number) => Math.min(g[y * w + x], 1e4) ** 2; let k = 0; v[0] = 0; z[0] = -1e9; z[1] = 1e9
    for (let q = 1; q < w; q++) { let s; do { const p = v[k]; s = (f(q) + q * q - f(p) - p * p) / (2 * q - 2 * p) } while (s <= z[k] && --k >= 0); k++; v[k] = q; z[k] = s; z[k + 1] = 1e9 }
    k = 0; for (let q = 0; q < w; q++) { while (z[k + 1] < q) k++; const p = v[k]; d[y * w + q] = Math.sqrt((q - p) ** 2 + f(p)); idx[y * w + q] = src[y * w + p] * w + p } }
  return { d, idx } }
const blur = (a: Float32Array, w: number, h: number, n: number) => { let s = a; for (let r = 0; r < n; r++) { const o = s.slice(); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const k = y * w + x; o[k] = (s[k] * 4 + s[k - 1] + s[k + 1] + s[k - w] + s[k + w]) / 8 } s = o } return s }
const cache = new Map<string, THREE.BufferGeometry>()
export interface Puff { wrinkle?: number; rim?: number; depth?: number; round?: number; cell?: number; flat?: boolean } // round: edge radius in pixels, for slabs instead of balloons
export function puffGeometry(ch: string, o: Puff = {}) {
  const key = ch + JSON.stringify(o); if (cache.has(key)) return cache.get(key)!
  const { wrinkle = 1, rim = 7, depth = .8, round = 0, cell = 2.6, flat = false } = o, pad = 26
  const c = glyphCanvas(ch, H, pad), w = c.width, h = H, x = c.getContext('2d')!
  const px = x.getImageData(0, 0, w, h).data, on = new Uint8Array(w * h), off = new Uint8Array(w * h)
  for (let i = 0; i < w * h; i++) (px[i * 4 + 3] > 127 ? on : off)[i] = 1
  const inn = edt(off, w, h), out = edt(on, w, h); const raw = new Float32Array(w * h); for (let i = 0; i < w * h; i++) raw[i] = on[i] ? inn.d[i] - .5 : .5 - out.d[i]
  const sdf = blur(raw, w, h, 6); const u = new Float32Array(w * h)
  for (let i = 0; i < w * h; i++) if (on[i]) u[i] = inn.d[i] * 24
  if (!round) for (let n = 0; n < 420; n++) for (let y = 1; y < h - 1; y++) for (let k = y * w + 1 + ((y + n) & 1), e = y * w + w - 1; k < e; k += 2) if (on[k]) u[k] += 1.94 * ((u[k - 1] + u[k + 1] + u[k - w] + u[k + w] + 1) / 4 - u[k])
  const z = blur(u.map(v => 2 * Math.sqrt(Math.max(v, 0))), w, h, 3)
  const at = (a: Float32Array, X: number, Y: number) => { X = Math.min(Math.max(X, 0), w - 1.01); Y = Math.min(Math.max(Y, 0), h - 1.01); const i = X | 0, j = Y | 0, s = X - i, t = Y - j, k = j * w + i; return (a[k] * (1 - s) + a[k + 1] * s) * (1 - t) + (a[k + w] * (1 - s) + a[k + w + 1] * s) * t }
  const nx = Math.floor(w / cell), ny = Math.floor(h / cell), id = new Int32Array(nx * ny).fill(-1), pos: number[] = [], S = 2.3 / H, inside: boolean[] = []
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { let X = i * cell, Y = j * cell, s = at(sdf, X, Y) + rim; if (s < -cell * 1.45) continue
    if (s <= 0) { for (let r = 0; r < 2; r++) { const gx = at(sdf, X + 1, Y) - at(sdf, X - 1, Y), gy = at(sdf, X, Y + 1) - at(sdf, X, Y - 1), l = Math.hypot(gx, gy) || 1; s = at(sdf, X, Y) + rim; X -= gx / l * s; Y -= gy / l * s } }
    const q = Math.min(h - 1, Math.round(Y)) * w + Math.min(w - 1, Math.round(X)), e = on[q] ? inn.idx[q] : out.idx[q], ex = e % w, ey = e / w | 0, d = Math.max(at(sdf, X, Y) + Math.min(rim, 0), 0)
    const pucker = noise(ex / 11, ey / 11) * .65 + noise(ex / 5 + 9, ey / 5) * .35, fall = Math.exp(-d / 21), soft = noise(X / 60 + 3, Y / 60)
    let Z = round ? depth * Math.sqrt(1 - (1 - Math.min(d / round, 1)) ** 2) : at(z, X, Y) * depth; Z = Z * (1 - fall * pucker * .75 * wrinkle) * (1 - wrinkle * .05 + soft * .1 * wrinkle); if (d <= 0) Z = (pucker - .5) * 3 * wrinkle
    id[j * nx + i] = pos.length / 3; inside.push(s > 0); pos.push((X - w / 2) * S, (h / 2 - Y) * S, Z * S) }
  const n = pos.length / 3, idx: number[] = []; for (let k = 0; k < n; k++) pos.push(pos[k * 3], pos[k * 3 + 1], flat ? 0 : Math.min(-pos[k * 3 + 2], .002))
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = id[j * nx + i], b = id[j * nx + i + 1], c2 = id[j * nx + nx + i], d = id[j * nx + nx + i + 1]
    for (const [p, q, r] of (i + j) & 1 ? [[a, c2, b], [b, c2, d]] : [[a, c2, d], [a, d, b]]) if (p >= 0 && q >= 0 && r >= 0 && (inside[p] || inside[q] || inside[r])) idx.push(p, q, r, p + n, r + n, q + n) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); g.userData.width = (w - pad * 2) * S
  cache.set(key, g); return g }
