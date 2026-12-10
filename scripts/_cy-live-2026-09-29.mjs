#!/usr/bin/env node
/**
 * _cy-live-2026-09-29.mjs — contrast-yield 選站的「線上真的渲染」實測（G-27）
 *
 * 要回答三件事，每件都不靠「CSS 裡有沒有」：
 *   ① forced-colors: active 時，畫面上的顏色真的換成系統色嗎？
 *      （用 CDP Emulation.setEmulatedMedia forced-colors，比對 computed）
 *   ② 圖示在 forced-colors 下有沒有消失？（USWDS 用 mask + buttontext 保住它）
 *   ③ 這站是不是雙主題假陰性？（KNOWN-ISSUES 2026-09-25 chriscoyier 那條）
 *      → 強制 prefers-color-scheme 兩輪各渲染一次比對
 *
 * 🔴 顏色一律走 canvas 正規化，不用 regex（KNOWN-ISSUES 2026-09-25 第二條，
 *    computed 對 oklch()/color() 原樣回傳）。
 */
import { spawn } from 'node:child_process';
import { writeFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const URL_ = process.argv[2] || 'https://api.example.com/';
const PORT = 9333 + Math.floor(Math.random() * 300);
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const profile = await mkdtemp(path.join(tmpdir(), 'cy-live-'));
const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--headless=new', '--no-first-run', '--disable-gpu', '--hide-scrollbars',
  '--window-size=1440,900',
], { stdio: 'ignore' });

// 🔴 exit handler：不留永生瀏覽器（scripts/LESSONS.md §十三）
let cleaned = false;
const cleanup = () => {
  if (cleaned) return; cleaned = true;
  try { chrome.kill('SIGKILL'); } catch {}
  rm(profile, { recursive: true, force: true }).catch(() => {});
};
process.on('exit', cleanup);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP', 'uncaughtException']) process.on(s, () => { cleanup(); process.exit(1); });

async function wsUrl() {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      const j = await r.json();
      if (j.webSocketDebuggerUrl) return j.webSocketDebuggerUrl;
    } catch {}
    await new Promise(r => setTimeout(r, 300));
  }
  throw new Error('Chrome 沒起來');
}

const ws = new (await import('node:worker_threads'), globalThis.WebSocket)(await wsUrl());
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

let id = 0; const waiting = new Map();
ws.onmessage = e => {
  const m = JSON.parse(e.data);
  if (m.id && waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); }
};
function send(method, params = {}, sessionId) {
  const mid = ++id;
  return new Promise(res => { waiting.set(mid, res); ws.send(JSON.stringify({ id: mid, method, params, sessionId })); });
}

const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank' });
const { result: { sessionId } } = await send('Target.attachToTarget', { targetId, flatten: true });
const S = (m, p) => send(m, p, sessionId);

await S('Page.enable'); await S('Runtime.enable'); await S('Log.enable');   // 🔴 先開 log

async function evalJs(expr) {
  const r = await S('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails));
  return r.result?.result?.value;
}

async function goto(url) {
  await S('Page.navigate', { url });
  await new Promise(r => setTimeout(r, 6000));
}

/** 取樣函式：回傳一組 computed 值（顏色用 canvas 正規化） */
const SAMPLE = `(() => {
  const cx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const norm = s => {
    if (!s) return null;
    cx.fillStyle = '#000'; cx.fillStyle = s;
    cx.fillRect(0,0,1,1);
    const d = cx.getImageData(0,0,1,1).data;
    return 'rgb(' + d[0] + ',' + d[1] + ',' + d[2] + ') a=' + (d[3]/255).toFixed(2);
  };
  const pick = sel => { const el = document.querySelector(sel); if (!el) return null;
    const cs = getComputedStyle(el); const r = el.getBoundingClientRect();
    return { sel, bg: norm(cs.backgroundColor), color: norm(cs.color),
             border: norm(cs.borderTopColor), bw: cs.borderTopWidth,
             w: Math.round(r.width), h: Math.round(r.height),
             outline: norm(cs.outlineColor), ow: cs.outlineWidth }; };
  // 圖示是否還畫得出來（USWDS 在 forced-colors 用 mask + buttontext）
  const iconInfo = (() => {
    const el = document.querySelector('.usa-banner__header-action, .usa-accordion__button, .usa-banner__button');
    if (!el) return null;
    const before = getComputedStyle(el, '::before');
    return { sel: el.className, maskImage: (before.maskImage || before.webkitMaskImage || 'none').slice(0, 60),
             bg: norm(before.backgroundColor), content: before.content,
             bgImage: (before.backgroundImage || 'none').slice(0, 60) };
  })();
  return {
    title: document.title,
    forcedColors: matchMedia('(forced-colors: active)').matches,
    prefersDark: matchMedia('(prefers-color-scheme: dark)').matches,
    prefersMore: matchMedia('(prefers-contrast: more)').matches,
    root: pick('html'), body: pick('body'),
    samples: ['.usa-button', '.usa-button--outline', '.usa-banner', '.usa-banner__header-action',
              '.usa-nav__primary a', '.usa-card__container', '.usa-alert', 'a[href]']
             .map(pick).filter(Boolean),
    icon: iconInfo,
    forcedColorAdjustCount: [...document.querySelectorAll('*')]
      .filter(e => getComputedStyle(e).forcedColorAdjust === 'none').length,
  };
})()`;

const out = {};
console.log('URL:', URL_);

// ── 輪 1：一般（無模擬）
await S('Emulation.setEmulatedMedia', { features: [] });
await goto(URL_);
out.normal = await evalJs(SAMPLE);

// ── 輪 2：forced-colors: active
await S('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }] });
await goto(URL_);
out.forced = await evalJs(SAMPLE);

// ── 輪 3/4：prefers-color-scheme light / dark（驗雙主題假陰性）
await S('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
await goto(URL_);
out.light = await evalJs(SAMPLE);
await S('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] });
await goto(URL_);
out.dark = await evalJs(SAMPLE);

// ── 輪 5：prefers-contrast: more
await S('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-contrast', value: 'more' }] });
await goto(URL_);
out.contrastMore = await evalJs(SAMPLE);

cleanup();

/* ---------- 報表 ---------- */
const flat = o => {
  const r = {};
  if (!o) return r;
  r['html.bg'] = o.root?.bg; r['html.color'] = o.root?.color;
  r['body.bg'] = o.body?.bg; r['body.color'] = o.body?.color;
  for (const s of o.samples || []) {
    r[`${s.sel}.bg`] = s.bg; r[`${s.sel}.color`] = s.color;
    r[`${s.sel}.border`] = s.border;
  }
  return r;
};
function diff(a, b, la, lb) {
  const A = flat(a), B = flat(b);
  const keys = [...new Set([...Object.keys(A), ...Object.keys(B)])];
  let n = 0;
  const rows = [];
  for (const k of keys) {
    if (A[k] !== B[k]) { n++; rows.push([k, A[k], B[k]]); }
  }
  console.log(`\n── ${la} vs ${lb}：${n}/${keys.length} 個欄位不同`);
  for (const [k, x, y] of rows.slice(0, 14)) console.log(`   ${k.padEnd(34)} ${String(x).padEnd(24)} → ${y}`);
  return { changed: n, total: keys.length, rows };
}

console.log(`\nmediaQuery 狀態檢查（模擬有沒有生效）：`);
console.log(`  normal.forcedColors = ${out.normal.forcedColors}   forced.forcedColors = ${out.forced.forcedColors}`);
console.log(`  light.prefersDark   = ${out.light.prefersDark}   dark.prefersDark    = ${out.dark.prefersDark}`);
console.log(`  contrastMore.prefersMore = ${out.contrastMore.prefersMore}`);

const dForced = diff(out.normal, out.forced, 'normal', 'forced-colors:active');
const dTheme = diff(out.light, out.dark, 'prefers light', 'prefers dark');
const dContrast = diff(out.normal, out.contrastMore, 'normal', 'prefers-contrast:more');

console.log(`\n圖示（forced-colors 下是否保住）：`);
console.log('  normal :', JSON.stringify(out.normal.icon));
console.log('  forced :', JSON.stringify(out.forced.icon));
console.log(`\nforced-color-adjust:none 的元素數  normal=${out.normal.forcedColorAdjustCount} forced=${out.forced.forcedColorAdjustCount}`);

console.log(`\n結論：`);
console.log(`  ① forced-colors 真的改變渲染：${dForced.changed > 0 ? '✅ 是' : '🔴 否'}（${dForced.changed} 個欄位）`);
console.log(`  ② 雙主題：${dTheme.changed > 0 ? '✅ 是（探針假陰性）' : '❌ 否 — 單一主題，探針 false 正確'}（${dTheme.changed} 個欄位）`);
console.log(`  ③ prefers-contrast:more 有專屬樣式：${dContrast.changed > 0 ? '✅ 是' : '❌ 否（CSS 掃描也是 0，一致）'}`);

await writeFile(new URL('./_cy-live-2026-09-29.json', import.meta.url),
  JSON.stringify({ url: URL_, at: new Date().toISOString(), out, dForced, dTheme, dContrast }, null, 2));
console.log('\n→ scripts/_cy-live-2026-09-29.json');
