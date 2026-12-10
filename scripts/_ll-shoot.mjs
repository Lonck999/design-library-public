/**
 * 產出 layer-ladder 的預覽截圖（ui-kit 與 home 各一張）。
 * 本 bundle 預設深色（原站就是），所以直接拍預設狀態。
 *
 * 🔴 含 exit handler —— 本 repo 有 55 支 spawn Chrome 的 .mjs 漏了這件事，
 *    逾時／中斷會留下永生瀏覽器且完全靜默
 *    （見 ~/.hermes/scripts/LESSONS.md §十三）。
 */
import { spawn } from 'node:child_process';
import { writeFile, rm } from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIR = path.join(ROOT, 'bundles', 'layer-ladder');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9418;
const PROFILE = `/tmp/ll-shot-${Date.now()}`;
const sleep = ms => new Promise(r => setTimeout(r, ms));

const proc = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`, '--headless=new', '--disable-gpu',
  '--no-first-run', '--no-default-browser-check', '--hide-scrollbars',
  '--force-device-scale-factor=2',
  '--window-size=1280,900',
  `--user-data-dir=${PROFILE}`, 'about:blank',
], { stdio: 'ignore' });

let closed = false;
const cleanup = () => {
  if (closed) return; closed = true;
  try { proc.kill('SIGTERM'); } catch {}
  setTimeout(() => { try { proc.kill('SIGKILL'); } catch {} }, 1500);
  rm(PROFILE, { recursive: true, force: true }).catch(() => {});
};
process.on('exit', cleanup);
process.on('SIGINT', () => { cleanup(); process.exit(130); });
process.on('SIGTERM', () => { cleanup(); process.exit(143); });

const getJSON = (p) => new Promise((res, rej) => {
  http.get({ host: '127.0.0.1', port: PORT, path: p }, r => {
    let d = ''; r.on('data', c => d += c);
    r.on('end', () => { try { res(JSON.parse(d)); } catch (e) { rej(e); } });
  }).on('error', rej);
});

try {
  let ver = null;
  for (let i = 0; i < 40 && !ver; i++) {
    try { ver = await getJSON('/json/version'); } catch { await sleep(400); }
  }
  if (!ver) throw new Error('Chrome 沒起來');

  const tabs = await getJSON('/json/list');
  const target = tabs.find(t => t.type === 'page');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

  let id = 0; const pend = new Map();
  ws.onmessage = (ev) => {
    const o = JSON.parse(ev.data);
    if (o.id && pend.has(o.id)) { pend.get(o.id)(o); pend.delete(o.id); }
  };
  const send = (method, params = {}) => new Promise(res => {
    const i = ++id; pend.set(i, res);
    ws.send(JSON.stringify({ id: i, method, params }));
  });

  await send('Page.enable');
  await send('Runtime.enable');

  const shots = [
    ['examples/ui-kit.html', 'assets/preview-ui-kit.png'],
    ['examples/home.html', 'assets/preview-home.png'],
  ];

  for (const [src, out] of shots) {
    await send('Page.navigate', { url: 'file://' + path.join(DIR, src) });
    await sleep(2200);
    // 🔴 captureBeyondViewport 拍完整頁，視窗維持真實比例
    // （KNOWN-ISSUES：用大視窗截 100dvh 的區塊會看起來像版面壞掉）
    const r = await send('Page.captureScreenshot', {
      format: 'png', captureBeyondViewport: true,
    });
    if (!r.result?.data) throw new Error('截圖失敗：' + src);
    const buf = Buffer.from(r.result.data, 'base64');
    await writeFile(path.join(DIR, out), buf);
    console.log(`✓ ${out}  ${(buf.length / 1024).toFixed(0)} KB`);
  }

  ws.close();
} finally {
  cleanup();
}
