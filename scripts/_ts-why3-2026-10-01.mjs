#!/usr/bin/env node
/**
 * _ts-why3-2026-10-01.mjs — claims 驗證三個紅燈，先看到現象（G-11）
 *
 *  紅燈 1（前置）：rules=20 / anchorRules=8，但 ①②⑤ 都過了 ⇒ CSS 明明載到了
 *                  ⇒ 疑似我的計數器穿不過 @import（CSSImportRule 沒有 .cssRules，
 *                     要走 .styleSheet.cssRules）
 *  紅燈 2（③）：縮窄到 400px 後浮層一個都沒換方案
 *  紅燈 3（⑥）：popover 的 computed position-area 是 `start span-end`，
 *                不是我寫的 `block-end span-inline-end`，且落在錨點上方 126px
 */
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PAGE = 'file://' + path.join(ROOT, 'bundles/tether-stack/examples/ui-kit.html');
const PORT = 9121 + Math.floor(Math.random() * 300);
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const profile = await mkdtemp(path.join(tmpdir(), 'ts-why3-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--headless=new', '--no-first-run', '--disable-gpu', '--hide-scrollbars',
  '--allow-file-access-from-files', '--window-size=1440,900'], { stdio: 'ignore' });
let cleaned = false;
const cleanup = () => { if (cleaned) return; cleaned = true;
  try { chrome.kill('SIGKILL'); } catch {} rm(profile, { recursive: true, force: true }).catch(() => {}); };
process.on('exit', cleanup);
for (const s of ['SIGINT','SIGTERM','SIGHUP','uncaughtException']) process.on(s, () => { cleanup(); process.exit(1); });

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
await S('Page.enable'); await S('Runtime.enable');
await S('Page.navigate', { url: PAGE });
await new Promise(r => setTimeout(r, 3500));
const ev = async (expr) => {
  const r = await S('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r?.result?.exceptionDetails) return { __error: r.result.exceptionDetails.exception?.description?.slice(0, 400) };
  return r?.result?.result?.value;
};

console.log('########## 紅燈 1：計數器穿不穿得過 @import');
console.log(JSON.stringify(await ev(String.raw`(() => {
  const naive = (() => { let n = 0; for (const sh of document.styleSheets) { let rs; try { rs = sh.cssRules; } catch { continue; }
    const w = l => { for (const r of l) { n++; if (r.cssRules) w(r.cssRules); } }; w(rs); } return n; })();
  const deep = (() => { let n = 0, imports = 0;
    const w = l => { for (const r of l) { n++;
      if (r.styleSheet) { imports++; try { w(r.styleSheet.cssRules); } catch {} }
      else if (r.cssRules) w(r.cssRules); } };
    for (const sh of document.styleSheets) { let rs; try { rs = sh.cssRules; } catch { continue; } w(rs); }
    return { n, imports }; })();
  return { naiveRules: naive, deep, sheets: document.styleSheets.length };
})()`), null, 2));

console.log('\n########## 紅燈 2：為什麼退路沒換 —— 量每個浮層的可用空間');
console.log(JSON.stringify(await ev(String.raw`(() => {
  const out = [];
  for (const [aid, oid] of [['kit-b','ov-b'], ['kit-c','ov-c'], ['kit-d','ov-d']]) {
    const a = document.getElementById(aid), o = document.getElementById(oid);
    const ar = a.getBoundingClientRect(), or_ = o.getBoundingClientRect();
    const cs = getComputedStyle(o);
    out.push({ oid,
      overlayW: +or_.width.toFixed(1), anchorW: +ar.width.toFixed(1),
      cssWidth: cs.width,
      /* 關鍵：浮層寬度是不是被 anchor-size 綁成跟錨點一樣？
         如果是，它**永遠不會在 inline 軸溢出** ⇒ flip-inline 永遠不觸發 */
      widthIsAnchorBound: Math.abs(or_.width - ar.width) < 1.5,
      spaceBelow: +(innerHeight - ar.bottom).toFixed(1),
      spaceAbove: +ar.top.toFixed(1),
      spaceRight: +(innerWidth - ar.left).toFixed(1),
      overlayH: +or_.height.toFixed(1),
      fallbacks: cs.getPropertyValue('position-try-fallbacks'),
      containingBlock: (() => { let n = o.parentElement;
        while (n && getComputedStyle(n).position === 'static') n = n.parentElement;
        if (!n) return 'initial(viewport)';
        const r = n.getBoundingClientRect();
        return n.tagName.toLowerCase() + '.' + (n.className||'').split(' ')[0] + ' ' + Math.round(r.width) + 'x' + Math.round(r.height); })(),
    });
  }
  return { innerWidth, innerHeight, out };
})()`), null, 2));

console.log('\n########## 紅燈 3：popover 的 position-area 到底是什麼');
console.log(JSON.stringify(await ev(String.raw`(async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const b = document.getElementById('pop-anchor'), p = document.getElementById('pop-menu');
  /* 開之前先看 CSS 規則裡寫的原文 */
  let ruleText = null;
  for (const sh of document.styleSheets) {
    const w = l => { for (const r of l) {
      if (r.selectorText && /\.ts-popover$/.test(r.selectorText)) ruleText = r.cssText.slice(0, 400);
      if (r.styleSheet) { try { w(r.styleSheet.cssRules); } catch {} } else if (r.cssRules) w(r.cssRules); } };
    let rs; try { rs = sh.cssRules; } catch { continue; } w(rs);
  }
  b.click(); await wait(700);
  const cs = getComputedStyle(p);
  const br = b.getBoundingClientRect(), pr = p.getBoundingClientRect();
  const res = {
    ruleTextForTsPopover: ruleText,
    computed: { positionArea: cs.getPropertyValue('position-area'),
                positionAnchor: cs.getPropertyValue('position-anchor'),
                positionTry: cs.getPropertyValue('position-try-fallbacks'),
                position: cs.position, inset: cs.inset, margin: cs.margin,
                top: cs.top, left: cs.left, bottom: cs.bottom, right: cs.right },
    anchorRect: { x: Math.round(br.x), y: Math.round(br.y), w: Math.round(br.width), h: Math.round(br.height) },
    popRect: { x: Math.round(pr.x), y: Math.round(pr.y), w: Math.round(pr.width), h: Math.round(pr.height) },
    dyFromAnchorBottom: +(pr.top - br.bottom).toFixed(1),
    dyFromAnchorTop: +(br.top - pr.bottom).toFixed(1),
    viewport: { w: innerWidth, h: innerHeight },
    /* 錨點在視窗裡的位置 —— 如果它在下半部，block-end 沒空間就會被翻上去 */
    anchorInViewportPct: Math.round(br.top / innerHeight * 100),
    /* 逐一試不同的 position-area 值，看哪些是合法的 */
    areaTests: (() => {
      const el = document.createElement('div'); const r = {};
      for (const v of ['block-end span-inline-end', 'block-end', 'bottom', 'bottom span-right',
                       'end', 'start span-end', 'block-start center', 'top center']) {
        el.style.positionArea = ''; el.style.positionArea = v;
        r[v] = el.style.positionArea || '(拒絕)';
      }
      return r;
    })(),
  };
  b.click(); await wait(250);
  return res;
})()`), null, 2));
cleanup();
