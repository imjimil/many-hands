export interface Time { digits: string[]; label: string; key: string } // four characters, blank when a 12-hour hour has one digit

export function timeOf(d: Date, h24: boolean): Time {
  const h = h24 ? d.getHours() : d.getHours() % 12 || 12
  const hh = h24 ? `${h}`.padStart(2, '0') : `${h}`.padStart(2, ' '), mm = `${d.getMinutes()}`.padStart(2, '0')
  const digits = [...hh, ...mm]
  return { digits, label: `${hh.trim()}:${mm}`, key: digits.join('') }
}

export const prefers24 = (locale?: string) => !new Intl.DateTimeFormat(locale, { hour: 'numeric' }).resolvedOptions().hour12

export interface Place { x: number; y: number; on: boolean }
/** Where each digit goes. Wide: one centred line with a colon gap. Tall: hours above minutes. */
export function places(digits: string[], tall: boolean, step: number, row: number, colon: number) {
  const on = digits.map((c) => c !== ' ')
  if (tall) return { at: digits.map((_, i): Place => ({ x: (i < 2 ? (on[0] ? i - .5 : 0) : i - 2.5) * step, y: (i < 2 ? .5 : -.5) * row, on: on[i] })), colon: null as number | null, width: 2 * step }
  const width = (on[0] ? 4 : 3) * step + colon; let x = -width / 2
  const at = digits.map((_, i): Place => { if (i === 2) x += colon; const p = { x: x + step / 2, y: 0, on: on[i] }; if (on[i]) x += step; return p })
  return { at, colon: at[2].x - step / 2 - colon / 2, width }
}
