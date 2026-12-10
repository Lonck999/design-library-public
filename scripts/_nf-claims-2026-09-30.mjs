#!/usr/bin/env node
/**
 * _nf-claims-2026-09-30.mjs — nhs-forced 的主張驗證（G-128：可以直接驗的就必須直接驗）
 *
 * 要驗的主張，每一條都是「我打算寫進 DESIGN.md 的句子」：
 *
 *  ① 按鈕的厚度是 box-shadow（0 4px 0 0），而 forced-colors 會把它整個移除
 *  ② NHS 預先建了 ::before／::after，一般模式下 border 透明（＝看不見的幾何）
 *  ③ forced-colors 下那兩個偽元素的 border-color 變成 ButtonBorder ——
 *     厚度從「陰影」換成「真的畫出來的框」，形狀沒變
 *  ④ 偽元素的幾何（inset:-2px, bottom:-6px）在兩個模式下完全相同
 *     → 關鍵：不是換一套樣式，是同一個形狀換一種畫法
 *  ⑤ focus 一般模式靠黃底 #ffeb3b，forced-colors 改 outline-color: Highlight
 *  ⑥ 負向控制：控制站沒有「forced-colors 下被上色的預建偽元素」
 *
 * 🔴 每條都要有「量到的數字」，不是「CSS 裡有寫」。
 */
import { spawn } from 'node:child_process';
import { writeFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const TARGET = process.argv[2] || 'https://api.example.com/nhsuk-frontend/components/button/';
const CONTROL = process.argv[3] || 'https://api.example.com/';
const SEL = process.argv[4] || '.nhsuk-button';
const CSEL = process.argv[5] || 'button';

const PORT = 9333 + Math.floor(Math.random() * 300);
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const profile = await mkdtemp(path.join(tmpdir(), 'nf-claims-'));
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
await S('Page.enable'); await S('Runtime.enable'); await S('Log.enable');
const evalJs = async e => (await S('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }))?.result?.result?.value;

const measure = sel => `(() => {
  const cx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  /* 🔴 必須 clearRect：canvas 預設 source-over，用 transparent 去 fillRect
     **不會覆蓋前一次的像素**，於是 rgba(0,0,0,0) 會讀回上一個顏色。
     今晚就被這個騙過一次 —— 主張②（一般模式邊框透明）被誤判成失敗，
     報出「normal ::before border = rgb(255,255,255) a=1.00」，
     那個白色是前一顆按鈕殘留的。**尺壞掉時，錯的數字看起來跟真的一樣。** */
  const norm = s => { if (!s) return null;
    cx.clearRect(0,0,1,1); cx.fillStyle='#000'; cx.fillStyle=s; cx.fillRect(0,0,1,1);
    const d = cx.getImageData(0,0,1,1).data; return 'rgb('+d[0]+','+d[1]+','+d[2]+') a='+(d[3]/255).toFixed(2); };
  const el = [...document.querySelectorAll(${JSON.stringify(sel)})]
    .find(e => { const r = e.getBoundingClientRect(); return r.width > 40 && r.height > 20; });
  if (!el) return null;
  const grab = pe => { const cs = getComputedStyle(el, pe);
    return { content: cs.content, display: cs.display, position: cs.position,
      top: cs.top, bottom: cs.bottom, left: cs.left, right: cs.right,
      borderWidth: cs.borderTopWidth, borderStyle: cs.borderTopStyle, borderColor: norm(cs.borderTopColor),
      bg: norm(cs.backgroundColor), radius: cs.borderTopLeftRadius }; };
  const base = getComputedStyle(el);
  const r = el.getBoundingClientRect();
  const out = { cls: String(el.className).slice(0,50),
    base: { bg: norm(base.backgroundColor), color: norm(base.color),
      borderWidth: base.borderTopWidth, borderColor: norm(base.borderTopColor),
      boxShadow: base.boxShadow, top: base.top, position: base.position,
      w: Math.round(r.width), h: Math.round(r.height) },
    before: grab('::before'), after: grab('::after') };
  el.focus();
  const f = getComputedStyle(el);
  out.focus = { bg: norm(f.backgroundColor), color: norm(f.color),
    outlineWidth: f.outlineWidth, outlineStyle: f.outlineStyle, outlineColor: norm(f.outlineColor),
    outlineOffset: f.outlineOffset, boxShadow: f.boxShadow };
  el.blur();
  return out;
})()`;

const run = async (url, sel) => {
  const o = {};
  await S('Emulation.setEmulatedMedia', { features: [] });
  await S('Page.navigate', { url }); await new Promise(r => setTimeout(r, 7000));
  o.normal = await evalJs(measure(sel));
  await S('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }] });
  await S('Page.navigate', { url }); await new Promise(r => setTimeout(r, 7000));
  o.forcedOk = await evalJs(`matchMedia('(forced-colors: active)').matches`);
  o.forced = await evalJs(measure(sel));
  return o;
};

const T = await run(TARGET, SEL);
const C = await run(CONTROL, CSEL);
cleanup();

if (!T.normal || !T.forced) { console.log('🔴 候選取樣失敗'); process.exit(1); }
if (!T.forcedOk) { console.log('🔴 forced-colors 模擬沒生效，結果作廢'); process.exit(1); }

const checks = [];
const add = (id, claim, pass, evidence) => { checks.push({ id, claim, pass, evidence });
  console.log(`  ${pass ? '✅' : '🔴'} ${id}  ${claim}\n       ${evidence}`); };

console.log(`\n候選 ${TARGET}\n元素 <${T.normal.cls}> ${T.normal.base.w}x${T.normal.base.h}\n`);

const nShadow = T.normal.base.boxShadow, fShadow = T.forced.base.boxShadow;
add('①', '按鈕厚度是 box-shadow，forced-colors 會把它移除',
  nShadow !== 'none' && fShadow === 'none',
  `normal boxShadow = ${nShadow}\n       forced boxShadow = ${fShadow}`);

add('②', '::before／::after 預先存在，一般模式 border 透明（看不見的幾何）',
  T.normal.before.content !== 'none' &&
  parseFloat(T.normal.before.borderWidth) > 0 &&
  /a=0\.00/.test(T.normal.before.borderColor || ''),
  `normal ::before content=${T.normal.before.content} border=${T.normal.before.borderWidth} ${T.normal.before.borderColor}`);

add('③', 'forced-colors 下偽元素 border 被上色（厚度改由框承載）',
  parseFloat(T.forced.before.borderWidth) > 0 && !/a=0\.00/.test(T.forced.before.borderColor || ''),
  `forced ::before border=${T.forced.before.borderWidth} ${T.forced.before.borderColor}\n       forced ::after  border=${T.forced.after.borderWidth} ${T.forced.after.borderColor}`);

const geomSame = ['top','bottom','left','right','display','position']
  .every(k => T.normal.before[k] === T.forced.before[k]);
add('④', '偽元素幾何兩模式完全相同 —— 同一個形狀換一種畫法，不是換一套樣式',
  geomSame,
  `normal ::before inset = ${T.normal.before.top} / ${T.normal.before.right} / ${T.normal.before.bottom} / ${T.normal.before.left}\n` +
  `       forced ::before inset = ${T.forced.before.top} / ${T.forced.before.right} / ${T.forced.before.bottom} / ${T.forced.before.left}`);

add('⑤', 'focus 一般模式靠黃底，forced-colors 改用系統 Highlight 的 outline',
  T.normal.focus.bg !== T.forced.focus.bg &&
  parseFloat(T.forced.focus.outlineWidth) > 0 && T.forced.focus.outlineStyle !== 'none',
  `normal focus bg=${T.normal.focus.bg} outline=${T.normal.focus.outlineWidth} ${T.normal.focus.outlineStyle} ${T.normal.focus.outlineColor}\n` +
  `       forced focus bg=${T.forced.focus.bg} outline=${T.forced.focus.outlineWidth} ${T.forced.focus.outlineStyle} ${T.forced.focus.outlineColor}`);

console.log(`\n🔴 負向控制 ${CONTROL}`);
if (!C.normal || !C.forced) {
  console.log('   取樣失敗 —— 不能宣稱有鑑別力');
} else {
  const cHasPseudoBorder = parseFloat(C.forced.before.borderWidth) > 0 && !/a=0\.00/.test(C.forced.before.borderColor || '');
  add('⑥', '控制站沒有「forced-colors 下被上色的預建偽元素」（②③④的鑑別力）',
    !cHasPseudoBorder,
    `control forced ::before content=${C.forced.before.content} border=${C.forced.before.borderWidth} ${C.forced.before.borderColor}`);
}

const pass = checks.filter(c => c.pass).length;
console.log(`\n${'='.repeat(64)}\n結果：${pass}/${checks.length} 條主張成立`);
await writeFile(new URL('./_nf-claims-2026-09-30.json', import.meta.url),
  JSON.stringify({ at: new Date().toISOString(), target: TARGET, control: CONTROL, checks, raw: { T, C } }, null, 2));
console.log('→ scripts/_nf-claims-2026-09-30.json');
process.exit(pass === checks.length ? 0 : 1);
