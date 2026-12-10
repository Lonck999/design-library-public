#!/usr/bin/env node
/**
 * _ts-anchor-live-2026-10-01.mjs — 錨定定位的「真的在跑嗎」實測
 *
 * anchored-overlay 的既有 1/2（primer）拆完發現線上根本不跑錨定
 * （producers=0 / consumers=0，走 JS 算座標）。這份要證明本站相反。
 *
 * 量四件事，全部取 computed value，不讀原始碼：
 *   ① anchor-name producers / position-anchor consumers 各幾個
 *   ② popover 打開後，浮層的實際座標是否貼著 anchor（而非 left/top 硬寫）
 *   ③ @position-try 的退路：把 anchor 推到視窗邊緣，浮層會不會翻面
 *   ④ anchor-size()：切換 anchor 寬度，浮層寬度會不會跟著變
 */
import { spawn } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const URL_ = process.argv[2] || 'https://api.example.com/';
const OUT = process.argv[3] || null;
const PORT = 9711 + Math.floor(Math.random() * 300);
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const profile = await mkdtemp(path.join(tmpdir(), 'ts-anchor-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--headless=new', '--no-first-run', '--disable-gpu', '--hide-scrollbars',
  '--window-size=1440,900'], { stdio: 'ignore' });
let cleaned = false;
const cleanup = () => { if (cleaned) return; cleaned = true;
  try { chrome.kill('SIGKILL'); } catch {} rm(profile, { recursive: true, force: true }).catch(() => {}); };
process.on('exit', cleanup);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP', 'uncaughtException']) process.on(s, () => { cleanup(); process.exit(1); });

async function wsUrl() {
  for (let i = 0; i < 60; i++) {
    try {
      const j = await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json();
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
const send = (method, params = {}, sid) => new Promise(res => {
  const mid = ++id; waiting.set(mid, res);
  ws.send(JSON.stringify({ id: mid, method, params, sessionId: sid }));
});
const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank' });
const { result: { sessionId } } = await send('Target.attachToTarget', { targetId, flatten: true });
const S = (m, p) => send(m, p, sessionId);
await S('Page.enable'); await S('Runtime.enable'); await S('Log.enable');
const consoleErrs = [];
ws.addEventListener('message', e => {
  const m = JSON.parse(e.data);
  if (m.method === 'Log.entryAdded' && m.params?.entry?.level === 'error') {
    consoleErrs.push(m.params.entry.text?.slice(0, 160));
  }
});
await S('Page.navigate', { url: URL_ });
await new Promise(r => setTimeout(r, 7000));

const ev = async (expr) => {
  const r = await S('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r?.result?.exceptionDetails) {
    return { __error: r.result.exceptionDetails.exception?.description?.slice(0, 300) };
  }
  return r?.result?.result?.value;
};

/* ---- ① 掃全樹的 producers / consumers ---- */
const census = await ev(String.raw`(() => {
  const prod = [], cons = [], tries = [], sizes = [];
  for (const el of document.querySelectorAll('*')) {
    const s = getComputedStyle(el);
    const an = s.getPropertyValue('anchor-name');
    const pa = s.getPropertyValue('position-anchor');
    const pt = s.getPropertyValue('position-try-fallbacks') || s.getPropertyValue('position-try');
    const parea = s.getPropertyValue('position-area');
    const sel = el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') +
                (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).join('.') : '');
    if (an && an !== 'none') prod.push({ sel: sel.slice(0, 60), anchorName: an });
    if (pa && pa !== 'none' && pa !== '') cons.push({ sel: sel.slice(0, 60), positionAnchor: pa, positionArea: parea || null, position: s.position });
    if (pt && pt !== 'none' && pt !== '') tries.push({ sel: sel.slice(0, 60), fallbacks: pt });
    for (const p of ['width','height','min-width','inset-inline-start','left','top','inset-block-start']) {
      const v = el.style.getPropertyValue(p);
      if (v && v.includes('anchor-size')) sizes.push({ sel: sel.slice(0,60), prop: p, value: v });
    }
  }
  return {
    supports: {
      anchorName: CSS.supports('anchor-name', '--a'),
      positionAnchor: CSS.supports('position-anchor', '--a'),
      positionArea: CSS.supports('position-area', 'top'),
      positionTry: CSS.supports('position-try-fallbacks', 'flip-block'),
      anchorFn: CSS.supports('top', 'anchor(--a bottom)'),
      anchorSizeFn: CSS.supports('width', 'anchor-size(--a width)'),
      popover: HTMLElement.prototype.hasOwnProperty('popover'),
    },
    producers: prod, consumers: cons, positionTry: tries, anchorSizeInline: sizes,
    atRules: (() => {
      let n = 0, names = [];
      for (const sh of document.styleSheets) {
        let rules; try { rules = sh.cssRules; } catch { continue; }
        for (const r of rules) {
          if (r.constructor.name === 'CSSPositionTryRule' || /position-try/i.test(r.cssText || '')) {
            n++; names.push((r.cssText || '').slice(0, 90));
          }
        }
      }
      return { count: n, sample: names.slice(0, 8) };
    })(),
  };
})()`);

/* ---- ② popover 打開 → 量浮層 vs anchor 的實際幾何 ---- */
const geom = await ev(String.raw`(async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const out = [];
  const btns = [...document.querySelectorAll('[popovertarget]')];
  for (const b of btns) {
    const targetId = b.getAttribute('popovertarget');
    const t = document.getElementById(targetId);
    if (!t) { out.push({ btn: b.id, error: 'target 不存在' }); continue; }
    b.click();
    await wait(600);
    const br = b.getBoundingClientRect(), tr = t.getBoundingClientRect();
    const ts = getComputedStyle(t);
    out.push({
      btn: b.id, target: targetId,
      open: t.matches(':popover-open'),
      anchorRect: { x: Math.round(br.x), y: Math.round(br.y), w: Math.round(br.width), h: Math.round(br.height) },
      popRect:    { x: Math.round(tr.x), y: Math.round(tr.y), w: Math.round(tr.width), h: Math.round(tr.height) },
      /* 關鍵：浮層上緣 - anchor 下緣。貼著就接近 0 */
      gapBelow: Math.round(tr.top - br.bottom),
      gapAbove: Math.round(br.top - tr.bottom),
      alignLeft: Math.round(tr.left - br.left),
      computed: {
        position: ts.position, top: ts.top, left: ts.left, insetBlockStart: ts.insetBlockStart,
        positionAnchor: ts.getPropertyValue('position-anchor'),
        positionArea: ts.getPropertyValue('position-area'),
        positionTry: ts.getPropertyValue('position-try-fallbacks') || ts.getPropertyValue('position-try'),
        width: ts.width,
      },
    });
    b.click(); await wait(250);
  }
  return out;
})()`);

/* ---- ③ 退路：把 anchor 擠到視窗最右／最下，看浮層有沒有翻面 ---- */
const fallback = await ev(String.raw`(async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const b = document.getElementById('my-anchor-popover');
  const t = document.getElementById('my-target-popover');
  if (!b || !t) return { error: 'anchor/target 找不到' };
  const holder = b.parentElement;
  const saved = holder.getAttribute('style') || '';
  const read = () => {
    const br = b.getBoundingClientRect(), tr = t.getBoundingClientRect();
    return { side: tr.top >= br.bottom - 2 ? 'below' : (tr.bottom <= br.top + 2 ? 'above' : 'overlap'),
             gapBelow: Math.round(tr.top - br.bottom), gapAbove: Math.round(br.top - tr.bottom),
             popY: Math.round(tr.y), anchorY: Math.round(br.y),
             tryUsed: getComputedStyle(t).getPropertyValue('position-try-fallbacks') || null };
  };
  b.click(); await wait(500);
  const normal = read();
  /* 把 anchor 推到視窗底部：下方空間不足，退路應該讓它翻到上面 */
  holder.setAttribute('style', saved + ';position:fixed;bottom:2px;left:40px;z-index:5;');
  await wait(700);
  const pinnedBottom = read();
  /* 推到最右：應該往左退 */
  holder.setAttribute('style', saved + ';position:fixed;top:300px;right:2px;left:auto;z-index:5;');
  await wait(700);
  const rBr = b.getBoundingClientRect(), rTr = t.getBoundingClientRect();
  const pinnedRight = { overflowRight: Math.round(rTr.right - innerWidth),
                        popLeft: Math.round(rTr.left), anchorLeft: Math.round(rBr.left) };
  holder.setAttribute('style', saved);
  await wait(300);
  b.click();
  return { normal, pinnedBottom, pinnedRight, flipped: normal.side !== pinnedBottom.side };
})()`);

/* ---- ④ anchor-size()：切換 anchor 寬度，浮層寬度跟不跟 ---- */
const sizing = await ev(String.raw`(async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const toggle = document.getElementById('toggle-anchor-width');
  if (!toggle) return { error: 'toggle-anchor-width 找不到' };
  const snap = () => [...document.querySelectorAll('*')].filter(el => {
    const v = getComputedStyle(el).width;
    return el.id && /target|tooltip|size/i.test(el.id) && v !== 'auto';
  }).map(el => ({ id: el.id, w: Math.round(el.getBoundingClientRect().width),
                  h: Math.round(el.getBoundingClientRect().height) }));
  const before = snap();
  toggle.click(); await wait(800);
  const after = snap();
  const changed = after.filter(a => { const b = before.find(x => x.id === a.id); return b && b.w !== a.w; });
  toggle.click(); await wait(300);
  return { before, after, changed };
})()`);

cleanup();
const report = { url: URL_, at: new Date().toISOString(), census, geom, fallback, sizing, consoleErrors: consoleErrs.slice(0, 6) };
if (OUT) await writeFile(OUT, JSON.stringify(report, null, 2));

/* ---------- 人讀摘要 ---------- */
const c = census || {};
console.log(`\n=== ${URL_}`);
console.log('瀏覽器支援:', JSON.stringify(c.supports));
console.log(`producers(anchor-name) = ${c.producers?.length ?? '?'}`);
for (const p of (c.producers || []).slice(0, 10)) console.log('   ', p.anchorName, '←', p.sel);
console.log(`consumers(position-anchor) = ${c.consumers?.length ?? '?'}`);
for (const p of (c.consumers || []).slice(0, 10)) console.log('   ', p.sel, '→', p.positionAnchor, 'area=', p.positionArea, 'pos=', p.position);
console.log(`position-try 使用者 = ${c.positionTry?.length ?? '?'}`);
for (const p of (c.positionTry || []).slice(0, 8)) console.log('   ', p.sel, '=', p.fallbacks);
console.log(`@position-try at-rules = ${c.atRules?.count}`);
for (const s of (c.atRules?.sample || [])) console.log('   ', s);

console.log('\n--- ② popover 幾何');
for (const g of (geom || [])) {
  if (g.error) { console.log('  ', g.btn, 'ERR', g.error); continue; }
  console.log(`  #${g.btn} → #${g.target} open=${g.open}`);
  console.log(`     anchor ${JSON.stringify(g.anchorRect)}  pop ${JSON.stringify(g.popRect)}`);
  console.log(`     gapBelow=${g.gapBelow} alignLeft=${g.alignLeft}`);
  console.log(`     computed`, JSON.stringify(g.computed));
}
console.log('\n--- ③ 退路'); console.log(JSON.stringify(fallback, null, 2));
console.log('\n--- ④ anchor-size'); console.log(JSON.stringify(sizing, null, 2));
if (consoleErrs.length) console.log('\nconsole errors:', consoleErrs.slice(0, 6));
