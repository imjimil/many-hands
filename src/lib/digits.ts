import * as THREE from 'three'

// 7 x 10 stitch-grid numerals
export const PIX = ['0111110 1111111 1100011 1100011 1100011 1100011 1100011 1100011 1111111 0111110', '0011100 0111100 1111100 0011100 0011100 0011100 0011100 0011100 1111111 1111111', '0111110 1111111 1100011 0000011 0000111 0011110 0111100 1110000 1111111 1111111', '0111110 1111111 1100011 0000011 0011110 0011110 0000011 1100011 1111111 0111110', '0000110 0001110 0011110 0110110 1100110 1100110 1111111 1111111 0000110 0000110', '1111111 1111111 1100000 1100000 1111110 1111111 0000011 1100011 1111111 0111110', '0111110 1111111 1100000 1100000 1111110 1111111 1100011 1100011 1111111 0111110', '1111111 1111111 0000011 0000110 0000110 0001100 0001100 0011000 0011000 0011000', '0111110 1111111 1100011 1100011 0111110 0111110 1100011 1100011 1111111 0111110', '0111110 1111111 1100011 1100011 1111111 0111111 0000011 0000011 1111111 0111110'].map((s) => s.split(' '))

// One-stroke numerals, about 1 wide and 1.6 tall, for anything long and bendy
const STROKES: [number, number][][] = [
  [[.06, .78], [-.3, .62], [-.45, 0], [-.3, -.62], [0, -.8], [.3, -.62], [.45, 0], [.34, .56], [.14, .74]],
  [[-.3, .42], [-.08, .62], [.08, .8], [.09, .5], [.09, 0], [.09, -.8]],
  [[-.42, .42], [-.3, .7], [0, .8], [.33, .66], [.38, .32], [.1, -.12], [-.22, -.5], [-.44, -.76], [-.1, -.76], [.46, -.76]],
  [[-.4, .58], [-.12, .79], [.24, .72], [.36, .42], [.18, .12], [-.1, .04], [.24, -.04], [.44, -.36], [.28, -.7], [-.08, -.8], [-.42, -.56]],
  [[.47, -.3], [0, -.3], [-.47, -.29], [-.2, .16], [.17, .78], [.18, .3], [.18, -.8]],
  [[.4, .76], [0, .76], [-.32, .75], [-.36, .4], [-.38, .1], [-.05, .24], [.32, .1], [.44, -.28], [.26, -.68], [-.08, -.8], [-.42, -.58]],
  [[.3, .76], [-.08, .56], [-.36, .14], [-.44, -.34], [-.24, -.72], [.08, -.8], [.38, -.6], [.4, -.2], [.12, .05], [-.2, -.02], [-.36, -.2]],
  [[-.44, .75], [0, .76], [.43, .75], [.24, .34], [.02, -.14], [-.12, -.8]],
  [[.1, .09], [-.24, .24], [-.35, .5], [-.16, .76], [.16, .76], [.35, .5], [.2, .2], [-.18, -.02], [-.42, -.36], [-.24, -.74], [.1, -.8], [.4, -.56], [.38, -.22], [.18, .0]],
  [[.36, .2], [.14, -.04], [-.18, .02], [-.4, .3], [-.3, .66], [.02, .8], [.32, .62], [.42, .22], [.34, -.3], [.06, -.8]],
]
const paths = new Map<string, THREE.Vector2[]>()
export function stroke(d: string, n: number) {
  const k = d + n; if (!paths.has(k)) paths.set(k, new THREE.CatmullRomCurve3(STROKES[+d].map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal').getSpacedPoints(n - 1).map((p) => new THREE.Vector2(p.x, p.y)))
  return paths.get(k)!
}

const FONT = '"Bagel Fat One"'
export const fontReady = () => document.fonts.load(`40px ${FONT}`, '0123456789:')
export function glyphCanvas(ch: string, H: number, pad: number) {
  const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true })!, font = `${H * .98}px ${FONT}`
  x.font = font; const dot = ch === '.', w = c.width = Math.ceil(dot ? H * .31 : x.measureText(ch).width) + pad * 2; c.height = H
  if (dot) { x.beginPath(); x.arc(w / 2, H / 2, H * .148, 0, 7); x.fill() } else { x.font = font; x.fillText(ch, pad, H * .84) }
  return c
}
/** Evenly spread points inside a rounded numeral, for crowds and flowers. Height is 1.6. */
const spreads = new Map<string, THREE.Vector2[]>()
export function spread(ch: string, gap: number) { // three abreast along the numeral's stroke, so its holes stay open
  const k = ch + gap; if (spreads.has(k)) return spreads.get(k)!
  const c = stroke(ch, 240), out: THREE.Vector2[] = [], rnd = random(+ch + 7)
  for (const lane of [0, -1, 1]) for (let i = 0; i < 240; i++) { const a = c[Math.max(i - 2, 0)], b = c[Math.min(i + 2, 239)], l = Math.hypot(b.x - a.x, b.y - a.y) || 1, o = lane * gap * .92, p = new THREE.Vector2(c[i].x - (b.y - a.y) / l * o, c[i].y + (b.x - a.x) / l * o); if (out.every((q) => q.distanceTo(p) > gap * .86)) out.push(p.add(new THREE.Vector2(rnd() - .5, rnd() - .5).multiplyScalar(gap * .16))) }
  spreads.set(k, out); return out
}
export function random(seed: number) { let a = seed * 7919 + 1; return () => { a |= 0; a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
