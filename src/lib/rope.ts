import * as THREE from 'three'
/** A tube whose centre line can move every frame: noodles and cats. */
export class Rope {
  g = new THREE.BufferGeometry(); p: Float32Array; nn: Float32Array; n: number; m: number
  private T = new THREE.Vector3(); private S = new THREE.Vector3(); private U = new THREE.Vector3()
  constructor(n: number, m: number) {
    this.n = n; this.m = m; const count = n * (m + 1); this.p = new Float32Array(count * 3); this.nn = new Float32Array(count * 3); const uv = new Float32Array(count * 2), idx: number[] = []
    for (let i = 0; i < n; i++) for (let j = 0; j <= m; j++) { const k = i * (m + 1) + j; uv[k * 2] = i / (n - 1); uv[k * 2 + 1] = j / m; if (i < n - 1 && j < m) idx.push(k, k + 1, k + m + 1, k + 1, k + m + 2, k + m + 1) }
    this.g.setAttribute('position', new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage)); this.g.setAttribute('normal', new THREE.BufferAttribute(this.nn, 3).setUsage(THREE.DynamicDrawUsage)); this.g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); this.g.setIndex(idx)
  }
  update(c: THREE.Vector3[], radius: (i: number) => number, up: THREE.Vector3) {
    const { T, S, U, n, m, p, nn } = this
    for (let i = 0; i < n; i++) {
      T.subVectors(c[Math.min(i + 1, n - 1)], c[Math.max(i - 1, 0)]).normalize(); S.crossVectors(up, T).normalize(); U.crossVectors(T, S); const r = radius(i), o = c[i]
      for (let j = 0; j <= m; j++) { const a = j / m * Math.PI * 2, s = Math.sin(a), q = Math.cos(a), k = (i * (m + 1) + j) * 3, x = S.x * s - U.x * q, y = S.y * s - U.y * q, z = S.z * s - U.z * q; nn[k] = x; nn[k + 1] = y; nn[k + 2] = z; p[k] = o.x + x * r; p[k + 1] = o.y + y * r; p[k + 2] = o.z + z * r }
    }
    this.g.attributes.position.needsUpdate = this.g.attributes.normal.needsUpdate = true
  }
}
