// Dev server must be running. Photographs each clock at its own hour for the dial menu.
import { chromium } from 'playwright'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
mkdirSync('public/thumbs', { recursive: true })
const ids = [...readFileSync('src/clocks/index.ts', 'utf8').matchAll(/id: '([^']+)'/g)].map((m) => m[1]), b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu'] })
const one = async (id, i) => { const c = await b.newContext({ viewport: { width: 640, height: 640 }, locale: 'en-GB' }), p = await c.newPage(); await p.goto(`http://localhost:5211/?at=${String(i + 1).padStart(2, '0')}:00#${id}`); await p.waitForSelector('body.ready'); await p.evaluate(() => { document.body.classList.add('clean'); dispatchEvent(new Event('resize')) }); await p.waitForTimeout(1800); const png = (await p.screenshot()).toString('base64'); const w = await p.evaluate(async (d) => { const i = new Image(); i.src = 'data:image/png;base64,' + d; await i.decode(); const c = document.createElement('canvas'); c.width = c.height = 320; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, 320, 320); return c.toDataURL('image/webp', .82).split(',')[1] }, png); writeFileSync(`public/thumbs/${i + 1}.webp`, Buffer.from(w, 'base64')); await c.close(); console.log(i + 1, id) }
for (let i = 0; i < ids.length; i += 4) await Promise.all(ids.slice(i, i + 4).map((id, k) => one(id, i + k)))
await b.close()
