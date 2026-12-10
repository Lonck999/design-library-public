/**
 * _ts-shoot-2026-10-01.mjs — 產出 tether-stack 的預覽截圖
 *
 * 🔴 這份 bundle 的識別特徵是**位置與尺寸的計算結果**，
 *    而它在靜止的、空間充裕的截圖裡「看起來就是一般網頁」。
 *    所以拍之前要先把該看到的東西弄出來，而且**拍不到就拒絕寫檔**：
 *
 *      ui-kit  → 打開 popover ＋ 確認浮層真的貼著錨點且與它同寬
 *      home    → 打開導覽的 popover
 *      窄版    → 420px，讓退路真的觸發（這張才看得出「它會自己換位置」）
 *
 * 🔴 含 exit handler（本 repo 有 55 支 spawn Chrome 的 .mjs 漏了這件事，
 *    留下永生瀏覽器且完全靜默）。
 */
import { spawn } from 'node:child_process';
import { writeFile, rm } from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIR = path.join(ROOT, 'bundles', 'tether-stack');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9461 + Math.floor(Math.random() * 200);
const PROFILE = `/tmp/ts-shot-${Date.now()}`;
const sleep = ms => new Promise(r => setTimeout(r, ms));

const proc = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`, '--headless=new', '--disable-gpu',
  '--no-first-run', '--no-default-browser-check', '--hide-scrollbars',
  '--allow-file-access-from-files',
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
process.on('uncaughtException', e => { console.error(e); cleanup(); process.exit(1); });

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
  const ev_ = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r?.result?.exceptionDetails) {
      throw new Error('頁面內執行失敗：' + r.result.exceptionDetails.exception?.description?.slice(0, 200));
    }
    return r?.result?.result?.value;
  };

  await send('Page.enable');
  await send('Runtime.enable');

  /* 🔴 拍照前的「這張圖真的看得到特徵嗎」檢查。
     拍不到就丟錯，不寫檔 —— 一張「看不出特徵」的圖看起來完全正常，
     沒有人會發現它拍錯了（G-110 的形狀）。 */
  const ASSERT_TETHERED = `(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const out = { opened: [], tethered: 0, sizeLinked: 0 };
    for (const b of document.querySelectorAll('[popovertarget]')) {
      const t = document.getElementById(b.getAttribute('popovertarget'));
      if (!t) continue;
      try { t.showPopover(); out.opened.push(t.id); } catch {}
    }
    await wait(500);
    /* 量所有錨定浮層：有沒有貼著錨點 + 有沒有與錨點同寬 */
    for (const o of document.querySelectorAll('[class*="ts-overlay"], .ts-field__hint, .ts-popover')) {
      const name = getComputedStyle(o).getPropertyValue('position-anchor').trim();
      if (!name || name === 'normal') continue;
      let a = null;
      for (const cand of document.querySelectorAll('*')) {
        if (getComputedStyle(cand).getPropertyValue('anchor-name').trim() === name) { a = cand; break; }
      }
      if (!a) continue;
      const ar = a.getBoundingClientRect(), or_ = o.getBoundingClientRect();
      if (Math.abs(or_.top - ar.bottom) < 14 || Math.abs(ar.top - or_.bottom) < 14) out.tethered++;
      if (Math.abs(or_.width - ar.width) < 2) out.sizeLinked++;
    }
    out.popoverOpen = document.querySelectorAll(':popover-open').length;
    return out;
  })()`;

  const shots = [
    { src: 'examples/ui-kit.html', out: 'assets/preview-ui-kit.png', w: 1280, h: 900, scheme: 'light' },
    { src: 'examples/home.html',   out: 'assets/preview-home.png',   w: 1280, h: 900, scheme: 'light' },
    { src: 'examples/home.html',   out: 'assets/preview-home-dark.png', w: 1280, h: 900, scheme: 'dark' },
    /* 🔴 窄版：這張是唯一看得出「退路會自己換位置」的圖 */
    { src: 'examples/ui-kit.html', out: 'assets/preview-ui-kit-narrow.png', w: 420, h: 900, scheme: 'light' },
  ];

  for (const s of shots) {
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: s.scheme }] });
    await send('Emulation.setDeviceMetricsOverride', { width: s.w, height: s.h, deviceScaleFactor: 2, mobile: false });
    await send('Page.navigate', { url: 'file://' + path.join(DIR, s.src) });
    await sleep(2600);

    const state = await ev_(ASSERT_TETHERED);
    if (!state.tethered) {
      throw new Error(`沒有任何浮層貼著錨點，拒絕截圖：${s.src} @${s.w}px  ` + JSON.stringify(state));
    }
    /* ui-kit 必須同時看得到「尺寸連動」那一組 */
    if (s.src.includes('ui-kit') && !state.sizeLinked) {
      throw new Error(`看不到尺寸連動，拒絕截圖：${s.src} @${s.w}px  ` + JSON.stringify(state));
    }
    await sleep(600);

    const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
    if (!r.result?.data) throw new Error('截圖失敗：' + s.src);
    const buf = Buffer.from(r.result.data, 'base64');
    await writeFile(path.join(DIR, s.out), buf);
    console.log(`✓ ${s.out}  ${(buf.length / 1024).toFixed(0)} KB  ` +
      `（${s.scheme} @${s.w}px｜貼住 ${state.tethered}｜同寬 ${state.sizeLinked}｜popover ${state.popoverOpen}）`);
  }

  ws.close();
} finally {
  cleanup();
}
