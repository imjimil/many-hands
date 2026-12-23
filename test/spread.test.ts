import test from 'node:test'
import assert from 'node:assert/strict'
import { spread, stroke } from '../src/lib/digits.ts'
test('the busiest time still has enough people and flowers', () => {
  const most = (gap: number) => { const n = [...'0123456789'].map((d) => spread(d, gap).length); let top = 0; for (let h = 0; h < 24; h++) for (let m = 0; m < 60; m++) top = Math.max(top, [...String(h).padStart(2, '0') + String(m).padStart(2, '0')].reduce((s, d) => s + n[+d], 0)); return top }
  assert.ok(most(.112) <= 540 - 26, 'crowd ' + most(.112)); assert.ok(most(.088) <= 900 - 10, 'flowers ' + most(.088))
})
test('people and flowers never stand on each other', () => { for (const d of '0123456789') { const p = spread(d, .112); p.forEach((a, i) => p.slice(i + 1).forEach((b) => assert.ok(a.distanceTo(b) > .07, d))) } })
test('every numeral is one stroke about 1.6 tall', () => { for (const d of '0123456789') { const y = stroke(d, 60).map((p) => p.y), h = Math.max(...y) - Math.min(...y); assert.ok(h > 1.3 && h < 1.9, d + ' ' + h) } })
