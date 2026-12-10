#!/usr/bin/env node
/**
 * _rp-visual-check.mjs — 2026-09-26
 *
 * 🔴 為什麼需要這支：check-bundles / verify / audit-render 驗的都是
 *    「內部一致」（G-7）。它們不會告訴我畫面上有沒有：
 *      - 破圖（img 404 → naturalWidth 0）
 *      - 文字被容器裁掉看不見
 *      - 元素互相重疊
 *      - 整片空白（有渲染但什麼都看不到）
 *      - 橫向溢出（手機寬度爆版）
 *    我沒有視覺工具可以「看」截圖，所以改成量得出來的形狀。
 *
 * 四個視窗寬度 × 三個頁面都跑。
 */
import { spawn } from 'node:child_process';
import { rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..', 'bundles/relay-passage/examples');
const PAGES = ['home.html', 'article.html', 'ui-kit.html'];
const WIDTHS = [390, 768, 1100, 1440];
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9418;
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function waitCDP(port) {
  for (let i = 0; i < 50; i++) {
    try { const r = await fetch(`http://127.0.0.1:${port}/json/version`); if (r.ok) return (await r.json()).webSocketDebuggerUrl; } catch {}
    await sleep(200);
  }
  throw new Error('Chrome CDP 沒開起來');
}
function makeClient(ws) {
  let id = 0; const pending = new Map();
  ws.addEventListener('message', ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { const { resolve, reject } = pending.get(m.id); pending.delete(m.id);
      m.error ? reject(new Error(m.error.message)) : resolve(m.result); }
  });
  return (method, params = {}, sessionId) => {
    const mid = ++id;
    return new Promise((resolve, reject) => {
      pending.set(mid, { resolve, reject });
      ws.send(JSON.stringify({ id: mid, method, params, sessionId }));
      setTimeout(() => { if (pending.has(mid)) { pending.delete(mid); reject(new Error(`${method} 逾時`)); } }, 30000);
    });
  };
}

const userDir = `/tmp/rp-visual-${Date.now()}`;
const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${userDir}`,
  '--no-first-run', '--disable-extensions', '--allow-file-access-from-files',
  '--window-size=1440,900', 'about:blank',
], { stdio: 'ignore' });
const cleanup = () => { try { chrome.kill('SIGKILL'); } catch {} try { rmSync(userDir, { recursive: true, force: true }); } catch {} };
process.on('exit', cleanup);
process.on('SIGINT', () => { cleanup(); process.exit(1); });
process.on('SIGTERM', () => { cleanup(); process.exit(1); });

const INSPECT = `(() => {
  const out = { brokenImg: [], clipped: [], overflowPx: 0, visibleText: 0,
                paintedArea: 0, overlaps: [], zeroSize: [] };
  const vw = document.documentElement.clientWidth;

  for (const img of document.images) {
    if (!img.complete || img.naturalWidth === 0) {
      out.brokenImg.push(img.getAttribute('src') || '(no src)');
    }
  }

  /* 橫向溢出：任何元素右緣超出視窗多少 */
  for (const el of document.querySelectorAll('body *')) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) continue;
    if (r.right > vw + 1) out.overflowPx = Math.max(out.overflowPx, Math.round(r.right - vw));
  }

  /* 文字被裁掉：scrollHeight 明顯大於 clientHeight 且 overflow 是 hidden
     ⚠ 排除刻意的 line-clamp（那是設計，原站就有） */
  for (const el of document.querySelectorAll('h1,h2,h3,p,a,span,time,li')) {
    const s = getComputedStyle(el);
    if (s.overflow !== 'hidden' && s.overflowY !== 'hidden') continue;
    if (s.webkitLineClamp && s.webkitLineClamp !== 'none') continue;  /* 刻意截斷 */
    if (el.scrollHeight > el.clientHeight + 4 && el.clientHeight > 0) {
      out.clipped.push((el.tagName + '.' + String(el.className)).slice(0, 50));
    }
  }

  /* 可見文字量：有內容、有尺寸、不透明 */
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = walker.nextNode())) {
    const t = n.nodeValue.trim();
    if (!t) continue;
    const p = n.parentElement;
    if (!p) continue;
    const s = getComputedStyle(p);
    if (s.visibility === 'hidden' || s.display === 'none' || parseFloat(s.opacity) < 0.05) continue;
    const r = p.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    out.visibleText += t.length;
  }

  /* 主要區塊是否有實際面積（防「渲染了但整片空白」） */
  for (const sel of ['header', 'main', 'footer']) {
    const el = document.querySelector(sel);
    if (!el) { out.zeroSize.push(sel + '(缺)'); continue; }
    const r = el.getBoundingClientRect();
    out.paintedArea += Math.round(r.width * r.height);
    if (r.width < 10 || r.height < 10) out.zeroSize.push(sel + ' ' + Math.round(r.width) + 'x' + Math.round(r.height));
  }

  /* 卡片之間重疊（grid 崩掉的典型症狀） */
  const cards = [...document.querySelectorAll('.rp-card')].map(e => e.getBoundingClientRect());
  for (let i = 0; i < cards.length; i++) {
    for (let j = i + 1; j < cards.length; j++) {
      const a = cards[i], b = cards[j];
      const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (ox > 2 && oy > 2) out.overlaps.push(i + '/' + j + ' ' + Math.round(ox) + 'x' + Math.round(oy));
    }
  }
  return out;
})()`;

let ws, fails = 0, checks = 0;
const ok = (label, pass, extra = '') => {
  checks++; if (!pass) fails++;
  console.log(`    ${pass ? '✓' : '✗'} ${label}${extra ? ' — ' + extra : ''}`);
};

try {
  const wsUrl = await waitCDP(PORT);
  ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error('WS 失敗')); });
  const send = makeClient(ws);
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  for (const d of ['Page', 'Runtime']) await send(d + '.enable', {}, sessionId);

  for (const page of PAGES) {
    for (const w of WIDTHS) {
      await send('Emulation.setDeviceMetricsOverride',
        { width: w, height: 900, deviceScaleFactor: 1, mobile: w < 600 }, sessionId);
      await send('Page.navigate', { url: 'file://' + path.join(ROOT, page) }, sessionId);
      await sleep(1200);
      const r = await send('Runtime.evaluate', { expression: INSPECT, returnByValue: true }, sessionId);
      if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 300));
      const d = r.result.value;
      console.log(`  ${page} @ ${w}px`);
      ok('圖片全部載入', d.brokenImg.length === 0, d.brokenImg.join(', '));
      ok('無橫向溢出', d.overflowPx === 0, d.overflowPx ? `超出 ${d.overflowPx}px` : '');
      ok('無非預期裁字', d.clipped.length === 0, d.clipped.slice(0, 3).join(', '));
      ok('可見文字充足', d.visibleText > 200, `${d.visibleText} 字`);
      ok('主要區塊有面積', d.zeroSize.length === 0, d.zeroSize.join(', '));
      ok('卡片不重疊', d.overlaps.length === 0, d.overlaps.slice(0, 3).join(', '));
    }
  }
  console.log(`\n${fails === 0 ? '✅ 全部通過' : '🔴 ' + fails + ' 項未通過'} (${checks - fails}/${checks})`);
  process.exitCode = fails === 0 ? 0 : 1;
} finally {
  try { ws?.close(); } catch {}
  cleanup();
}
