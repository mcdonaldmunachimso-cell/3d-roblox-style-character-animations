// Render short.html frame by frame and encode an MP4.
//   npm run build && node tools/render_video.mjs [--fps 30] [--out renders/short.mp4] [--stills 0,1.0,2.2]
// With --stills, only those times are rendered (PNG) for quick checks.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile, mkdir, rm } from 'node:fs/promises';
import { extname, join, resolve, dirname } from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright'); // pre-installed Playwright
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const fps = +arg('--fps', 30);
const out = resolve(arg('--out', 'renders/short.mp4'));
const stills = arg('--stills', null);
const pageName = arg('--page', 'short.html');
const workers = +arg('--workers', 1);
const range = arg('--range', null); // internal: "from,to" frame indices for one worker
const tmp = resolve('renders/frames');
const encode = () => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', join(tmp, 'f%04d.png'),
  '-vf', 'unsharp=5:5:0.45:5:5:0', '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out]);

// Parallel mode: one headless browser per worker (each has its own software-GPU process).
if (workers > 1 && !range && !stills) {
  const total = Math.round(+arg('--duration', 20) * fps);
  await rm(tmp, { recursive: true, force: true });
  await mkdir(tmp, { recursive: true });
  const per = Math.ceil(total / workers), t0 = Date.now();
  await Promise.all(Array.from({ length: workers }, (_, w) => new Promise((ok, fail) => {
    const from = w * per, to = Math.min(total, from + per);
    const child = spawn(process.execPath, [fileURLToPath(import.meta.url), '--page', pageName, '--fps', String(fps), '--range', `${from},${to}`],
      { stdio: ['ignore', 'pipe', 'inherit'] });
    child.stdout.on('data', (d) => process.stdout.write(`[w${w}] ${d}`));
    child.on('exit', (c) => (c === 0 ? ok() : fail(new Error(`worker ${w} exited ${c}`))));
  })));
  await mkdir(dirname(out), { recursive: true });
  encode();
  console.log(`wrote ${out} in ${((Date.now() - t0) / 60000).toFixed(1)} min`);
  process.exit(0);
}

const dist = resolve('dist');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.glb': 'model/gltf-binary', '.ttf': 'font/ttf', '.css': 'text/css' };
const srv = createServer(async (req, res) => {
  try {
    const p = join(dist, decodeURIComponent(req.url.split('?')[0]));
    const body = await readFile(p);
    res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' });
    res.end(body);
  } catch { res.writeHead(404); res.end(); }
}).listen(0);

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
page.on('pageerror', (e) => console.error('pageerror', e.message));
page.on('console', (m) => m.type() === 'error' && console.error('console', m.text()));
await page.goto(`http://localhost:${srv.address().port}/${pageName}?capture`);
await page.waitForFunction(() => window.ready === true, null, { timeout: 120000 });
const frame = await page.$('#frame');

if (stills) {
  const dir = dirname(out);
  await mkdir(dir, { recursive: true });
  for (const t of stills.split(',').map(Number)) {
    await page.evaluate((t) => window.renderAt(t), t);
    await frame.screenshot({ path: join(dir, `still_${t.toFixed(2)}.png`) });
    console.log('still', t);
  }
} else {
  const duration = await page.evaluate(() => window.DURATION || 4.0);
  const n = Math.round(duration * fps);
  const [from, to] = range ? range.split(',').map(Number) : [0, n];
  if (!range) { await rm(tmp, { recursive: true, force: true }); }
  await mkdir(tmp, { recursive: true });
  const t0 = Date.now();
  for (let i = from; i < to; i++) {
    await page.evaluate((t) => window.renderAt(t), i / fps);
    await frame.screenshot({ path: join(tmp, `f${String(i).padStart(4, '0')}.png`) });
    if ((i - from) % 20 === 0) console.log(`frame ${i} (${i - from}/${to - from})  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
  if (!range) { await mkdir(dirname(out), { recursive: true }); encode(); console.log('wrote', out); }
}
await browser.close();
srv.close();
