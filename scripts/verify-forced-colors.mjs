#!/usr/bin/env node
/**
 * verify-forced-colors.mjs — 稽核 preference-adaptive bundle 的「高對比模式防線」
 *
 * 🔴 為什麼要有這支（2026-09-30，nhs-forced 的負向控制結果）：
 *    既有三關（audit-render / verify / check-bundles）對這類 bundle
 *    的核心主張**完全沒有鑑別力**。實測植入三個真的會犯的 bug，
 *    三關全部綠燈：
 *
 *      植入1  拿掉按鈕的透明邊框     → 全綠（高對比下按鈕失去外框）
 *      植入2  焦點環改用 box-shadow → 全綠（高對比下焦點完全消失）
 *      植入3  卡片拿掉隱形邊框       → 全綠（高對比下卡片消失）
 *      植入4  文字改淺灰（對照組）   → ✅ 被抓到（證明關卡本身沒壞）
 *
 *    ⚠ 三個都是**一般模式下沒有任何視覺變化**的改動 ——
 *      截圖比對、目視瀏覽、沙箱字串檢查在結構上就不可能發現。
 *
 * 本支開真瀏覽器、用 CDP 強制 forced-colors，量 computed，檢查四件事：
 *
 *   ① 按鈕在 forced-colors 下有沒有可見的邊界
 *      （border-width > 0 且顏色不透明，或偽元素有）
 *   ② 焦點環有沒有活下來
 *      （:focus 時 outline-width > 0 且 outline-style ≠ none）
 *      🔴 box-shadow 在這個模式下會被整個移除，不算數
 *   ③ 卡片／面板有沒有可見的邊界（背景落差在這裡塌掉了）
 *   ④ 有沒有 JS 設的行內顏色（那不會被 forced-colors 接管）
 *
 * 用法：
 *   node scripts/verify-forced-colors.mjs <bundle>...    指定 bundle
 *   node scripts/verify-forced-colors.mjs --all          掃全部有 forced-colors 的
 *
 * exit 0 = 全通過；exit 1 = 有 bundle 沒過；exit 2 = 執行失敗
 */
import { spawn } from 'node:child_process';
import { readdir, readFile, mkdtemp, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUNDLES = path.join(ROOT, 'bundles');
const C = { r: '\x1b[31m', g: '\x1b[32m', y: '\x1b[33m', d: '\x1b[2m', b: '\x1b[1m', x: '\x1b[0m' };

const argv = process.argv.slice(2);
let names = argv.filter(a => !a.startsWith('--'));

/* --all：只挑「CSS 裡真的有 forced-colors」的 bundle。
   🔴 對沒寫這件事的 bundle 跑本檢查是誤報 —— 它們沒有主張要驗。 */
if (argv.includes('--all') || !names.length) {
  const dirs = (await readdir(BUNDLES, { withFileTypes: true }))
    .filter(d => d.isDirectory()).map(d => d.name).sort();
  names = [];
  for (const n of dirs) {
    let css = '';
    for (const p of ['styles.css', 'tokens/colors.css', 'components/components.css', 'components/layout.css']) {
      const f = path.join(BUNDLES, n, p);
      if (existsSync(f)) css += await readFile(f, 'utf8');
    }
    if (/@media[^{]*forced-colors\s*:\s*active/i.test(css)) names.push(n);
  }
  console.log(`${C.d}--all：${dirs.length} 份中有 ${names.length} 份寫了 forced-colors${C.x}`);
}

if (!names.length) { console.log('沒有要檢查的 bundle'); process.exit(0); }

/* ---------- 瀏覽器 ---------- */
const PORT = 9333 + Math.floor(Math.random() * 300);
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const profile = await mkdtemp(path.join(tmpdir(), 'vfc-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--headless=new', '--no-first-run', '--disable-gpu', '--hide-scrollbars',
  '--allow-file-access-from-files', '--window-size=1440,900'], { stdio: 'ignore' });
let cleaned = false;
const cleanup = () => { if (cleaned) return; cleaned = true;
  try { chrome.kill('SIGKILL'); } catch {} rm(profile, { recursive: true, force: true }).catch(() => {}); };
process.on('exit', cleanup);
for (const s of ['SIGINT','SIGTERM','SIGHUP','uncaughtException']) process.on(s, () => { cleanup(); process.exit(2); });

async function wsUrl() {
  for (let i = 0; i < 60; i++) {
    try { const j = await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json();
      if (j.webSocketDebuggerUrl) return j.webSocketDebuggerUrl; } catch {}
    await new Promise(r => setTimeout(r, 300));
  } throw new Error('Chrome 沒起來');
}
const ws = new globalThis.WebSocket(await wsUrl());
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0; const waiting = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); } };
const send = (method, params = {}, sid) => new Promise(res => { const mid = ++id; waiting.set(mid, res);
  ws.send(JSON.stringify({ id: mid, method, params, sessionId: sid })); });
const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank' });
const { result: { sessionId } } = await send('Target.attachToTarget', { targetId, flatten: true });
const S = (m, p) => send(m, p, sessionId);
await S('Page.enable'); await S('Runtime.enable'); await S('Log.enable');
const evalJs = async e => (await S('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }))?.result?.result?.value;

const PROBE = `(() => {
  /* 🔴 clearRect 必備：canvas 預設 source-over，transparent 不會覆蓋
     前一次的像素 → 透明色會讀回上一個顏色（G-138）。 */
  const cx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const norm = s => { if (!s) return { r:0,g:0,b:0,a:0 };
    cx.clearRect(0,0,1,1); cx.fillStyle='#000'; cx.fillStyle=s; cx.fillRect(0,0,1,1);
    const d = cx.getImageData(0,0,1,1).data;
    return { r:d[0], g:d[1], b:d[2], a:d[3]/255 }; };
  const px = v => parseFloat(v) || 0;
  const vis = el => { const r = el.getBoundingClientRect();
    return r.width > 4 && r.height > 4 && getComputedStyle(el).visibility !== 'hidden'; };
  const label = el => el.tagName.toLowerCase() + '.' + String(el.className || '').trim().split(/\\s+/)[0];

  /* 可見邊界 = 本體或任一偽元素有「寬度>0 且不透明」的邊框 */
  const hasEdge = el => {
    for (const pe of [null, '::before', '::after']) {
      const cs = getComputedStyle(el, pe);
      if (pe && (cs.content === 'none' || !cs.content)) continue;
      const w = Math.max(px(cs.borderTopWidth), px(cs.borderLeftWidth),
                         px(cs.borderBottomWidth), px(cs.borderRightWidth));
      if (w <= 0) continue;
      const c = norm(cs.borderTopColor);
      if (c.a > 0.1) return { via: pe || 'self', w, color: c };
    }
    return null;
  };

  const btns = [...document.querySelectorAll('button, .nf-btn, [data-comp="button"], [class*="btn"], [role="button"]')].filter(vis).slice(0, 12);
  const cards = [...document.querySelectorAll('[class*="card"], [class*="panel"], [data-comp="card"], [data-comp="panel"]')].filter(vis).slice(0, 12);

  /* 焦點環：真的 focus 再量。box-shadow 在此模式下被移除，不算數。
     🔴 排除 disabled／aria-disabled：那些元素在規格上**根本不能取得焦點**，
        el.focus() 不會有任何效果 → outline 必為 0。
        把它們算進來是誤報（WCAG 明文豁免 disabled 元件，見 AGENT-LESSONS G-6）。
     ⚠ 這個排除條件很窄，只認「瀏覽器真的不給焦點」的兩種情況 ——
        不可擴大成「看起來不需要焦點的元素」，那會把真 bug 一起放行。 */
  const canFocus = el =>
    !el.disabled &&
    el.getAttribute('aria-disabled') !== 'true' &&
    el.getAttribute('tabindex') !== '-1';
  const focusables = [...document.querySelectorAll('a[href], button, input, select, textarea, summary')]
    .filter(el => vis(el) && canFocus(el)).slice(0, 8);
  const focus = focusables.map(el => { el.focus(); const cs = getComputedStyle(el);
    return { el: label(el), ow: px(cs.outlineWidth), ostyle: cs.outlineStyle,
             oa: norm(cs.outlineColor).a, shadow: cs.boxShadow !== 'none' }; });
  if (focusables.length) focusables[0].blur();

  /* 另外回報被排除的數量，避免「全部都被排除」看起來像全通過 */
  const skippedFocus = [...document.querySelectorAll('a[href], button, input, select, textarea, summary')]
    .filter(el => vis(el) && !canFocus(el)).length;

  /* 行內顏色：JS 設的顏色不會被 forced-colors 接管 */
  const COLOR_PROPS = ['color','background','backgroundColor','borderColor','outlineColor','boxShadow','fill','stroke'];
  const inline = [];
  for (const el of document.querySelectorAll('*')) {
    if (!el.style) continue;
    for (const p of COLOR_PROPS) if (el.style[p]) { inline.push(label(el) + ' → ' + p); break; }
  }

  return {
    forcedActive: matchMedia('(forced-colors: active)').matches,
    buttons: btns.map(el => ({ el: label(el), edge: hasEdge(el) })),
    cards:   cards.map(el => ({ el: label(el), edge: hasEdge(el) })),
    focus, skippedFocus, inline: inline.slice(0, 10), inlineTotal: inline.length,
    nAll: document.querySelectorAll('*').length
  };
})()`;

let failed = 0;
for (const name of names) {
  const dir = path.join(BUNDLES, name, 'examples');
  if (!existsSync(dir)) { console.log(`${C.b}【${name}】${C.x} ${C.r}✗ 沒有 examples/${C.x}`); failed++; continue; }
  const pages = (await readdir(dir)).filter(f => f.endsWith('.html')).sort();
  if (!pages.length) { console.log(`${C.b}【${name}】${C.x} ${C.r}✗ examples/ 沒有 .html${C.x}`); failed++; continue; }

  console.log(`\n${C.b}【${name}】${C.x} ${C.d}${pages.length} 頁${C.x}`);
  const issues = [];

  for (const page of pages) {
    const url = 'file://' + path.join(dir, page);
    await S('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }] });
    await S('Page.navigate', { url });
    await new Promise(r => setTimeout(r, 2500));
    const o = await evalJs(PROBE);

    if (!o) { issues.push(`${page}：取樣失敗`); continue; }
    /* 🔴 模擬沒生效時**不可**當成通過 —— 那是「什麼都沒驗」而不是「沒問題」。 */
    if (!o.forcedActive) { issues.push(`${page}：forced-colors 模擬沒生效，本頁未驗`); continue; }

    const btnNoEdge = o.buttons.filter(b => !b.edge);
    const cardNoEdge = o.cards.filter(c => !c.edge);
    const focusDead = o.focus.filter(f => !(f.ow > 0 && f.ostyle !== 'none' && f.oa > 0.1));

    if (o.buttons.length && btnNoEdge.length)
      issues.push(`${page}：${btnNoEdge.length}/${o.buttons.length} 顆按鈕在 forced-colors 下沒有可見邊界 —— ${btnNoEdge.slice(0,3).map(b=>b.el).join(', ')}`);
    if (o.cards.length && cardNoEdge.length)
      issues.push(`${page}：${cardNoEdge.length}/${o.cards.length} 個卡片／面板沒有可見邊界（背景落差在此模式下塌掉）—— ${cardNoEdge.slice(0,3).map(c=>c.el).join(', ')}`);
    if (o.focus.length && focusDead.length) {
      const viaShadow = focusDead.filter(f => f.shadow).length;
      issues.push(`${page}：${focusDead.length}/${o.focus.length} 個元素在 forced-colors 下沒有焦點環` +
        (viaShadow ? `（其中 ${viaShadow} 個只有 box-shadow —— 那在此模式下會被整個移除）` : '') +
        ` —— ${focusDead.slice(0,3).map(f=>f.el).join(', ')}`);
    }
    if (o.inlineTotal)
      issues.push(`${page}：${o.inlineTotal} 處行內顏色（JS 設的顏色不會被 forced-colors 接管）—— ${o.inline.slice(0,3).join(' | ')}`);

    console.log(`  ${C.d}${page}：按鈕 ${o.buttons.length - btnNoEdge.length}/${o.buttons.length} 有邊界、` +
      `卡片 ${o.cards.length - cardNoEdge.length}/${o.cards.length}、` +
      `焦點 ${o.focus.length - focusDead.length}/${o.focus.length}` +
      (o.skippedFocus ? `（另 ${o.skippedFocus} 個 disabled，規格上不能取得焦點，已排除）` : '') +
      `、行內色 ${o.inlineTotal}${C.x}`);
  }

  if (issues.length) { failed++; issues.forEach(i => console.log(`  ${C.r}✗${C.x} ${i}`)); }
  else console.log(`  ${C.g}✓ 高對比模式下所有元件都有非顏色的邊界與焦點環${C.x}`);
}

cleanup();
console.log(`\n${C.b}${names.length - failed}/${names.length}${C.x} 通過`);
process.exit(failed ? 1 : 0);
