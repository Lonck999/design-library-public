#!/usr/bin/env node
/**
 * 一次性診斷：relay-passage（una.im）為什麼 buttons=1 / cards=0。
 *
 * G-7：sampleHealth 有 warning 就要停下來查清楚原因，不能往下做。
 * 兩個互斥假設，本腳本要能分辨是哪一個：
 *   H1（擷取失敗）選擇器接不住原站真元件 —— 像 ibm 的 Web Components，
 *      真按鈕/真卡片存在但從未進入候選，抓到的是第三方 widget。
 *   H2（有效結果）原站真的只有 1 顆按鈕、且文章項沒有任何 surface
 *      （無底色、無邊框、無陰影）→ 0 是原站的設計事實，非失敗（G-9/G-32）。
 *
 * 判準：
 *   - `<button>` / `[role=button]` / `*btn*` 的可見總數，與 capture 抓到的 1 比對
 *   - 四個 a.blog（首頁文章項）的 computed bg / border / shadow，
 *     三者全無 → 過不了 capture.mjs 卡片濾網（第 752-753 行）是正確行為
 *   - 全頁「>120x60 且帶底色或邊框或陰影」的第一方區塊清單
 *     → 若整站幾乎為零，則本站是「無卡片 surface」的設計，H2 成立
 *   - 順便印 viewTransitionName，確認四項各有具名（本 bundle 的核心語意）
 *
 * 依 repo 既有做法用裸 CDP（同 _sda-sample-probe.mjs），不引入 npm 相依。
 * 🔴 spawn 的下一行就掛 exit handler（scripts/LESSONS.md：55 支 .mjs 曾留下永生瀏覽器）。
 */
import { spawn } from 'node:child_process';
import { rmSync } from 'node:fs';

const URL = 'https://api.example.com/';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9412;
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function waitCDP(port) {
  for (let i = 0; i < 50; i++) {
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
      }, 30000);
    });
  };
}

const userDir = `/tmp/una-probe-${Date.now()}`;
const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${userDir}`,
  '--no-first-run', '--disable-extensions',
  '--window-size=1440,900', 'about:blank',
], { stdio: 'ignore' });

const cleanup = () => {
  try { chrome.kill('SIGKILL'); } catch {}
  try { rmSync(userDir, { recursive: true, force: true }); } catch {}
};
process.on('exit', cleanup);
process.on('SIGINT', () => { cleanup(); process.exit(1); });
process.on('SIGTERM', () => { cleanup(); process.exit(1); });

const MEASURE = `(() => {
  const vis = el => {
    const r = el.getBoundingClientRect(), s = getComputedStyle(el);
    return r.width > 1 && r.height > 1 && s.display !== 'none' &&
           s.visibility !== 'hidden' && parseFloat(s.opacity) > 0.05;
  };
  const transparent = c => /rgba\\(0, 0, 0, 0\\)|transparent/.test(c);
  const out = { interactive: [], blogItems: [], surfaces: [], surfaceTotalScanned: 0 };

  for (const el of document.querySelectorAll('button,[role=button],input[type=submit],a[class*=btn],a[class*=button],[class*=btn],[class*=button]')) {
    if (!vis(el)) continue;
    const s = getComputedStyle(el), r = el.getBoundingClientRect();
    out.interactive.push({
      tag: el.tagName.toLowerCase(), cls: String(el.className).slice(0, 50),
      text: (el.textContent || '').trim().slice(0, 34),
      bg: s.backgroundColor, color: s.color,
      border: s.borderTopWidth + ' ' + s.borderTopStyle,
      radius: s.borderRadius, padding: s.padding,
      size: Math.round(r.width) + 'x' + Math.round(r.height),
    });
  }

  for (const el of document.querySelectorAll('a.blog')) {
    const s = getComputedStyle(el), r = el.getBoundingClientRect();
    out.blogItems.push({
      href: el.getAttribute('href'), vtn: s.viewTransitionName,
      bg: s.backgroundColor, bgImage: s.backgroundImage.slice(0, 40),
      border: s.borderTopWidth + ' ' + s.borderTopStyle,
      shadow: s.boxShadow.slice(0, 40), radius: s.borderRadius, padding: s.padding,
      passesCapturePaintFilter: (r.width > 120 && r.height > 60 &&
        (!transparent(s.backgroundColor) || parseFloat(s.borderTopWidth) > 0 || s.boxShadow !== 'none')),
      size: Math.round(r.width) + 'x' + Math.round(r.height),
    });
  }

  for (const el of document.querySelectorAll('body *')) {
    out.surfaceTotalScanned++;
    if (!vis(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 120 || r.height < 60) continue;
    const s = getComputedStyle(el);
    if (!transparent(s.backgroundColor) || parseFloat(s.borderTopWidth) > 0 || s.boxShadow !== 'none') {
      out.surfaces.push({
        tag: el.tagName.toLowerCase(), cls: String(el.className).slice(0, 40),
        bg: s.backgroundColor, border: s.borderTopWidth + ' ' + s.borderTopStyle,
        shadow: s.boxShadow.slice(0, 40),
        size: Math.round(r.width) + 'x' + Math.round(r.height),
      });
    }
  }
  return out;
})()`;

let ws;
try {
  const wsUrl = await waitCDP(PORT);
  ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error('WS 失敗')); });
  const send = makeClient(ws);

  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  await send('Page.enable', {}, sessionId);
  await send('Runtime.enable', {}, sessionId);
  await send('Log.enable', {}, sessionId);

  await send('Page.navigate', { url: URL }, sessionId);
  await sleep(4000);

  const r = await send('Runtime.evaluate', { expression: MEASURE, returnByValue: true }, sessionId);
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 400));
  const d = r.result.value;

  console.log(`=== 可見互動元素 ${d.interactive.length} 個（capture 抓到 1）===`);
  for (const b of d.interactive) console.log('  ' + JSON.stringify(b));

  console.log(`\n=== a.blog 首頁文章項 ${d.blogItems.length} 個 ===`);
  for (const b of d.blogItems) console.log('  ' + JSON.stringify(b));

  console.log(`\n=== 帶底色/邊框/陰影且 >120x60 的區塊 ${d.surfaces.length} 個（掃過 ${d.surfaceTotalScanned} 個元素）===`);
  for (const s of d.surfaces.slice(0, 25)) console.log('  ' + JSON.stringify(s));

  const anyBlogPaints = d.blogItems.some(b => b.passesCapturePaintFilter);
  console.log('\n---- 判定 ----');
  console.log('a.blog 有任何一個過得了 capture 卡片濾網？', anyBlogPaints);
  console.log(anyBlogPaints
    ? '🔴 H1 疑慮：有文章項本該被收成卡片卻沒進 computed.json → 查 capture 的 class 判準'
    : '✅ H2：文章項沒有底色/邊框/陰影 → capture 判 0 卡片是正確行為，空是有效結果');
} finally {
  try { ws?.close(); } catch {}
  cleanup();
}
