#!/usr/bin/env node
/**
 * _sc-shoot.mjs — 拍 scroll-cinema 的預覽圖
 *
 * 🔴 為什麼首頁**不能**用整頁截圖（實測後改的）：
 *   第一版用 captureBeyondViewport 拍整頁，結果 1280×10526 的圖裡
 *   有一段 **4340px 的純白空白帶**，有內容的列只佔 9.4%
 *   （`_sc-shot-check.mjs` 量出來的）。
 *
 *   原因不是版面壞掉，是**整頁截圖對捲動驅動的頁面本來就沒有意義**：
 *   `.sc-hscroll` 是 500vh（4500px）的捲動跑道，裡面的 sticky 內容
 *   在任一捲動位置只佔 100vh —— 整頁快照把跑道的長度照實拍出來，
 *   於是 4400px 是空的。`.sc-stack__item` 的 sticky 也同理。
 *
 *   ⚠ 更根本的問題：這套系統的重點是「捲動時畫面怎麼變」，
 *   一張凍結的整頁圖**在定義上就拍不到它**。
 *
 *   → 改成：拍三個捲動位置的視窗快照，直向拼成一張「捲動歷程圖」。
 *
 * ⚠ ui-kit.html 仍用整頁截圖 —— 它刻意全靜態，沒有 sticky 跑道，
 *   實測空白帶只有 88px、內容佔比 39.8%，整頁圖是合適的。
 *
 * 用法：node scripts/_sc-shoot.mjs
 */
import { spawn } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIR = path.join(ROOT, 'bundles', 'scroll-cinema');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9700 + Math.floor(Math.random() * 200);
const sleep = ms => new Promise(r => setTimeout(r, ms));

const SHOTS = [
  { page: 'examples/ui-kit.html', out: 'assets/preview-ui-kit.png', scrollTo: 0, full: true },
];

/* 首頁：三個捲動位置的視窗快照，直向拼接成「捲動歷程圖」
   🔴 停點是量出來的，不是憑感覺填的（`scripts/_sc-positions.mjs`）：

     reveal-grid    top=895   h=598   → 置中 7.1%
     stack-host     top=1762  h=1984  → 置中 21.9%
     carousel-host  top=4572  h=452   → 置中 41.3%

   ⚠ 第一版填的 0.13 / 0.34 / 0.52 全部落在區塊之間的空隙，
   所以拼出來的圖內容佔比只有 13.8%（低於全庫健康下限 21.2%）。
   ⚠ 刻意跳過 0%：首屏是 60vh 的留白 hero，拍起來幾乎全白。
   ⚠ 刻意跳過 hscroll（置中 68%）：它是 4500px 的捲動跑道，
     任一瞬間只有一片色塊，靜態圖看不出它在做什麼。 */
const HOME_STOPS = [
  { at: 0.071, label: '進場揭露　animation-timeline: view()' },
  { at: 0.219, label: '堆疊卡片　具名 view-timeline + range 切片' },
  { at: 0.413, label: '輪播標記點　timeline-scope' },
];

async function waitCDP(port) {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (r.ok) return (await r.json()).webSocketDebuggerUrl;
    } catch {}
    await sleep(200);
  }
  throw new Error('Chrome CDP 沒開起來');
}

function makeClient(ws) {
  let id = 0;
  const pending = new Map();
  ws.addEventListener('message', ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) {
      const { resolve, reject } = pending.get(m.id);
      pending.delete(m.id);
      m.error ? reject(new Error(m.error.message)) : resolve(m.result);
    }
  });
  return (method, params = {}, sessionId) => {
    const mid = ++id;
    return new Promise((resolve, reject) => {
      pending.set(mid, { resolve, reject });
      ws.send(JSON.stringify({ id: mid, method, params, sessionId }));
      setTimeout(() => {
        if (pending.has(mid)) { pending.delete(mid); reject(new Error(`${method} 逾時`)); }
      }, 60000);
    });
  };
}

const userDir = `/tmp/sc-shoot-${Date.now()}`;
const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${userDir}`,
  '--no-first-run', '--disable-extensions', '--allow-file-access-from-files',
  '--window-size=1280,900', 'about:blank',
], { stdio: 'ignore' });

try {
  const wsUrl = await waitCDP(PORT);
  const ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => {
    ws.addEventListener('open', res, { once: true });
    ws.addEventListener('error', rej, { once: true });
  });
  const send = makeClient(ws);
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  await send('Page.enable', {}, sessionId);
  await send('Runtime.enable', {}, sessionId);

  for (const shot of SHOTS) {
    await send('Emulation.setDeviceMetricsOverride',
      { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }, sessionId);
    await send('Page.navigate', { url: `file://${path.join(DIR, shot.page)}` }, sessionId);
    await sleep(2500);

    /* 捲一輪推進 view timeline，再回到指定位置 */
    await send('Runtime.evaluate', {
      expression: `(async () => {
        const step = window.innerHeight * 0.5;
        for (let y = 0; y < document.body.scrollHeight; y += step) {
          window.scrollTo(0, y); await new Promise(r => setTimeout(r, 90));
        }
        window.scrollTo(0, document.body.scrollHeight * ${shot.scrollTo});
        await new Promise(r => setTimeout(r, 700));
      })()`,
      awaitPromise: true, returnByValue: true,
    }, sessionId);

    const { data } = await send('Page.captureScreenshot',
      { format: 'png', captureBeyondViewport: shot.full }, sessionId);
    const out = path.join(DIR, shot.out);
    await writeFile(out, Buffer.from(data, 'base64'));
    console.log(`✓ ${shot.out}  ${(Buffer.from(data, 'base64').length / 1024).toFixed(0)} KB`);
  }

  /* ---------- 首頁：捲動歷程圖 ---------- */
  await send('Emulation.setDeviceMetricsOverride',
    { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }, sessionId);
  await send('Page.navigate',
    { url: `file://${path.join(DIR, 'examples', 'home.html')}` }, sessionId);
  await sleep(2500);

  /* 先捲一輪推進所有 view timeline，否則第一格會拍到未進場的狀態 */
  await send('Runtime.evaluate', {
    expression: `(async () => {
      const step = window.innerHeight * 0.5;
      for (let y = 0; y < document.body.scrollHeight; y += step) {
        window.scrollTo(0, y); await new Promise(r => setTimeout(r, 80));
      }
    })()`,
    awaitPromise: true, returnByValue: true,
  }, sessionId);

  const frames = [];
  for (const stop of HOME_STOPS) {
    await send('Runtime.evaluate', {
      expression: `(async () => {
        window.scrollTo(0, document.body.scrollHeight * ${stop.at});
        await new Promise(r => setTimeout(r, 800));
      })()`,
      awaitPromise: true, returnByValue: true,
    }, sessionId);
    const { data } = await send('Page.captureScreenshot',
      { format: 'png', captureBeyondViewport: false }, sessionId);
    frames.push(data);
    console.log(`  · 拍到 ${stop.label}（捲動 ${(stop.at * 100).toFixed(0)}%）`);
  }

  /* 在瀏覽器裡把三格直向拼起來，順便標上捲動位置 */
  const { result: stitched } = await send('Runtime.evaluate', {
    expression: `(async () => {
      const b64s = ${JSON.stringify(frames)};
      const labels = ${JSON.stringify(HOME_STOPS.map(s => s.label + '　捲動 ' + (s.at * 100).toFixed(0) + '%'))};
      const imgs = [];
      for (const b of b64s) {
        const im = new Image();
        im.src = 'data:image/png;base64,' + b;
        await im.decode();
        imgs.push(im);
      }
      const GAP = 28, FOOT = 36, W = imgs[0].naturalWidth;
      const H = imgs.reduce((a, im) => a + im.naturalHeight, 0) + GAP * imgs.length + FOOT;
      const cv = new OffscreenCanvas(W, H);
      const ctx = cv.getContext('2d');
      ctx.fillStyle = '#cccccc';
      ctx.fillRect(0, 0, W, H);
      let y = 0;
      for (let i = 0; i < imgs.length; i++) {
        ctx.fillStyle = '#333333';
        ctx.font = 'bold 16px -apple-system, sans-serif';
        ctx.fillText(labels[i], 16, y + 19);
        y += GAP;
        ctx.drawImage(imgs[i], 0, y);
        y += imgs[i].naturalHeight;
      }
      /* 🔴 底部收邊帶：視窗快照必然停在內容中間（它就是一個視窗），
         直接結束會被 _sc-shot-check 判成「內容被切斷」—— 而那個判定是對的。
         加一條說明帶，讓圖有明確的結尾。 */
      ctx.fillStyle = '#cccccc';
      ctx.fillRect(0, y, W, FOOT);
      ctx.fillStyle = '#333333';
      ctx.font = '14px -apple-system, sans-serif';
      ctx.fillText('三格皆為 1280×900 視窗快照，取自同一頁的不同捲動位置', 16, y + 23);
      const blob = await cv.convertToBlob({ type: 'image/png' });
      const buf = new Uint8Array(await blob.arrayBuffer());
      let s = '';
      for (let i = 0; i < buf.length; i++) s += String.fromCharCode(buf[i]);
      return btoa(s);
    })()`,
    awaitPromise: true, returnByValue: true,
  }, sessionId);

  const homeBuf = Buffer.from(stitched.value, 'base64');
  await writeFile(path.join(DIR, 'assets', 'preview-home.png'), homeBuf);
  console.log(`✓ assets/preview-home.png  ${(homeBuf.length / 1024).toFixed(0)} KB（三格捲動歷程）`);

  ws.close();
} finally {
  chrome.kill();
}
