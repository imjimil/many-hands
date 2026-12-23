import test from 'node:test'
import assert from 'node:assert/strict'
import { timeOf, places } from '../src/lib/time.ts'
const at = (h: number, m: number) => new Date(2026, 11, 23, h, m)
test('24-hour and 12-hour digits', () => {
  assert.equal(timeOf(at(0, 5), true).label, '00:05'); assert.equal(timeOf(at(0, 5), false).label, '12:05')
  assert.equal(timeOf(at(12, 0), false).label, '12:00'); assert.equal(timeOf(at(13, 7), false).key, ' 107'); assert.equal(timeOf(at(23, 59), false).label, '11:59')
})
test('every minute of the day gives four characters and a real time', () => {
  for (const h24 of [true, false]) for (let m = 0; m < 1440; m++) { const t = timeOf(at(m / 60 | 0, m % 60), h24); assert.equal(t.digits.length, 4); assert.match(t.label, /^\d{1,2}:[0-5]\d$/) }
})
test('digits are centred and never overlap', () => {
  for (const s of ['1048', ' 941']) for (const tall of [true, false]) {
    const p = places([...s], tall, 1, 2, .5), on = p.at.filter((a) => a.on), xs = on.map((a) => a.x)
    assert.ok(Math.abs(Math.min(...xs) + Math.max(...xs)) < 1e-9, s + tall)
    for (const a of on) for (const b of on) if (a !== b) assert.ok(Math.abs(a.x - b.x) > .99 || Math.abs(a.y - b.y) > 1)
  }
})
