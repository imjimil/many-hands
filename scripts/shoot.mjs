// node scripts/shoot.mjs ids sizes [at] [actions]   e.g. node scripts/shoot.mjs toast,pins d,m 10:48 act@400
import { chromium } from 'playwright'
const [, , ids, sizes = 'd,m', at = '10:48', acts = ''] = process.argv, base = process.env.URL ?? 'http://localhost:5211/'
const S = { d: [1440, 900, 1], m: [390, 844, 2], s: [960, 600, 1], t: [820, 1180, 1], l: [844, 390, 2], x: [320, 568, 2] }
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu'] }), jobs = ids.split(',').flatMap((id) => sizes.split(',').map((s) => [id, s]))
const run = async ([id, s]) => {
  const [width, height, deviceScaleFactor] = S[s], c = await b.newContext({ viewport: { width, height }, deviceScaleFactor, locale: process.env.LOCALE ?? 'en-GB' }), p = await c.newPage()
  p.on('pageerror', (e) => console.log(id, s, 'ERR', e.message.slice(0, 400))); p.on('console', (e) => ['error', 'warning'].includes(e.type()) && console.log(id, s, e.text().slice(0, 700)))
  await p.goto(`${base}?at=${at}#${id}`); await p.waitForSelector('body.ready', { timeout: 20000 }).catch(() => console.log(id, s, 'NOT READY')); await p.waitForTimeout(+(process.env.WAIT ?? 1800))
  if (!acts) await p.screenshot({ path: `shots/${id}-${s}.png` })
  let i = 0; for (const a of acts.split(',').filter(Boolean)) { const [what, ms] = a.split('@'); if (what === 'act') await p.click('#act'); else if (what.includes(':')) await p.evaluate((w) => mh.hold(w), what); else if (what.startsWith('tap')) { const [x, y] = what.slice(3).split('/').map(Number); await p.mouse.click(x * width, y * height) } else if (what.startsWith('drag')) { const [x, y, X, Y] = what.slice(4).split('/').map(Number); await p.mouse.move(x * width, y * height); await p.mouse.down(); await p.mouse.move(X * width, Y * height, { steps: 12 }) } else if (what === 'up') await p.mouse.up(); await p.waitForTimeout(+ms); await p.screenshot({ path: `shots/${id}-${s}-${i++}.png` }) }
  const f = await p.evaluate(() => new Promise((r) => { let n = 0; const t = performance.now(), g = () => (++n, performance.now() - t > 700 ? r(Math.round(n / .7)) : requestAnimationFrame(g)); g() })), k = await p.evaluate(() => mh.info()); console.log(id, s, f + 'fps', k.calls + ' calls', (k.tris / 1000 | 0) + 'k tris'); await c.close()
}
for (let i = 0; i < jobs.length; i += 4) await Promise.all(jobs.slice(i, i + 4).map(run))
await b.close()
