import { chromium } from 'playwright'
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu'] })
const only = process.argv[2]
for (const [n, w, h, m] of [['d', 1440, 900], ['m', 390, 844, 1]]) await Promise.all([0, 1, 2].filter(c => !only || only.includes(c)).map(async c => {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: m ? 2 : 1, hasTouch: !!m }); p.on('pageerror', e => console.log(c, n, 'ERR', e.message)); p.on('console', e => e.type() === 'error' && console.log(c, n, e.text()))
  await p.goto(`http://localhost:5210/?shot&c=${c}&at=10:48`); await p.waitForFunction(() => window.fps, null, { timeout: 30000 }).catch(() => console.log(c, n, 'never drew')); await p.waitForTimeout(5500); await p.screenshot({ path: `shots/${n}${c}.png` }); console.log(n, c, Math.round(await p.evaluate(() => window.fps)), 'fps') }))
await b.close()
