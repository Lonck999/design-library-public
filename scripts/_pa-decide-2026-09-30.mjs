#!/usr/bin/env node
/**
 * _pa-decide-2026-09-30.mjs — NHS 的決定性驗證（G-136：先確認用的是哪把尺）
 *
 * 🔴 今晚第一把尺量錯了：_pa-live 的①量「border 寬度 0→>0」，
 *    但 NHS 的做法是 `border-color: ButtonBorder`（交出顏色的決定權，寬度不動）。
 *    量寬度的尺對「委派顏色」這件事天生不敏感 —— 0 不是否定，是尺不對。
 *
 * 本支改量「只有作者寫得出來」的三件事：
 *   ① ::before / ::after 偽元素在強制模式下有沒有邊框
 *      → 瀏覽器不會替偽元素加邊框，有就是作者寫的
 *   ② 焦點環顏色是不是系統的 Highlight（而非網站原本的品牌色）
 *      → 作者要寫 outline-color: Highlight 才會是這個值
 *   ③ 同一頁在「forced-colors 下」與「負向控制站」的差距
 *
 * 🔴 負向控制：lightningdesignsystem（CSS forced-colors = 0）跑同一支，
 *    ①應為 0。若它也有數字，代表這把尺仍在量瀏覽器行為。
 */
import { spawn } from 'node:child_process';
import { writeFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const ARGV = process.argv.slice(2);
const TARGETS = ARGV.length ? ARGV : [
  'https://api.example.com/design-system/components/buttons',
  'https://api.example.com/design-system/components/checkboxes',
  'https://api.example.com/',   // 🔴 負向控制（最後一個）
];

const PORT = 9333 + Math.floor(Math.random() * 300);
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const profile = await mkdtemp(path.join(tmpdir(), 'pa-dec-'));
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
const goto = async u => { await S('Page.navigate', { url: u }); await new Promise(r => setTimeout(r, 7000)); };

const PROBE = `(() => {
  const cx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const norm = s => { if (!s) return null; cx.fillStyle='#000'; cx.fillStyle=s; cx.fillRect(0,0,1,1);
    const d = cx.getImageData(0,0,1,1).data; return d[0]+','+d[1]+','+d[2]; };
  const px = v => parseFloat(v) || 0;
  const vis = el => { const r = el.getBoundingClientRect(); return r.width>2 && r.height>2; };
  const els = [...document.querySelectorAll('button, a[class*=button], a[class*=btn], [role=button], label, summary, input')]
    .filter(vis).slice(0, 80);
  /* ① 偽元素邊框：瀏覽器不會替 ::before/::after 加邊框 */
  const pseudoBorders = [];
  for (const el of els) for (const pe of ['::before','::after']) {
    const cs = getComputedStyle(el, pe);
    const w = Math.max(px(cs.borderTopWidth), px(cs.borderLeftWidth), px(cs.borderBottomWidth), px(cs.borderRightWidth));
    if (w > 0) pseudoBorders.push({ sel: (el.className||el.tagName)+pe, w, c: norm(cs.borderTopColor), content: cs.content });
  }
  /* ② 焦點環：真的 focus 再量 */
  const foc = [...document.querySelectorAll('a[href], button, input, summary')].filter(vis).slice(0, 6)
    .map(el => { el.focus(); const cs = getComputedStyle(el);
      return { tag: el.tagName.toLowerCase(), cls: String(el.className||'').slice(0,36),
        ow: px(cs.outlineWidth), ostyle: cs.outlineStyle, oc: norm(cs.outlineColor), ooff: cs.outlineOffset }; });
  /* ③ 元件邊框顏色（NHS 用 border-color: ButtonBorder） */
  const borders = els.filter(el => { const cs = getComputedStyle(el);
      return Math.max(px(cs.borderTopWidth), px(cs.borderLeftWidth)) > 0; })
    .slice(0, 20).map(el => { const cs = getComputedStyle(el);
      return { cls: String(el.className||el.tagName).slice(0,40), w: px(cs.borderTopWidth), c: norm(cs.borderTopColor) }; });
  return { title: document.title, forced: matchMedia('(forced-colors: active)').matches,
    pseudoBorders, foc, borders, nAll: document.querySelectorAll('*').length };
})()`;

const rows = [];
for (const url of TARGETS) {
  const isCtrl = url === TARGETS[TARGETS.length - 1] && TARGETS.length > 1;
  console.log(`\n${'='.repeat(70)}\n${isCtrl ? '🔴 負向控制  ' : '候選  '}${url}`);
  await S('Emulation.setEmulatedMedia', { features: [] });
  await goto(url); const n = await evalJs(PROBE);
  await S('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }] });
  await goto(url); const f = await evalJs(PROBE);
  if (!n || !f) { console.log('  🔴 取樣失敗'); continue; }
  if (!f.forced) { console.log('  🔴 模擬沒生效'); continue; }

  /* Highlight 在 Chrome 強制模式下的值 —— 從實際焦點環反推，不硬寫 */
  const focColors = [...new Set(f.foc.filter(x => x.ow > 0 && x.ostyle !== 'none').map(x => x.oc))];
  const nFocColors = [...new Set(n.foc.filter(x => x.ow > 0 && x.ostyle !== 'none').map(x => x.oc))];

  console.log(`  ① 偽元素邊框    : normal=${n.pseudoBorders.length} forced=${f.pseudoBorders.length} ${f.pseudoBorders.length > 0 ? '✅ 作者寫的' : '🔴 沒有'}`);
  for (const p of f.pseudoBorders.slice(0, 5)) console.log(`       ${p.sel.slice(0,52).padEnd(54)} ${p.w}px rgb(${p.c})`);
  console.log(`  ② 焦點環顏色    : normal=[${nFocColors.join(' | ')}]`);
  console.log(`                    forced=[${focColors.join(' | ')}]  ${focColors.length && !focColors.every(c => nFocColors.includes(c)) ? '✅ 換成系統色' : '（與一般模式相同）'}`);
  console.log(`  ③ 有邊框的元件  : normal=${n.borders.length} forced=${f.borders.length}`);
  for (const b of f.borders.slice(0, 5)) console.log(`       ${b.cls.slice(0,44).padEnd(46)} ${b.w}px rgb(${b.c})`);
  rows.push({ url, isCtrl, title: n.title,
    pseudo: { normal: n.pseudoBorders.length, forced: f.pseudoBorders.length, samples: f.pseudoBorders.slice(0, 8) },
    focus: { normal: nFocColors, forced: focColors, detail: f.foc },
    borders: { normal: n.borders.length, forced: f.borders.length, samples: f.borders.slice(0, 8) } });
}
cleanup();
await writeFile(new URL('./_pa-decide-2026-09-30.json', import.meta.url), JSON.stringify({ at: new Date().toISOString(), rows }, null, 2));

console.log(`\n${'='.repeat(70)}\n判定`);
const ctrl = rows.find(r => r.isCtrl), cands = rows.filter(r => !r.isCtrl);
for (const c of cands) console.log(`  候選 ${c.url.slice(0, 52).padEnd(54)} 偽元素邊框=${c.pseudo.forced}  焦點色=${c.focus.forced.join('/')}`);
if (ctrl) {
  console.log(`  控制 ${ctrl.url.slice(0, 52).padEnd(54)} 偽元素邊框=${ctrl.pseudo.forced}  焦點色=${ctrl.focus.forced.join('/')}`);
  const sep = cands.some(c => c.pseudo.forced > ctrl.pseudo.forced);
  console.log(`\n  🔴 鑑別力：候選與控制 ${sep ? '✅ 分得開 —— 這把尺量到的是作者行為' : '⚠️ 分不開 —— 尺仍可能在量瀏覽器行為，不可據此下結論'}`);
}
console.log('\n→ scripts/_pa-decide-2026-09-30.json');
