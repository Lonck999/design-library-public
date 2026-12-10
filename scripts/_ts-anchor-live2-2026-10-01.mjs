#!/usr/bin/env node
/**
 * _ts-anchor-live2-2026-10-01.mjs — 修掉 v1 的兩個量測 bug 後重量
 *
 * v1 的錯（G-11：先看到現象）：
 *   ① consumers 報 1964 —— 因為 `position-anchor` 的 computed **初始值是 `normal`**，
 *      我只排除了 'none'/''，於是整個 DOM 都算進來。正確判準是 `!== 'normal'`。
 *   ② 翻面測試用 #my-target-popover，但它的 position-try 是 `none` ⇒ 本來就不會翻。
 *      真正掛退路的是 #my-target-try-tactics（flip-block/flip-inline/flip-start）
 *      與 #my-target-fallback（具名 --bottom-left 等）。改成量那些，
 *      且改用「縮視窗」而不是搬 anchor —— 搬 anchor 會改變 containing block。
 */
import { spawn } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const URL_ = process.argv[2] || 'https://api.example.com/';
const OUT = process.argv[3] || null;
const PORT = 9811 + Math.floor(Math.random() * 300);
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const profile = await mkdtemp(path.join(tmpdir(), 'ts-anchor2-'));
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
await S('Page.enable'); await S('Runtime.enable');
await S('Page.navigate', { url: URL_ });
await new Promise(r => setTimeout(r, 7000));

const ev = async (expr) => {
  const r = await S('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r?.result?.exceptionDetails) return { __error: r.result.exceptionDetails.exception?.description?.slice(0, 300) };
  return r?.result?.result?.value;
};

/* ---- ① 正確的 producers / consumers 普查 ---- */
const census = await ev(String.raw`(() => {
  const prod = [], cons = [], tries = [];
  const anchorFnProps = ['top','right','bottom','left','inset-block-start','inset-inline-start','width','height','min-width'];
  const usesAnchorFn = [];
  for (const el of document.querySelectorAll('*')) {
    const s = getComputedStyle(el);
    const sel = el.tagName.toLowerCase() + (el.id ? '#' + el.id : '');
    const an = s.getPropertyValue('anchor-name');
    const pa = s.getPropertyValue('position-anchor');
    const pt = s.getPropertyValue('position-try-fallbacks');
    const parea = s.getPropertyValue('position-area');
    if (an && an !== 'none') prod.push({ sel: sel.slice(0,60), anchorName: an });
    /* 🔴 初始值是 normal，不是 none */
    if (pa && pa !== 'normal') cons.push({ sel: sel.slice(0,60), positionAnchor: pa,
      positionArea: parea !== 'none' ? parea : null, position: s.position,
      top: s.top, left: s.left, bottom: s.bottom, right: s.right, width: s.width });
    if (pt && pt !== 'none') tries.push({ sel: sel.slice(0,60), fallbacks: pt });
  }
  /* anchor() / anchor-size() 在 computed 已被解析成 px，要回到 CSSOM 規則裡數 */
  let anchorFnRules = 0, anchorSizeRules = 0, posTryAt = 0, sample = [];
  for (const sh of document.styleSheets) {
    let rules; try { rules = sh.cssRules; } catch { continue; }
    const walk = rs => { for (const r of rs) {
      const t = r.cssText || '';
      if (/\banchor\(/.test(t)) anchorFnRules++;
      if (/anchor-size\(/.test(t)) anchorSizeRules++;
      if (r.constructor.name === 'CSSPositionTryRule') { posTryAt++; sample.push(t.slice(0,110)); }
      if (r.cssRules) walk(r.cssRules);
    } };
    walk(rules);
  }
  return { producers: prod, consumers: cons, positionTry: tries,
           ruleCounts: { anchorFnRules, anchorSizeRules, posTryAt }, posTrySample: sample.slice(0,8),
           areaValues: [...new Set(cons.map(c => c.positionArea).filter(Boolean))] };
})()`);

/* ---- ② 退路實測：量真正掛 position-try 的元素，靠縮視窗逼它換方案 ---- */
async function measureTargets(label) {
  return { label, data: await ev(String.raw`(() => {
    const ids = ['my-target-try-tactics','my-target-try-tactics-2','my-target-fallback',
                 'my-target-fallback-2','my-target-try-tactics-combined'];
    const out = [];
    for (const id of ids) {
      const t = document.getElementById(id);
      if (!t) { out.push({ id, missing: true }); continue; }
      const anchorName = getComputedStyle(t).getPropertyValue('position-anchor');
      /* 找對應的 anchor 元素（同名 anchor-name） */
      let a = null;
      for (const el of document.querySelectorAll('.anchor')) {
        if (getComputedStyle(el).getPropertyValue('anchor-name') === anchorName) { a = el; break; }
      }
      const tr = t.getBoundingClientRect();
      const ar = a ? a.getBoundingClientRect() : null;
      out.push({ id, anchorName,
        pop: { x: Math.round(tr.x), y: Math.round(tr.y), w: Math.round(tr.width), h: Math.round(tr.height) },
        anchor: ar ? { x: Math.round(ar.x), y: Math.round(ar.y), w: Math.round(ar.width), h: Math.round(ar.height) } : null,
        /* 相對關係：哪一側、對齊哪一邊 */
        side: ar ? (tr.bottom <= ar.top + 2 ? 'above' : tr.top >= ar.bottom - 2 ? 'below' : 'overlap') : null,
        xSide: ar ? (tr.right <= ar.left + 2 ? 'left-of' : tr.left >= ar.right - 2 ? 'right-of'
                     : Math.abs(tr.left - ar.left) < 3 ? 'align-left'
                     : Math.abs(tr.right - ar.right) < 3 ? 'align-right' : 'other') : null,
        cs: (() => { const s = getComputedStyle(t);
          return { top: s.top, left: s.left, bottom: s.bottom, right: s.right, width: s.width, height: s.height }; })(),
      });
    }
    return out;
  })()`) };
}

await S('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await new Promise(r => setTimeout(r, 900));
const wide = await measureTargets('1440x900');
await S('Emulation.setDeviceMetricsOverride', { width: 420, height: 900, deviceScaleFactor: 1, mobile: false });
await new Promise(r => setTimeout(r, 1200));
const narrow = await measureTargets('420x900');
await S('Emulation.clearDeviceMetricsOverride');

cleanup();
const report = { url: URL_, at: new Date().toISOString(), census, wide, narrow };
if (OUT) await writeFile(OUT, JSON.stringify(report, null, 2));

const c = census || {};
console.log(`\n=== ${URL_}`);
console.log(`producers(anchor-name)      = ${c.producers?.length}`);
console.log(`consumers(position-anchor)  = ${c.consumers?.length}   ← v1 誤報 1964，初始值是 normal`);
console.log(`position-try 使用者         = ${c.positionTry?.length}`);
console.log(`規則層: anchor() ${c.ruleCounts?.anchorFnRules} 條 / anchor-size() ${c.ruleCounts?.anchorSizeRules} 條 / @position-try ${c.ruleCounts?.posTryAt} 個`);
console.log(`position-area 用到的值:`, c.areaValues);
console.log('\nconsumers 明細:');
for (const x of (c.consumers || [])) {
  console.log(`   ${x.sel.padEnd(42)} → ${x.positionAnchor}  area=${x.positionArea || '-'} pos=${x.position} top=${x.top} left=${x.left} w=${x.width}`);
}
console.log('\n--- ② 退路：寬 → 窄 的方案切換');
for (const w of wide.data) {
  const n = narrow.data.find(x => x.id === w.id);
  if (w.missing) { console.log(`   ${w.id} 不存在`); continue; }
  const moved = n && (w.side !== n.side || w.xSide !== n.xSide);
  console.log(`   ${w.id}`);
  console.log(`      1440: side=${w.side} xSide=${w.xSide} pop=${JSON.stringify(w.pop)} cs=${JSON.stringify(w.cs)}`);
  console.log(`       420: side=${n?.side} xSide=${n?.xSide} pop=${JSON.stringify(n?.pop)} cs=${JSON.stringify(n?.cs)}`);
  console.log(`      ${moved ? '✅ 換了方案（退路生效）' : '—  同一方案'}`);
}
