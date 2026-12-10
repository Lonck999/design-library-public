#!/usr/bin/env node
/**
 * _ts-tokens-2026-10-01.mjs — 抓兩個主題下的 token 實值 + 量真對比
 * 目的：DESIGN.md 的 colors 區塊要填實測值，不是從 palette 猜角色。
 */
import { spawn } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const URL_ = 'https://api.example.com/';
const PORT = 9301 + Math.floor(Math.random() * 300);
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const profile = await mkdtemp(path.join(tmpdir(), 'ts-tok-'));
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

const EXPR = String.raw`(() => {
  /* 用 canvas 把任何顏色語法（lch/oklch/rgba）解析成 sRGB */
  const cv = document.createElement('canvas'); cv.width = cv.height = 1;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  const toRgb = (c) => {
    if (!c) return null;
    cx.clearRect(0,0,1,1); cx.fillStyle = '#000';
    cx.fillStyle = c; if (cx.fillStyle === '#000' && !/^#0{3,6}$|black|rgba?\(0,\s*0,\s*0/.test(c)) {}
    cx.fillRect(0,0,1,1);
    const d = cx.getImageData(0,0,1,1).data;
    return [d[0], d[1], d[2], +(d[3]/255).toFixed(3)];
  };
  const hex = (c) => { const r = toRgb(c); return r ? '#' + r.slice(0,3).map(x => x.toString(16).padStart(2,'0')).join('').toUpperCase() : null; };
  const lum = (rgb) => { const f = v => { v /= 255; return v <= 0.03928 ? v/12.92 : Math.pow((v+0.055)/1.055, 2.4); };
    return 0.2126*f(rgb[0]) + 0.7152*f(rgb[1]) + 0.0722*f(rgb[2]); };
  const ratio = (a, b) => { const A = toRgb(a), B = toRgb(b); if (!A || !B) return null;
    const l1 = lum(A), l2 = lum(B); return +(((Math.max(l1,l2)+0.05)/(Math.min(l1,l2)+0.05))).toFixed(2); };

  const cs = getComputedStyle(document.documentElement);
  const names = ['--bg','--text','--action','--border','--callout','--button-text','--link',
                 '--link-focus','--brand-pink','--brand-pink-light','--brand-blue',
                 '--gray-1','--gray-2','--gray-3','--gray-4','--gray-5','--gray-6','--code-bg'];
  const tokens = {};
  for (const n of names) {
    const raw = cs.getPropertyValue(n).trim();
    if (raw) tokens[n] = { raw, hex: hex(raw) };
  }
  /* 把 CSSOM 裡 :root / html 定義的所有自訂屬性都撈出來（不只上面那批） */
  const all = {};
  for (const sh of document.styleSheets) {
    let rules; try { rules = sh.cssRules; } catch { continue; }
    const walk = (rs, media) => { for (const r of rs) {
      if (r.style && /^(:root|html)/.test(r.selectorText || '')) {
        for (const p of r.style) if (p.startsWith('--')) {
          const key = (media ? 'dark:' : '') + p;
          all[key] = r.style.getPropertyValue(p).trim();
        }
      }
      if (r.cssRules) walk(r.cssRules, media || /prefers-color-scheme:\s*dark/.test(r.conditionText || ''));
    } };
    walk(rules, false);
  }

  const pageBg = cs.backgroundColor;
  /* 量真實對比：按鈕、連結、浮層 */
  const samples = [];
  for (const [label, sel] of [['button', '[data-button]'], ['anchor-btn', 'button.anchor'],
                              ['link', 'main a'], ['target', '.target'], ['code', 'pre'],
                              ['h1','h1'], ['body-text','main p']]) {
    const el = document.querySelector(sel);
    if (!el) { samples.push({ label, sel, missing: true }); continue; }
    const s = getComputedStyle(el);
    /* 往上找不透明底 */
    let bg = s.backgroundColor, node = el.parentElement;
    while (node && toRgb(bg) && toRgb(bg)[3] < 1) { bg = getComputedStyle(node).backgroundColor; node = node.parentElement; }
    if (!toRgb(bg) || toRgb(bg)[3] < 1) bg = pageBg;
    samples.push({ label, sel, fg: s.color, fgHex: hex(s.color), bg, bgHex: hex(bg),
      contrast: ratio(s.color, bg), fontSize: s.fontSize, fontWeight: s.fontWeight,
      border: s.border, radius: s.borderRadius, padding: s.padding,
      boxShadow: s.boxShadow === 'none' ? null : s.boxShadow });
  }
  return { pageBg, pageBgHex: hex(pageBg), pageInk: cs.color, pageInkHex: hex(cs.color),
           pageContrast: ratio(cs.color, pageBg), tokens, allRootVars: all, samples,
           fontFaces: (() => { let n = 0; for (const sh of document.styleSheets) { let rs; try { rs = sh.cssRules; } catch { continue; }
             for (const r of rs) if (r.constructor.name === 'CSSFontFaceRule') n++; } return n; })() };
})()`;

const out = {};
for (const scheme of ['light', 'dark']) {
  await S('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }] });
  await S('Page.navigate', { url: URL_ });
  await new Promise(r => setTimeout(r, 6000));
  const r = await S('Runtime.evaluate', { expression: EXPR, returnByValue: true });
  if (r?.result?.exceptionDetails) { console.log(scheme, 'ERR', r.result.exceptionDetails.exception?.description?.slice(0,400)); continue; }
  out[scheme] = r?.result?.result?.value;
}
cleanup();
await writeFile(new URL('./_ts-tokens-2026-10-01.json', import.meta.url), JSON.stringify(out, null, 2));

for (const scheme of ['light', 'dark']) {
  const v = out[scheme]; if (!v) continue;
  console.log(`\n######### ${scheme}`);
  console.log(`  page bg=${v.pageBgHex} (${v.pageBg})  ink=${v.pageInkHex}  contrast=${v.pageContrast}  @font-face=${v.fontFaces}`);
  console.log('  tokens:');
  for (const [k, t] of Object.entries(v.tokens)) console.log(`     ${k.padEnd(20)} ${String(t.hex).padEnd(9)} ← ${t.raw.slice(0,46)}`);
  console.log('  樣本對比:');
  for (const s of v.samples) {
    if (s.missing) { console.log(`     ${s.label.padEnd(12)} (找不到 ${s.sel})`); continue; }
    const flag = s.contrast && s.contrast < 4.5 ? ' 🔴' : '';
    console.log(`     ${s.label.padEnd(12)} fg=${s.fgHex} bg=${s.bgHex} ratio=${s.contrast}${flag} ${s.fontSize}/${s.fontWeight} radius=${s.radius} border=${s.border?.slice(0,34)}`);
  }
}
const L = out.light?.allRootVars || {};
console.log('\n######### :root 自訂屬性（light 基準 / dark 覆寫）');
for (const [k, v] of Object.entries(L)) console.log(`   ${k.padEnd(28)} ${v.slice(0,50)}`);
