#!/usr/bin/env node
/**
 * _pa-live-2026-09-30.mjs — preference-adaptive 第 2 份的線上實測（G-27）
 *
 * 🔴 本支存在的理由 —— 今晚先踩到的坑：
 *   _cand-pref2-2026-09-30.mjs 用「forced-colors 下 computed 有沒有變」當判準，
 *   結果四站全部 ✅（17~24 個欄位改變）。那個 ✅ 是假的：
 *   **forced-colors 是瀏覽器強制接管顏色，網站一行 CSS 都沒寫也會全部改變。**
 *   量到的是瀏覽器的行為，不是作者的設計。
 *
 * 所以本支只量「瀏覽器自己做不到、必須作者寫」的四件事：
 *   ① 邊框無中生有 —— 強制模式下背景被抹平，作者必須補 border 才分得出元件邊界。
 *      瀏覽器只會改 border-color，**不會把 0px 變成 1px**。
 *   ② forced-color-adjust: none 的元素數 —— 這個屬性只能由作者宣告。
 *   ③ 焦點環改用 outline —— box-shadow 在強制模式下被整個移除，
 *      作者若沒改用 outline，鍵盤使用者會完全看不到焦點（沉默失敗）。
 *   ④ 圖示用 mask-image + 系統色 —— background-image 在強制模式下會被拿掉，
 *      作者必須改用 mask 才保得住圖示。
 *
 * 🔴 負向控制：CONTROL 是 CSS 掃描 forced-colors = 0 的站。
 *   它在①②③④應該全 0；如果它也 > 0，代表這把尺量到的還是瀏覽器行為，尺本身壞了。
 *
 * 🔴 顏色一律 canvas 正規化（KNOWN-ISSUES 2026-09-25：computed 對 oklch() 原樣回傳）。
 * 🔴 exit handler 必備（scripts/LESSONS.md §十三：永生瀏覽器）。
 */
import { spawn } from 'node:child_process';
import { writeFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

/* 🔴 可用 argv 覆蓋 TARGETS：最後一個一律當負向控制。
   （首版把 TARGETS 寫死卻同時接受 argv，於是我「換了頁面再跑一次」時
    實際跑的還是舊清單，數字一模一樣而看不出來 —— G-新 的成因。） */
const ARGV = process.argv.slice(2);
const TARGETS = ARGV.length
  ? ARGV.map((u, i) => ({ url: u, tag: i === ARGV.length - 1 ? '🔴 負向控制（最後一個）' : `候選 ${i + 1}` }))
  : [
  { url: 'https://api.example.com/design-system', tag: 'NHS（候選，CSS forced=198 sys=190 fca=38）' },
  { url: 'https://design.gitlab.com/', tag: 'GitLab（候選，contrast=2 forced=55）' },
  { url: 'https://api.example.com/', tag: 'gov.scot（候選，forced=61 但 sysColor=1）' },
  { url: 'https://api.example.com/', tag: '🔴 負向控制（CSS forced=0，四項應全 0）' },
];

const PORT = 9333 + Math.floor(Math.random() * 300);
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const profile = await mkdtemp(path.join(tmpdir(), 'pa-live-'));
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
    try { const j = await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json();
      if (j.webSocketDebuggerUrl) return j.webSocketDebuggerUrl; } catch {}
    await new Promise(r => setTimeout(r, 300));
  }
  throw new Error('Chrome 沒起來');
}
const ws = new globalThis.WebSocket(await wsUrl());
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0; const waiting = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); } };
const send = (method, params = {}, sessionId) => new Promise(res => {
  const mid = ++id; waiting.set(mid, res); ws.send(JSON.stringify({ id: mid, method, params, sessionId })); });
const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank' });
const { result: { sessionId } } = await send('Target.attachToTarget', { targetId, flatten: true });
const S = (m, p) => send(m, p, sessionId);
await S('Page.enable'); await S('Runtime.enable'); await S('Log.enable');
const evalJs = async expr => (await S('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }))?.result?.result?.value;
const goto = async url => { await S('Page.navigate', { url }); await new Promise(r => setTimeout(r, 7000)); };

/** 以穩定身分鍵取樣：用 DOM 路徑當 key，兩輪才對得起來（不可用陣列索引，順序會變） */
const SAMPLE = `(() => {
  const cx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const norm = s => { if (!s) return null; cx.fillStyle='#000'; cx.fillStyle=s; cx.fillRect(0,0,1,1);
    const d = cx.getImageData(0,0,1,1).data; return 'rgb('+d[0]+','+d[1]+','+d[2]+')'; };
  const pathOf = el => { const p=[]; let n=el;
    while (n && n.nodeType===1 && p.length<8) {
      const par=n.parentElement; if(!par){p.unshift(n.tagName);break;}
      p.unshift(n.tagName+':nth-child('+([...par.children].indexOf(n)+1)+')'); n=par; }
    return p.join('>'); };
  const vis = el => { const r=el.getBoundingClientRect();
    return r.width>2 && r.height>2 && getComputedStyle(el).visibility!=='hidden'; };
  const els = [...document.querySelectorAll('button, a, input, summary, [role=button], [class*=card], [class*=Card], [class*=panel], [class*=inset], [class*=warning], [class*=tag], [class*=Tag]')]
    .filter(vis).slice(0, 120);
  const px = v => parseFloat(v) || 0;
  const rows = els.map(el => { const cs = getComputedStyle(el);
    return { k: pathOf(el), tag: el.tagName.toLowerCase(),
      cls: String(el.className && el.className.baseVal !== undefined ? el.className.baseVal : (el.className||'')).slice(0,46),
      bg: norm(cs.backgroundColor), color: norm(cs.color),
      bt: px(cs.borderTopWidth), bb: px(cs.borderBottomWidth),
      bl: px(cs.borderLeftWidth), br: px(cs.borderRightWidth),
      bc: norm(cs.borderTopColor),
      ow: px(cs.outlineWidth), oc: norm(cs.outlineColor), ostyle: cs.outlineStyle,
      shadow: cs.boxShadow === 'none' ? 0 : 1,
      fca: cs.forcedColorAdjust }; });
  /* 圖示：mask-image 是唯一在強制模式下保得住圖示的做法 */
  const maskCount = [...document.querySelectorAll('*')].reduce((n, el) => {
    for (const pe of [null, '::before', '::after']) {
      const cs = getComputedStyle(el, pe);
      const m = cs.maskImage || cs.webkitMaskImage || 'none';
      if (m && m !== 'none') return n + 1;
    }
    return n; }, 0);
  const bgImgCount = [...document.querySelectorAll('*')].reduce((n, el) => {
    for (const pe of [null, '::before', '::after']) {
      const bi = getComputedStyle(el, pe).backgroundImage;
      if (bi && bi !== 'none' && bi.includes('url(')) return n + 1;
    }
    return n; }, 0);
  return { title: document.title, href: location.href,
    forcedColors: matchMedia('(forced-colors: active)').matches,
    prefersMore: matchMedia('(prefers-contrast: more)').matches,
    rows, maskCount, bgImgCount,
    fcaNone: [...document.querySelectorAll('*')].filter(e => getComputedStyle(e).forcedColorAdjust === 'none').length,
    nAll: document.querySelectorAll('*').length };
})()`;

/** 焦點環：真的按 Tab，量第一個可聚焦元素的 outline（box-shadow 在強制模式下會被移除） */
const FOCUS = `(() => {
  const cx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const norm = s => { if (!s) return null; cx.fillStyle='#000'; cx.fillStyle=s; cx.fillRect(0,0,1,1);
    const d = cx.getImageData(0,0,1,1).data; return 'rgb('+d[0]+','+d[1]+','+d[2]+')'; };
  const cand = [...document.querySelectorAll('a[href], button, input, select, textarea, summary')]
    .filter(el => { const r = el.getBoundingClientRect(); return r.width>2 && r.height>2; }).slice(0, 5);
  return cand.map(el => { el.focus();
    const cs = getComputedStyle(el);
    return { tag: el.tagName.toLowerCase(), cls: String(el.className||'').slice(0,40),
      ow: parseFloat(cs.outlineWidth)||0, ostyle: cs.outlineStyle, oc: norm(cs.outlineColor),
      ooff: cs.outlineOffset, shadow: cs.boxShadow === 'none' ? 'none' : cs.boxShadow.slice(0,60) }; });
})()`;

const results = [];
for (const { url, tag } of TARGETS) {
  console.log(`\n${'='.repeat(72)}\n${tag}\n${url}`);
  await S('Emulation.setEmulatedMedia', { features: [] });
  await goto(url);
  const normal = await evalJs(SAMPLE); const nFocus = await evalJs(FOCUS);
  await S('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }] });
  await goto(url);
  const forced = await evalJs(SAMPLE); const fFocus = await evalJs(FOCUS);
  await S('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-contrast', value: 'more' }] });
  await goto(url);
  const more = await evalJs(SAMPLE);

  if (!normal || !forced) { console.log('  🔴 取樣失敗'); results.push({ url, tag, error: 'sample failed' }); continue; }
  if (!forced.forcedColors) { console.log('  🔴 forced-colors 模擬沒生效，本輪數字不可用'); results.push({ url, tag, error: 'emulation not applied' }); continue; }

  const N = new Map(normal.rows.map(r => [r.k, r]));
  const F = new Map(forced.rows.map(r => [r.k, r]));
  const M = new Map((more?.rows || []).map(r => [r.k, r]));
  const common = [...N.keys()].filter(k => F.has(k));

  // ① 邊框無中生有（0 → >0）：瀏覽器只改 border-color，不會加寬度
  const borderBorn = common.filter(k => {
    const a = N.get(k), b = F.get(k);
    const wa = Math.max(a.bt, a.bb, a.bl, a.br), wb = Math.max(b.bt, b.bb, b.bl, b.br);
    return wa === 0 && wb > 0; });
  // 邊框變粗（>0 → 更大）
  const borderThicker = common.filter(k => {
    const a = N.get(k), b = F.get(k);
    const wa = Math.max(a.bt, a.bb, a.bl, a.br), wb = Math.max(b.bt, b.bb, b.bl, b.br);
    return wa > 0 && wb > wa; });
  // ③ 焦點環：強制模式下有沒有 outline 撐住
  const fOutline = (fFocus || []).filter(f => f.ow > 0 && f.ostyle !== 'none').length;
  const nShadowFocus = (nFocus || []).filter(f => f.shadow !== 'none').length;
  // ⑤ prefers-contrast:more 有沒有專屬樣式
  const contrastChanged = common.filter(k => M.has(k) &&
    (N.get(k).bg !== M.get(k).bg || N.get(k).color !== M.get(k).color ||
     Math.max(N.get(k).bt,N.get(k).bl) !== Math.max(M.get(k).bt,M.get(k).bl))).length;

  console.log(`  取樣            : 共同元素 ${common.length} 個（normal ${normal.rows.length} / forced ${forced.rows.length}），全頁 ${normal.nAll} 元素`);
  console.log(`  ① 邊框無中生有  : ${borderBorn.length} 個  （變粗 ${borderThicker.length} 個）  ${borderBorn.length + borderThicker.length > 0 ? '✅ 作者寫的' : '🔴 沒有'}`);
  console.log(`  ② forced-color-adjust:none : normal=${normal.fcaNone} forced=${forced.fcaNone}  ${forced.fcaNone > 0 ? '✅ 作者宣告' : '🔴 沒有'}`);
  console.log(`  ③ 焦點環 outline: 強制模式 ${fOutline}/${(fFocus||[]).length} 個有 outline（一般模式靠 box-shadow 的有 ${nShadowFocus} 個）`);
  console.log(`  ④ 圖示 mask     : normal mask=${normal.maskCount} bgImg=${normal.bgImgCount} → forced mask=${forced.maskCount} bgImg=${forced.bgImgCount}`);
  console.log(`  ⑤ prefers-contrast:more 專屬樣式 : ${contrastChanged}/${common.length} 個元素改變  ${contrastChanged > 0 ? '✅' : '❌ 無'}`);
  for (const k of borderBorn.slice(0, 5)) {
    const a = N.get(k), b = F.get(k);
    console.log(`      + border  <${b.tag} class="${b.cls}">  ${Math.max(a.bt,a.bl)}px → ${Math.max(b.bt,b.bl)}px ${b.bc}`);
  }
  for (const f of (fFocus || []).slice(0, 3))
    console.log(`      focus <${f.tag} class="${f.cls}"> outline=${f.ow}px ${f.ostyle} ${f.oc}`);

  results.push({ url, tag, title: normal.title,
    common: common.length, borderBorn: borderBorn.length, borderThicker: borderThicker.length,
    fcaNone: { normal: normal.fcaNone, forced: forced.fcaNone },
    focus: { forcedOutline: fOutline, total: (fFocus||[]).length, normalShadow: nShadowFocus, sample: fFocus },
    mask: { normal: normal.maskCount, forced: forced.maskCount, bgNormal: normal.bgImgCount, bgForced: forced.bgImgCount },
    contrastChanged, nAll: normal.nAll,
    borderBornSamples: borderBorn.slice(0, 10).map(k => ({ ...F.get(k), was: Math.max(N.get(k).bt, N.get(k).bl) })) });
}
cleanup();

await writeFile(new URL('./_pa-live-2026-09-30.json', import.meta.url),
  JSON.stringify({ at: new Date().toISOString(), results }, null, 2));

console.log(`\n${'='.repeat(72)}\n總表（① + ② 是「作者真的寫了」的硬證據）`);
console.log('站'.padEnd(46) + ' 邊框生 變粗  fca  焦點outline  contrast');
for (const r of results) {
  if (r.error) { console.log(`${r.url.slice(0,44).padEnd(46)} ${r.error}`); continue; }
  console.log(`${r.url.slice(0,44).padEnd(46)} ${String(r.borderBorn).padStart(5)} ${String(r.borderThicker).padStart(5)} ${String(r.fcaNone.forced).padStart(5)} ${String(r.focus.forcedOutline+'/'+r.focus.total).padStart(9)} ${String(r.contrastChanged).padStart(9)}`);
}
const ctrl = results.find(r => r.tag.includes('負向控制'));
if (ctrl && !ctrl.error) {
  const bad = ctrl.borderBorn + ctrl.borderThicker + ctrl.fcaNone.forced;
  console.log(`\n🔴 負向控制檢查：lightningdesignsystem 的 ①+② 合計 = ${bad}`);
  console.log(bad === 0
    ? '   ✅ 這把尺量的是作者行為，不是瀏覽器行為 —— 判準有鑑別力'
    : '   ⚠️ 控制組也有數字，代表尺可能仍量到瀏覽器行為，結論不可用');
}
console.log('\n→ scripts/_pa-live-2026-09-30.json');
