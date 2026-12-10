/**
 * 產出 anchored-overlay 的預覽截圖。
 *
 * 🔴 這份 bundle 的核心是**浮層打開後的樣子** ——
 *    靜止截圖看不到任何識別特徵（跟一般網站沒兩樣）。
 *    這與 G-110（捲動驅動頁面「在定義上」拍不到重點）同型，
 *    所以這支在拍之前會先 showPopover() 把浮層打開。
 *
 * 🔴 含 exit handler（本 repo 有 55 支 spawn Chrome 的 .mjs 漏了這件事）。
 */
import { spawn } from 'node:child_process';
import { writeFile, rm } from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIR = path.join(ROOT, 'bundles', 'anchored-overlay');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9421;
const PROFILE = `/tmp/ao-shot-${Date.now()}`;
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

  /* 開浮層：popover 是互斥的（popover="auto" 同時只能開一個同層），
     所以挑不同錨點、彼此不會互踢的幾個。 */
  const OPEN = ids => `
    (() => {
      const opened = [];
      for (const id of ${JSON.stringify(ids)}) {
        const el = document.getElementById(id);
        if (!el) continue;
        try { el.showPopover(); opened.push(id); } catch (e) {}
      }
      return JSON.stringify({ opened, total: document.querySelectorAll(':popover-open').length });
    })()
  `;

  const shots = [
    ['examples/ui-kit.html', 'assets/preview-ui-kit.png', ['ov1'], null],
    ['examples/home.html', 'assets/preview-home.png', ['more-menu'], null],
    ['examples/home.html', 'assets/preview-home-dark.png', ['more-menu'], 'dark'],
  ];

  for (const [src, out, popIds, mode] of shots) {
    await send('Page.navigate', { url: 'file://' + path.join(DIR, src) });
    await sleep(2400);

    if (mode) {
      await send('Runtime.evaluate', {
        expression: `document.documentElement.dataset.colorMode = ${JSON.stringify(mode)};`,
      });
      await sleep(400);
    }

    const r0 = await send('Runtime.evaluate', {
      expression: OPEN(popIds), returnByValue: true,
    });
    const state = r0.result?.result?.value;
    /* 🔴 浮層沒打開就別拍 —— 拍出來會是一張「看不出特徵」的圖，
       而那張圖看起來完全正常，沒有人會發現它拍錯了（G-110 的形狀）。 */
    const parsed = JSON.parse(state || '{}');
    if (!parsed.total) throw new Error(`浮層沒打開，拒絕截圖：${src} (${popIds.join(',')})`);

    /* 等動畫跑完，不然拍到半透明的第一格 */
    await sleep(700);

    const r = await send('Page.captureScreenshot', {
      format: 'png', captureBeyondViewport: true,
    });
    if (!r.result?.data) throw new Error('截圖失敗：' + src);
    const buf = Buffer.from(r.result.data, 'base64');
    await writeFile(path.join(DIR, out), buf);
    console.log(`✓ ${out}  ${(buf.length / 1024).toFixed(0)} KB  （浮層 ${parsed.total} 個已開）`);
  }

  ws.close();
} finally {
  cleanup();
}
