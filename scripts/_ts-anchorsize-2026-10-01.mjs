#!/usr/bin/env node
/**
 * _ts-anchorsize-2026-10-01.mjs — anchor-size() 是全庫 0 的能力，必須實測它真的在跑。
 *
 * 量三件事：
 *   ① CSS 規則裡真的寫了 anchor-size() 的選擇器與命中數
 *   ② #toggle-anchor-width 切換 anchor 寬度 → 用 anchor-size() 的元素跟不跟
 *   ③ 原生支援 vs polyfill 兩條路
 */
import { spawn } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const URL_ = 'https://api.example.com/';
const PORT = 9401 + Math.floor(Math.random() * 300);
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const profile = await mkdtemp(path.join(tmpdir(), 'ts-as-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--headless=new', '--no-first-run', '--disable-gpu', '--hide-scrollbars', '--window-size=1440,900'], { stdio: 'ignore' });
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
await S('Page.navigate', { url: URL_ });
await new Promise(r => setTimeout(r, 7000));

const ev = async (expr) => {
  const r = await S('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r?.result?.exceptionDetails) return { __error: r.result.exceptionDetails.exception?.description?.slice(0, 400) };
  return r?.result?.result?.value;
};

const rules = await ev(String.raw`(() => {
  const found = [];
  for (const sh of document.styleSheets) {
    let rs; try { rs = sh.cssRules; } catch { continue; }
    const walk = list => { for (const r of list) {
      const t = r.cssText || '';
      if (/anchor-size\(/.test(t) && r.style) {
        const props = [];
        for (const p of r.style) if (/anchor-size\(/.test(r.style.getPropertyValue(p))) {
          props.push({ prop: p, value: r.style.getPropertyValue(p) });
        }
        if (props.length) found.push({ selector: r.selectorText || '(at-rule)', props,
          matches: r.selectorText ? document.querySelectorAll(r.selectorText).length : 0 });
      }
      if (r.cssRules) walk(r.cssRules);
    } };
    walk(rs);
  }
  return found;
})()`);

const toggle = await ev(String.raw`(async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const btn = document.getElementById('toggle-anchor-width');
  if (!btn) return { error: 'toggle 找不到' };
  const snapAnchors = () => [...document.querySelectorAll('.anchor')].map(a => ({
    id: a.id || null, w: +a.getBoundingClientRect().width.toFixed(1) }));
  const snap = () => [...document.querySelectorAll('.target, [class*=target]')].map(t => ({
    id: t.id || null, w: +t.getBoundingClientRect().width.toFixed(1),
    h: +t.getBoundingClientRect().height.toFixed(1),
    csw: getComputedStyle(t).width, csmargin: getComputedStyle(t).margin,
    csright: getComputedStyle(t).right }));
  const aBefore = snapAnchors(), before = snap();
  btn.click(); await wait(900);
  const aAfter = snapAnchors(), after = snap();
  btn.click(); await wait(400);
  const changed = [];
  for (const a of after) {
    const b = before.find(x => x.id === a.id && x.id);
    if (b && (Math.abs(b.w - a.w) > 0.5 || b.csright !== a.csright || b.csmargin !== a.csmargin)) {
      changed.push({ id: a.id, wBefore: b.w, wAfter: a.w,
        rightBefore: b.csright, rightAfter: a.csright,
        marginBefore: b.csmargin, marginAfter: a.csmargin });
    }
  }
  const anchorChanged = aAfter.filter(a => { const b = aBefore.find(x => x.id === a.id && x.id); return b && Math.abs(b.w - a.w) > 0.5; });
  return { anchorChanged, changedTargets: changed, totalTargets: after.length };
})()`);

const support = await ev(String.raw`(() => {
  let supportsRules = 0; const samples = [];
  for (const sh of document.styleSheets) {
    let rs; try { rs = sh.cssRules; } catch { continue; }
    const walk = list => { for (const r of list) {
      if (r.constructor.name === 'CSSSupportsRule') {
        supportsRules++;
        if (samples.length < 8) samples.push((r.conditionText || '') + ' → ' +
          [...r.cssRules].map(x => x.cssText).join(' ').slice(0, 120));
      }
      if (r.cssRules) walk(r.cssRules);
    } };
    walk(rs);
  }
  return {
    native: { anchorName: CSS.supports('anchor-name', '--a'),
              anchorSize: CSS.supports('width', 'anchor-size(--a width)'),
              positionVisibility: CSS.supports('position-visibility', 'anchors-visible'),
              positionTryOrder: CSS.supports('position-try-order', 'most-height') },
    supportsRules, samples,
    polyfillScript: !!document.querySelector('script[src*=polyfill]'),
    applyBtnDisabled: document.getElementById('apply-polyfill')?.disabled ?? null,
    applyBtnText: document.getElementById('apply-polyfill')?.textContent?.trim() ?? null,
  };
})()`);

cleanup();
await writeFile(new URL('./_ts-anchorsize-2026-10-01.json', import.meta.url), JSON.stringify({ rules, toggle, support }, null, 2));

console.log('### ① CSS 規則裡的 anchor-size()');
for (const r of (rules || [])) {
  console.log(`   ${r.selector}  (命中 ${r.matches} 個元素)`);
  for (const p of r.props) console.log(`       ${p.prop}: ${p.value}`);
}
console.log('\n### ② 切換 anchor 寬度後的連動');
console.log(JSON.stringify(toggle, null, 2));
console.log('\n### ③ 原生支援 / polyfill');
console.log(JSON.stringify(support, null, 2));
