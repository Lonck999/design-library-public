/**
 * 產出 pointer-branch 的預覽截圖。
 *
 * 🔴 這份 bundle 的核心是**同一頁在兩種裝置上長得不一樣** ——
 *    單張靜止截圖「在定義上」拍不到識別特徵（同 G-110 的形狀：
 *    捲動驅動頁面也是拍不到重點）。
 *    所以這支拍三張：
 *      preview-home.png        桌機（能 hover、細指標）
 *      preview-home-touch.png  觸控（不能 hover、粗指標）
 *      preview-home-light.png  淺色主題
 *
 * 🔴 切換裝置能力用 `Emulation.setTouchEmulationEnabled`，
 *    **不是** `setEmulatedMedia`（後者對 hover/pointer 完全無效，
 *    實測見 _pb-claims-2026-10-09.mjs 的檔頭說明）。
 *
 * 🔴 拍之前先斷言「能力真的切過去了」——
 *    否則兩張圖會是同一個狀態，而那兩張圖看起來完全正常，
 *    沒有人會發現它拍錯了（G-110／_ao-shoot 的同一條教訓）。
 *
 * 🔴 含 exit handler（本 repo 有 55 支 spawn Chrome 的 .mjs 漏了這件事）。
 */
import { spawn } from 'node:child_process';
import { writeFile, rm } from 'node:fs/promises';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIR = path.join(ROOT, 'bundles', 'pointer-branch');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9441;
const PROFILE = `/tmp/pb-shot-${Date.now()}`;
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* 走 http 不走 file:// —— file:// 下 sheet.cssRules 會擲 SecurityError（G-98），
   而本支要在截圖前讀 CSSOM 斷言能力切換生效。 */
const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript', '.png': 'image/png', '.svg': 'image/svg+xml',
};
const srv = createServer((req, res) => {
  const p = path.join(DIR, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(DIR) || !existsSync(p)) { res.writeHead(404); return res.end('404'); }
  res.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' });
  res.end(readFileSync(p));
});
await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
const httpPort = srv.address().port;

const proc = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`, '--headless=new', '--disable-gpu',
  '--no-first-run', '--no-default-browser-check',
  '--force-device-scale-factor=2',
  '--window-size=1280,1000',
  `--user-data-dir=${PROFILE}`, 'about:blank',
], { stdio: 'ignore' });

let closed = false;
const cleanup = () => {
  if (closed) return; closed = true;
  try { proc.kill('SIGTERM'); } catch {}
  setTimeout(() => { try { proc.kill('SIGKILL'); } catch {} }, 1500);
  try { srv.close(); } catch {}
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
  const ev = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
    return r.result?.result?.value;
  };

  await send('Page.enable');
  await send('Runtime.enable');

  /* 回報當下的能力狀態 ＋ 一個真的會變的幾何值（按鈕高度）。
     🔴 選擇器要能同時命中 home 與 ui-kit 兩頁 ——
        第一版只找 [data-ri-claim="hover-target"]（只有 home 有），
        於是加了 ui-kit 之後斷言會因「量不到按鈕高度」而失敗，
        ⚠️ 而那個錯誤訊息寫的是「標記不見了？」，
           讀起來像頁面壞了，實際上是**我的選擇器假設了只有一頁**。 */
  const STATE = `(() => {
    /* 🔴 量**列表項**不量按鈕：.pb-item 同時承載命中區（min-height）
          與格線重分配（grid-template-columns），
          是這份 bundle 識別度最集中的元件。
       ⚠️ 兩張 example 頁都有 .pb-item（home 的側欄、ui-kit 的彈出層示範），
          所以不必為不同頁寫不同選擇器。 */
    const item = document.querySelector('.pb-item');
    const cs = getComputedStyle(document.documentElement);
    const is = item ? getComputedStyle(item) : null;
    return JSON.stringify({
      hover: matchMedia('(hover: hover)').matches,
      coarse: matchMedia('(pointer: coarse)').matches,
      capHover: cs.getPropertyValue('--pb-cap-hover').trim(),
      capPointer: cs.getPropertyValue('--pb-cap-pointer').trim(),
      itemH: item ? Math.round(item.getBoundingClientRect().height * 100) / 100 : null,
      itemGrid: is ? is.gridTemplateColumns : null,
      itemFont: is ? is.fontSize : null,
      itemFrom: item ? (item.className || '(no class)') : null,
    });
  })()`;


  const shots = [
    { page: "examples/home.html",   out: 'assets/preview-home.png',       touch: false, light: false,
      want: { hover: true,  coarse: false }, label: '首頁 — 桌機（能 hover、細指標）' },
    { page: "examples/home.html",   out: 'assets/preview-home-touch.png', touch: true,  light: false,
      want: { hover: false, coarse: true  }, label: '首頁 — 觸控（不能 hover、粗指標）' },
    { page: "examples/home.html",   out: 'assets/preview-home-light.png', touch: false, light: true,
      want: { hover: true,  coarse: false }, label: '首頁 — 桌機 ＋ 淺色主題' },
    /* 🔴 ui-kit 也要兩種裝置各一張 —— 格線重分配與命中區正是本份的識別度，
          只拍一張等於只呈現一半。 */
    { page: "examples/ui-kit.html", out: 'assets/preview-ui-kit.png',       touch: false, light: false,
      want: { hover: true,  coarse: false }, label: 'UI Kit — 桌機' },
    { page: "examples/ui-kit.html", out: 'assets/preview-ui-kit-touch.png', touch: true,  light: false,
      want: { hover: false, coarse: true  }, label: 'UI Kit — 觸控' },
  ];

  for (const s of shots) {
    /* 🔴 每一張都重設能力 —— 不可依賴上一張的狀態 */
    await send('Emulation.setTouchEmulationEnabled',
      s.touch ? { enabled: true, maxTouchPoints: 5 } : { enabled: false });
    await send('Emulation.setDeviceMetricsOverride',
      { width: 1280, height: 1000, deviceScaleFactor: 2, mobile: false });
    await send('Emulation.setEmulatedMedia',
      { features: [{ name: 'prefers-color-scheme', value: s.light ? 'light' : 'dark' }] });

    await send('Page.navigate', { url: `http://127.0.0.1:${httpPort}/${s.page}` });
    await sleep(2200);

    const raw = await ev(STATE);
    const st = JSON.parse(raw || '{}');

    /* 🔴 能力沒切過去就別拍 —— 拍出來的圖看起來完全正常，
       而且兩張會是同一個狀態，沒有人會發現（G-110 的形狀）。 */
    if (st.hover !== s.want.hover || st.coarse !== s.want.coarse) {
      throw new Error(
        `能力沒切到預期狀態，拒絕截圖：${s.out}\n` +
        `      預期 hover=${s.want.hover} coarse=${s.want.coarse}\n` +
        `      實際 hover=${st.hover} coarse=${st.coarse}`
      );
    }
    /* 🔴 再斷言幾何真的跟著變了 —— 能力對了但 CSS 沒生效也要抓到。
          本份量的是**列表項**而不是按鈕：它同時承載命中區與格線重分配，
          是這份 bundle 識別度最集中的元件。 */
    if (!st.itemH) throw new Error(`量不到列表項高度（.pb-item 不見了？）：${s.out}`);
    const expectH = s.touch ? 36 : 28;
    if (Math.abs(st.itemH - expectH) > 1) {
      throw new Error(
        `列表項高度 ${st.itemH}px 不是預期的 ${expectH}px —— ` +
        `能力切了但 CSS 沒跟上：${s.out}`
      );
    }
    /* 🔴 格線也要斷言 —— 這是本份與第 1 份的分界，不可只驗高度。
          ⚠️ 只驗高度的話，「格線退化成等比放大」會靜默通過，
             而那正是本份要與之區別的做法。 */
    const wantCol = s.touch ? '8px' : '10px';
    if (!st.itemGrid || st.itemGrid.split(/\s+/)[0] !== wantCol) {
      throw new Error(
        `列表項格線首欄是 ${st.itemGrid ? st.itemGrid.split(/\s+/)[0] : '(量不到)'}，` +
        `預期 ${wantCol}（完整值 ${st.itemGrid}）：${s.out}`
      );
    }

    await sleep(500);
    const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
    if (!r.result?.data) throw new Error('截圖失敗：' + s.out);
    const buf = Buffer.from(r.result.data, 'base64');
    await writeFile(path.join(DIR, s.out), buf);
    console.log(
      `✓ ${s.out}  ${(buf.length / 1024).toFixed(0)} KB  ` +
      `${s.label} — 列表項實高=${st.itemH}px 格線=${st.itemGrid} 欄位來源=${st.itemFrom}`
    );
  }

  ws.close();
} finally {
  cleanup();
}
