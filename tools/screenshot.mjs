// Screenshot every animation from the built site:  node tools/screenshot.mjs [outDir]
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'); // uses the pre-installed Playwright
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import { mkdirSync } from 'node:fs';

const dist = resolve('dist'), out = resolve(process.argv[2] || 'screenshots');
mkdirSync(out, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.glb': 'model/gltf-binary', '.css': 'text/css' };
const srv = createServer(async (req, res) => {
  try { const p = join(dist, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
    res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' }); res.end(await readFile(p));
  } catch { res.writeHead(404); res.end(); }
}).listen(0);
const url = `http://localhost:${srv.address().port}/`;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1000, height: 700 } });
const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
await page.goto(url); // wait for the model to finish loading (the page sets status.hidden), not for a CSS state
await page.waitForFunction(() => document.getElementById('status')?.hidden === true, null, { timeout: 60000 });
for (const b of await page.$$eval('#clips button', (bs) => bs.map((b) => b.dataset.clip))) {
  await page.click(`[data-clip=${b}]`); await page.waitForTimeout(700);
  await page.screenshot({ path: join(out, `${b}.png`) });
}
console.log(errs.length ? 'ERRORS:\n' + errs.join('\n') : 'no page errors', '->', out);
await browser.close(); srv.close();
