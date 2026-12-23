import { chromium } from 'playwright'
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu'] })
const open = async (c, vp, at = '&at=10:48') => { const p = await b.newPage({ viewport: vp }); p.on('pageerror', e => console.log('ERR', e.message)); await p.goto(`http://localhost:5210/?shot&c=${c}${at}`); await p.waitForFunction(() => window.fps); await p.waitForTimeout(3500); return p }
const D = { width: 960, height: 600 }
await Promise.all([[0, [180, 420, 700]], [1, [500, 900, 2400]], [2, [350, 750, 1100]]].map(async ([c, ts]) => { const p = await open(c, D); await p.click('#act'); let t = 0, i = 0; for (const x of ts) { await p.waitForTimeout(Math.max(0, x - t)); t = x; await p.screenshot({ path: `shots/a${c}${i++}.png` }) } await p.close() }))
const p = await open(0, D); await p.mouse.move(700, 300); await p.mouse.down(); await p.mouse.move(280, 300, { steps: 8 }); await p.screenshot({ path: 'shots/swipe.png' }); await p.mouse.up(); await p.waitForTimeout(900); console.log('after swipe:', await p.textContent('h2')); await p.keyboard.press('ArrowRight'); console.log('after key:', await p.textContent('h2'))
await p.goto('http://localhost:5210/'); await p.waitForFunction(() => window.fps); console.log('live time', await p.textContent('#time'), new Date().toTimeString().slice(0, 5)); await p.close()
for (const c of [0, 1, 2]) { const p = await open(c, { width: 1440, height: 900 }, ''); console.log('alone', c, await p.evaluate(() => new Promise(r => { let n = 0, t = performance.now(), f = () => (++n, performance.now() - t > 2000 ? r(n / 2 + ' fps') : requestAnimationFrame(f)); f() }))); await p.close() }
await b.close()
