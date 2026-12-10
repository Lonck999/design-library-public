#!/usr/bin/env node
/**
 * _cand-pref2-2026-09-30.mjs — preference-adaptive 第 2 份的選站實測（G-14 + G-27）
 *
 * 昨晚（09-29）的 30 站 CSS 掃描只取了第 1 名（USWDS）。
 * 第 2 名 carbondesignsystem 因為「就是已收錄的 ibm」被排除。
 * 本支對「還沒被檢查過的 3~6 名」開真瀏覽器量 computed，回答四件事：
 *
 *   ① forced-colors: active 時渲染真的變了嗎？（不是「CSS 裡有沒有」）
 *   ② prefers-contrast: more 有沒有專屬樣式？（昨晚全庫 0 份，這是本類的核心缺口）
 *   ③ 這站是不是 Web Components（shadow DOM）？→ G-7 來源污染的結構性風險
 *   ④ 一般擷取器抓不抓得到樣本？（按鈕／卡片數，G-7 的 sampleHealth 前置）
 *
 * 🔴 顏色一律走 canvas 正規化（KNOWN-ISSUES 2026-09-25：computed 對 oklch() 原樣回傳）。
 * 🔴 exit handler 必備（scripts/LESSONS.md §十三：永生瀏覽器）。
 */
import { spawn } from 'node:child_process';
import { writeFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const SITES = process.argv.slice(2).length ? process.argv.slice(2) : [
  'https://spectrum.adobe.com/',
  'https://api.example.com/',
  'https://api.example.com/',
  'https://www.w3.org/WAI/',
];

const PORT = 9333 + Math.floor(Math.random() * 300);
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const profile = await mkdtemp(path.join(tmpdir(), 'pref2-'));
const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--headless=new', '--no-first-run', '--disable-gpu', '--hide-scrollbars',
  '--window-size=1440,900',
], { stdio: 'ignore' });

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

const ws = new globalThis.WebSocket(await wsUrl());
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0; const waiting = new Map();
ws.onmessage = e => {
  const m = JSON.parse(e.data);
  if (m.id && waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); }
};
const send = (method, params = {}, sessionId) => new Promise(res => {
  const mid = ++id; waiting.set(mid, res);
  ws.send(JSON.stringify({ id: mid, method, params, sessionId }));
});

const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank' });
const { result: { sessionId } } = await send('Target.attachToTarget', { targetId, flatten: true });
const S = (m, p) => send(m, p, sessionId);
await S('Page.enable'); await S('Runtime.enable'); await S('Log.enable');

const evalJs = async expr => {
  const r = await S('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  return r.result?.result?.value;
};
const goto = async url => { await S('Page.navigate', { url }); await new Promise(r => setTimeout(r, 6500)); };

/* 取樣：不綁特定站的 class，用通用選擇器＋自動挑最常見的按鈕 */
const SAMPLE = `(() => {
  const cx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const norm = s => { if (!s) return null; cx.fillStyle='#000'; cx.fillStyle=s; cx.fillRect(0,0,1,1);
    const d = cx.getImageData(0,0,1,1).data;
    return 'rgb('+d[0]+','+d[1]+','+d[2]+') a='+(d[3]/255).toFixed(2); };
  const vis = el => { const r = el.getBoundingClientRect();
    return r.width > 2 && r.height > 2 && getComputedStyle(el).visibility !== 'hidden'; };
  const take = (sel, n) => [...document.querySelectorAll(sel)].filter(vis).slice(0, n);
  const desc = el => { const cs = getComputedStyle(el);
    return { tag: el.tagName.toLowerCase(), cls: (el.className && el.className.baseVal !== undefined ? el.className.baseVal : String(el.className||'')).slice(0,40),
      bg: norm(cs.backgroundColor), color: norm(cs.color), border: norm(cs.borderTopColor),
      bw: cs.borderTopWidth, outline: norm(cs.outlineColor), ow: cs.outlineWidth,
      fca: cs.forcedColorAdjust }; };
  const btns = take('button, a[class*=button], a[class*=btn], [role=button], .usa-button, [class*=Button]', 6);
  return {
    title: document.title, href: location.href,
    forcedColors: matchMedia('(forced-colors: active)').matches,
    prefersMore: matchMedia('(prefers-contrast: more)').matches,
    prefersDark: matchMedia('(prefers-color-scheme: dark)').matches,
    html: desc(document.documentElement), body: desc(document.body),
    buttons: btns.map(desc),
    links: take('main a[href], article a[href], a[href]', 3).map(desc),
    /* 結構性風險：自訂元素／shadow root 數（G-7 ibm 事故） */
    customElements: [...new Set([...document.querySelectorAll('*')]
      .map(e => e.tagName.toLowerCase()).filter(t => t.includes('-')))].slice(0, 12),
    shadowRoots: [...document.querySelectorAll('*')].filter(e => e.shadowRoot).length,
    /* 擷取樣本健康度（G-7 前置） */
    nButtons: btns.length,
    nCards: take('[class*=card], [class*=Card], article, li[class]', 40).length,
    nElements: document.querySelectorAll('*').length,
    fcaNone: [...document.querySelectorAll('*')].filter(e => getComputedStyle(e).forcedColorAdjust === 'none').length,
  };
})()`;

const flat = o => {
  const r = {};
  if (!o) return r;
  r['html.bg'] = o.html?.bg; r['html.color'] = o.html?.color;
  r['body.bg'] = o.body?.bg; r['body.color'] = o.body?.color;
  (o.buttons || []).forEach((b, i) => {
    r[`btn${i}.bg`] = b.bg; r[`btn${i}.color`] = b.color; r[`btn${i}.border`] = b.border;
  });
  (o.links || []).forEach((l, i) => { r[`link${i}.color`] = l.color; });
  return r;
};
const diff = (a, b) => {
  const A = flat(a), B = flat(b);
  const keys = [...new Set([...Object.keys(A), ...Object.keys(B)])];
  const rows = keys.filter(k => A[k] !== B[k]).map(k => [k, A[k], B[k]]);
  return { changed: rows.length, total: keys.length, rows };
};

const results = [];
for (const url of SITES) {
  console.log(`\n${'='.repeat(64)}\n${url}`);
  const o = {};
  await S('Emulation.setEmulatedMedia', { features: [] });
  await goto(url); o.normal = await evalJs(SAMPLE);
  if (!o.normal) { console.log('  🔴 取樣失敗'); results.push({ url, error: 'sample failed' }); continue; }

  await S('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }] });
  await goto(url); o.forced = await evalJs(SAMPLE);

  await S('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-contrast', value: 'more' }] });
  await goto(url); o.contrast = await evalJs(SAMPLE);

  await S('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] });
  await goto(url); o.dark = await evalJs(SAMPLE);

  const dF = diff(o.normal, o.forced);
  const dC = diff(o.normal, o.contrast);
  const dD = diff(o.normal, o.dark);

  console.log(`  title            : ${o.normal.title?.slice(0, 60)}`);
  console.log(`  模擬生效          : forced=${o.forced?.forcedColors} contrast=${o.contrast?.prefersMore} dark=${o.dark?.prefersDark}`);
  console.log(`  ① forced-colors  : ${dF.changed}/${dF.total} 欄位改變  ${dF.changed > 0 ? '✅' : '🔴'}`);
  console.log(`  ② prefers-contrast:more : ${dC.changed}/${dC.total} ${dC.changed > 0 ? '✅ 有專屬樣式' : '❌ 無'}`);
  console.log(`  ③ 雙主題(dark)    : ${dD.changed}/${dD.total}`);
  console.log(`  ④ 樣本健康        : 按鈕 ${o.normal.nButtons} / 卡片 ${o.normal.nCards} / 元素 ${o.normal.nElements}`);
  console.log(`  ⑤ 自訂元素        : ${o.normal.customElements.join(', ') || '(無)'}  shadowRoot=${o.normal.shadowRoots}`);
  console.log(`  ⑥ forced-color-adjust:none 元素數 : normal=${o.normal.fcaNone} forced=${o.forced?.fcaNone}`);
  for (const [k, x, y] of dF.rows.slice(0, 6)) console.log(`      ${k.padEnd(14)} ${String(x).padEnd(22)} → ${y}`);

  results.push({ url, title: o.normal.title, dForced: dF, dContrast: dC, dDark: dD,
    nButtons: o.normal.nButtons, nCards: o.normal.nCards, nElements: o.normal.nElements,
    customElements: o.normal.customElements, shadowRoots: o.normal.shadowRoots,
    fcaNone: { normal: o.normal.fcaNone, forced: o.forced?.fcaNone }, out: o });
}

cleanup();
await writeFile(new URL('./_cand-pref2-2026-09-30.json', import.meta.url),
  JSON.stringify({ at: new Date().toISOString(), results }, null, 2));
console.log('\n→ scripts/_cand-pref2-2026-09-30.json');
