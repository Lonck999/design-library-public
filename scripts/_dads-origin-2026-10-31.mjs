#!/usr/bin/env node
/* 2026-10-31 dads 原站實測：CJK 字間規則「真的改變幾何」嗎（G-27：不是 CSS 裡有寫就算）
 *
 * 判準（每一條都是「computed 是那個值 **且** 拿掉／換掉它後幾何真的不同」）：
 *   ① .prose 內文字元素 computed text-spacing-trim = trim-start、line-break = strict 的比例
 *   ② body 的 text-autospace = normal，而 UA 初始值是 no-autospace（about:blank 量）
 *   ③ trim-start：在真的 .prose 裡插入「行首是開括號」的段落，
 *      量第一個字「「」的寬度：trim-start 應 ≈ 0.5em；改 space-all 應 ≈ 1em
 *   ④ trim-start 只砍行首：同一個「「」放在行中，兩種設定寬度應相同（對照組，證明量法沒在亂報）
 *   ⑤ text-autospace：「デジタル庁API連携」的 庁→A 交界，normal 比 no-autospace 寬（≈ 1/8em）
 *   ⑥ line-break: strict：小書き仮名「ァ」不可在行首 —— 窄容器下 strict 與 loose 的斷點不同
 *   ⑦ 字型：document.fonts 裡 Noto Sans JP 是否真的 loaded（trim 依賴字型的 halt/chws）
 *   ⚠ 第一版 kin() 的結果與計數欄同名 strict ⇒ 計數被覆蓋成陣列、①假紅；已改名 kinStrict/kinLoose
 *   ⑧ 第二頁（元件內頁）同樣成立
 *
 * 用法：node scripts/_dads-origin-2026-10-31.mjs [--json out.json]
 */
import { spawn } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const PAGES = ['https://api.example.com/dads/', 'https://api.example.com/dads/components/utility-link/'];
const jsonOut = process.argv.includes('--json') ? process.argv[process.argv.indexOf('--json') + 1] : null;
const PORT = 9333 + Math.floor(Math.random() * 300);
const profile = await mkdtemp(path.join(tmpdir(), 'dadso-'));
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--headless=new', '--no-first-run', '--disable-gpu', '--hide-scrollbars', '--window-size=1440,900'], { stdio: 'ignore' });
let cleaned = false;
const cleanup = () => { if (cleaned) return; cleaned = true; try { chrome.kill('SIGKILL'); } catch {} rm(profile, { recursive: true, force: true }).catch(() => {}); };
process.on('exit', cleanup);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP', 'uncaughtException']) process.on(s, e => { if (e?.stack) console.error(e.stack); cleanup(); process.exit(1); });
let ws;
for (let i = 0; i < 60 && !ws; i++) { try { const j = await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json(); ws = new WebSocket(j.webSocketDebuggerUrl); } catch { await new Promise(r => setTimeout(r, 300)); } }
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0; const waiting = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); } };
const send = (method, params = {}, sessionId) => new Promise(res => { const mid = ++id; waiting.set(mid, res); ws.send(JSON.stringify({ id: mid, method, params, sessionId })); });
const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank' });
const { result: { sessionId } } = await send('Target.attachToTarget', { targetId, flatten: true });
const S = (m, p) => send(m, p, sessionId);
const ev = async x => { const r = await S('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 400)); return r.result?.result?.value; };
await S('Page.enable');
await S('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });

const ua = await ev(`(()=>{const p=document.createElement('p');document.body.appendChild(p);const c=getComputedStyle(p);return {tst:c.textSpacingTrim, tas:c.textAutospace, lb:c.lineBreak}})()`);

const MEASURE = `(async () => {
  await document.fonts.ready;
  const prose = document.querySelector('.prose');
  if (!prose) return { err: 'no .prose' };
  const host = prose;
  const box = document.createElement('div');
  box.style.cssText = 'position:absolute;left:0;top:0;inline-size:40em;visibility:visible';
  host.appendChild(box);
  const firstGlyphW = (txt, tst, idx = 0) => {
    const p = document.createElement('p'); p.textContent = txt; p.style.textSpacingTrim = tst; p.style.margin = '0';
    box.appendChild(p);
    const r = document.createRange(); r.setStart(p.firstChild, idx); r.setEnd(p.firstChild, idx + 1);
    const w = r.getBoundingClientRect().width; const fs = parseFloat(getComputedStyle(p).fontSize);
    const inh = getComputedStyle(p).textSpacingTrim; p.remove(); return { w: +w.toFixed(2), em: +(w / fs).toFixed(3), computed: inh };
  };
  const pairW = (txt, tas, a, b) => {
    const p = document.createElement('p'); p.textContent = txt; p.style.textAutospace = tas; p.style.margin = '0';
    box.appendChild(p);
    const r = document.createRange(); r.setStart(p.firstChild, a); r.setEnd(p.firstChild, b);
    const w = r.getBoundingClientRect().width; const fs = parseFloat(getComputedStyle(p).fontSize);
    p.remove(); return { w: +w.toFixed(2), em: +(w / fs).toFixed(3) };
  };
  // ① 繼承到的文字元素
  const els = [...prose.querySelectorAll('*')].filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()));
  const cnt = (k, v) => els.filter(e => getComputedStyle(e)[k] === v).length;
  // ③④ 行首括號
  const inherit = firstGlyphW('「デジタル庁」のデザインシステム', '');
  const lead_trim = firstGlyphW('「デジタル庁」のデザインシステム', 'trim-start');
  const lead_all  = firstGlyphW('「デジタル庁」のデザインシステム', 'space-all');
  const mid_trim  = firstGlyphW('これは「デジタル庁」です', 'trim-start', 3);
  const mid_all   = firstGlyphW('これは「デジタル庁」です', 'space-all', 3);
  // ⑤ 庁→A
  const as_on  = pairW('デジタル庁API連携', 'normal', 4, 6);
  const as_off = pairW('デジタル庁API連携', 'no-autospace', 4, 6);
  // ⑥ 禁則：每個字一行的寬度下，看「ァ」是否落在行首
  const kin = (lb) => {
    const p = document.createElement('p'); p.textContent = 'アイウエオカァキク'; p.style.lineBreak = lb; p.style.margin = '0';
    p.style.inlineSize = '6.2em'; box.appendChild(p);
    const tn = p.firstChild; const tops = [];
    for (let i = 0; i < tn.length; i++) { const r = document.createRange(); r.setStart(tn, i); r.setEnd(tn, i + 1); tops.push(Math.round(r.getBoundingClientRect().top)); }
    p.remove();
    const lines = []; let cur = ''; let last = null;
    [...'アイウエオカァキク'].forEach((ch, i) => { if (last !== null && tops[i] !== last) { lines.push(cur); cur = ''; } cur += ch; last = tops[i]; });
    lines.push(cur); return lines;
  };
  const kinStrict = kin('strict'), kinLoose = kin('loose');
  box.remove();
  const fonts = [...document.fonts].filter(f => /Noto Sans JP/.test(f.family)).map(f => f.status);
  return {
    href: location.href, nText: els.length,
    trimStart: cnt('textSpacingTrim', 'trim-start'), strict: cnt('lineBreak', 'strict'),
    bodyAutospace: getComputedStyle(document.body).textAutospace, htmlAutospace: getComputedStyle(document.documentElement).textAutospace,
    proseFont: getComputedStyle(prose).fontFamily, proseFs: getComputedStyle(prose).fontSize,
    inherit, lead_trim, lead_all, mid_trim, mid_all, as_on, as_off, kinStrict, kinLoose,
    notoJP: { faces: fonts.length, loaded: fonts.filter(s => s === 'loaded').length },
    supports: { tst: CSS.supports('text-spacing-trim', 'trim-start'), tas: CSS.supports('text-autospace', 'normal') },
  };
})()`;

const results = [];
let pass = 0, fail = 0;
const ok = (c, msg) => { if (c) { pass++; console.log('  ✓ ' + msg); } else { fail++; console.log('  ✗ ' + msg); } };
console.log('UA 初始值:', ua);
ok(ua.tas === 'no-autospace', `② UA 初始 text-autospace = ${ua.tas}（必須是 no-autospace，body 的 normal 才算真宣告）`);
for (const url of PAGES) {
  await S('Page.navigate', { url });
  await new Promise(r => setTimeout(r, 7000));
  const m = await ev(MEASURE);
  results.push(m);
  console.log(`\n── ${m.href}  .prose 文字元素 ${m.nText}  字型 ${m.proseFont} ${m.proseFs}`);
  if (m.err) { ok(false, m.err); continue; }
  ok(m.nText > 0 && m.trimStart === m.nText, `① trim-start 覆蓋 ${m.trimStart}/${m.nText}`);
  ok(m.nText > 0 && m.strict === m.nText, `① line-break strict 覆蓋 ${m.strict}/${m.nText}`);
  ok(m.bodyAutospace === 'normal' && m.htmlAutospace === ua.tas, `② body=${m.bodyAutospace}、html=${m.htmlAutospace}（宣告點在 body）`);
  ok(m.inherit.computed === 'trim-start' && Math.abs(m.inherit.w - m.lead_trim.w) < 0.01, `③ 插入段落繼承 ${m.inherit.computed}，寬 ${m.inherit.w} = 明設 trim-start ${m.lead_trim.w}`);
  ok(m.lead_trim.em < 0.6 && m.lead_all.em > 0.9, `③ 行首「 寬：trim-start ${m.lead_trim.em}em vs space-all ${m.lead_all.em}em`);
  ok(Math.abs(m.mid_trim.w - m.mid_all.w) < 0.01, `④ 對照：行中「 寬 trim-start ${m.mid_trim.em}em = space-all ${m.mid_all.em}em（只砍行首）`);
  ok(m.as_on.w - m.as_off.w > 0.05 * parseFloat(m.proseFs), `⑤ 庁→A：normal ${m.as_on.em}em vs no-autospace ${m.as_off.em}em（差 ${(m.as_on.em - m.as_off.em).toFixed(3)}em）`);
  ok(!m.kinStrict.some(l => l.startsWith('ァ')) && JSON.stringify(m.kinStrict) !== JSON.stringify(m.kinLoose), `⑥ strict ${JSON.stringify(m.kinStrict)} vs loose ${JSON.stringify(m.kinLoose)}`);
  console.log(`  · ⑦ Noto Sans JP faces ${m.notoJP.faces}、loaded ${m.notoJP.loaded}；supports ${JSON.stringify(m.supports)}`);
}
console.log(`\n${pass}/${pass + fail}`);
if (jsonOut) await writeFile(jsonOut, JSON.stringify({ ua, results }, null, 2));
cleanup(); process.exit(fail ? 1 : 0);
