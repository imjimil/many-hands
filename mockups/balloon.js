import * as THREE from 'three'
// Turns a font glyph into a foil balloon: distance field for the outline, Poisson solve for the inflation, puckers along the seam.
const H = 420
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s) }
function noise(x, y) { const i = Math.floor(x), j = Math.floor(y); let a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b)
  return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b }
function edt(on, w, h) { // distance to, and index of, the nearest "on" pixel
  const g = new Float32Array(w * h).fill(1e6), src = new Int32Array(w * h), d = new Float32Array(w * h), idx = new Int32Array(w * h)
  for (let x = 0; x < w; x++) { let l = -1e6
    for (let y = 0; y < h; y++) { const k = y * w + x; if (on[k]) l = y; g[k] = y - l; src[k] = l } l = 1e6
    for (let y = h - 1; y >= 0; y--) { const k = y * w + x; if (on[k]) l = y; if (l - y < g[k]) { g[k] = l - y; src[k] = l } } }
  const v = new Int32Array(w), z = new Float32Array(w + 1)
  for (let y = 0; y < h; y++) { const f = x => Math.min(g[y * w + x], 1e4) ** 2; let k = 0; v[0] = 0; z[0] = -1e9; z[1] = 1e9
    for (let q = 1; q < w; q++) { let s; do { const p = v[k]; s = (f(q) + q * q - f(p) - p * p) / (2 * q - 2 * p) } while (s <= z[k] && --k >= 0); k++; v[k] = q; z[k] = s; z[k + 1] = 1e9 }
    k = 0; for (let q = 0; q < w; q++) { while (z[k + 1] < q) k++; const p = v[k]; d[y * w + q] = Math.sqrt((q - p) ** 2 + f(p)); idx[y * w + q] = src[y * w + p] * w + p } }
  return { d, idx } }
const blur = (a, w, h, n) => { let s = a; for (let r = 0; r < n; r++) { const o = s.slice(); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const k = y * w + x; o[k] = (s[k] * 4 + s[k - 1] + s[k + 1] + s[k - w] + s[k + w]) / 8 } s = o } return s }
const cache = {}
export function balloonGeometry(ch) {
  if (cache[ch]) return cache[ch]
  const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), font = `${H * 0.98}px "Bagel Fat One"`
  x.font = font; const dot = ch === '.'; const m = dot ? { width: 130 } : x.measureText(ch); const pad = 26, w = c.width = Math.ceil(m.width) + pad * 2, h = c.height = H
  if (dot) { x.beginPath(); x.arc(w / 2, h / 2, 62, 0, 7); x.fill() } else { x.font = font; x.textBaseline = 'alphabetic'; x.fillText(ch, pad, H * 0.84) }
  const px = x.getImageData(0, 0, w, h).data, on = new Uint8Array(w * h), off = new Uint8Array(w * h)
  for (let i = 0; i < w * h; i++) (px[i * 4 + 3] > 127 ? on : off)[i] = 1
  const inn = edt(off, w, h), out = edt(on, w, h); const raw = new Float32Array(w * h); for (let i = 0; i < w * h; i++) raw[i] = on[i] ? inn.d[i] - .5 : .5 - out.d[i]
  const sdf = blur(raw, w, h, 6); const u = new Float32Array(w * h)
  for (let i = 0; i < w * h; i++) if (on[i]) u[i] = inn.d[i] * 24
  for (let n = 0; n < 420; n++) for (let y = 1; y < h - 1; y++) for (let k = y * w + 1 + ((y + n) & 1), e = y * w + w - 1; k < e; k += 2) if (on[k]) u[k] += 1.94 * ((u[k - 1] + u[k + 1] + u[k - w] + u[k + w] + 1) / 4 - u[k])
  const z = blur(u.map(v => 2 * Math.sqrt(Math.max(v, 0))), w, h, 3)
  const at = (a, X, Y) => { X = Math.min(Math.max(X, 0), w - 1.01); Y = Math.min(Math.max(Y, 0), h - 1.01); const i = X | 0, j = Y | 0, s = X - i, t = Y - j, k = j * w + i; return (a[k] * (1 - s) + a[k + 1] * s) * (1 - t) + (a[k + w] * (1 - s) + a[k + w + 1] * s) * t }
  const cell = 2.6, rim = 7, nx = Math.floor(w / cell), ny = Math.floor(h / cell), id = new Int32Array(nx * ny).fill(-1), pos = [], S = 2.3 / H, inside = []
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { let X = i * cell, Y = j * cell, s = at(sdf, X, Y) + rim; if (s < -cell * 1.45) continue
    if (s <= 0) { for (let r = 0; r < 2; r++) { const gx = at(sdf, X + 1, Y) - at(sdf, X - 1, Y), gy = at(sdf, X, Y + 1) - at(sdf, X, Y - 1), l = Math.hypot(gx, gy) || 1; s = at(sdf, X, Y) + rim; X -= gx / l * s; Y -= gy / l * s } }
    const q = Math.min(h - 1, Math.round(Y)) * w + Math.min(w - 1, Math.round(X)), e = on[q] ? inn.idx[q] : out.idx[q], ex = e % w, ey = e / w | 0, d = Math.max(at(sdf, X, Y), 0)
    const pucker = noise(ex / 11, ey / 11) * .65 + noise(ex / 5 + 9, ey / 5) * .35, fall = Math.exp(-d / 21), soft = noise(X / 60 + 3, Y / 60)
    let Z = at(z, X, Y) * .8; Z = Z * (1 - fall * pucker * .75) * (.95 + soft * .1); if (d <= 0) Z = (pucker - .5) * 3
    id[j * nx + i] = pos.length / 3; inside.push(s > 0); pos.push((X - w / 2) * S, (h / 2 - Y) * S, Z * S) }
  const n = pos.length / 3, idx = []; for (let k = 0; k < n; k++) pos.push(pos[k * 3], pos[k * 3 + 1], Math.min(-pos[k * 3 + 2], .002))
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = id[j * nx + i], b = id[j * nx + i + 1], c2 = id[j * nx + nx + i], d = id[j * nx + nx + i + 1]
    for (const [p, q, r] of (i + j) & 1 ? [[a, c2, b], [b, c2, d]] : [[a, c2, d], [a, d, b]]) if (p >= 0 && q >= 0 && r >= 0 && (inside[p] || inside[q] || inside[r])) idx.push(p, q, r, p + n, r + n, q + n) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); g.userData.width = (w - pad * 2) * S
  return cache[ch] = g }
