#!/usr/bin/env node
/* _tl-claims-2026-11-22.mjs — tucked-label（visually-hidden 第 2 份）主張腳本。
 *
 * 外殼從 _uc-claims-2026-11-21.mjs 複製。
 * 🔴 輸出最後一行 ASCII `REDS=,T1,T6,` 給負向控制讀（G-208）。DPR 1（啟動旗標，G-216）。
 * 🔴 注入樣式後讀 computed 前一律 noTrans（G-219③：.tl-btn 有 .1s transition）。
 * 🔴 只量例頁主體（排除 #xray：那一區刻意把標籤撐開；排除 #kit-pair-sec 右欄的 iconOnly:false 對照）。
 * 主張：
 *   T1  主體所有隱藏元素（圖示按鈕第二個 span、.tl-backlink__label、未聚焦的 skip link）：absolute、1×1、margin -1px、
 *       padding/border 0、overflow hidden、clip rect(1px…)、user-select none；🔴 而且 clip 全部來自同一條規則（CSS.getMatchedStylesForNode 的 styleSheetId＋range）
 *   T2  無障礙名稱：每顆可見的 .tl-btn--icon-only 名稱＝它第二個 span 的字（不是空、不是 title）；例頁「看到的與聽到的」右欄逐字一致；
 *       主體的 a／button 沒有任何 aria-label（地標 nav 的 aria-label、搜尋框 input 的 aria-label 原站同樣有，不在範圍）
 *   T3  反事實：拿掉 .tl-btn--icon-only（同一份 markup）⇒ 標籤寬 > 20、按鈕變寬（原站 B2：22→158）；#kit-pair-sec 左右兩顆 outerHTML 只差那個 class
 *   T4  目錄展開鈕：名稱各不相同且含章節名；點一下 ⇒ aria-expanded 翻轉、名稱不變、子目錄 display none、圖示轉 -90°；再點恢復
 *   T5  「儲存」：名稱「儲存」、描述「加入你的已儲存項目」（title 是描述不是名稱）
 *   T6  skip link：第一個 Tab 停點；聚焦前 1×1；聚焦後 static／inline、字 #36C、底線、outline 2px solid #36C；頁首被往下推（＝在文件流裡）
 *   T7  複製：選取引用清單第一條 ⇒ 不含「跳回引用處」；選取頁面工具列 ⇒ 有「閱讀」、不含「儲存」「工具」
 *   T8  只 :active（forcePseudoState、未聚焦）也還原（原站沒有 :active，_wh-orig E.activeOnly 1×1 —— 本份的差異）
 *   T9  點 skip link 後按 Tab ⇒ 焦點落在 #content 裡面（不是回到頁首）
 *   T10 forced-colors：圖示 background-color 不是 Canvas（mask 圖示沒消失）；圖示按鈕的透明框被畫成非透明（按鈕邊界看得到）；隱藏標籤仍 1×1
 *   T11 靜態：bundle CSS（去註解）裡 clip／clip-path／left:-9999／top:-9999／font-size:0／opacity:0 只出現在 tokens/hidden.css 那一條規則；clip 宣告恰好 1 處
 *   T12 不該隱藏的沒被隱藏：主體裡不在隱藏角色內、有字的元素，rect ≤ 2px 的數量 0
 *   T13 斷點：1280 窄版開關（目錄、搜尋圖示）display none、搜尋框看得到；1000 相反；兩種寬度都無水平溢出；390 也無溢出且隱藏標籤仍 1×1
 *   T14 元件：IconButton 沒 label／空 label／收 aria-label／ariaLabel／class／hidden／style／未知 icon 都 throw
 *   T16 position !important：注入權重較高、沒有 !important 的元件規則 `.tl-header .tl-btn > span { position: relative }` ⇒ 標籤仍 absolute 1×1（原站唯一的 !important）
 *   T15 X 光不外漏：#xray 外沒有任何隱藏角色寬 > 1；#xray 內每個寬 > 1
 * 🔴 數量一律寫例頁實數（G-219④／G-221）：1280 寬主體可見圖示按鈕 6（主選單、儲存、工具、3 顆目錄鈕）＋回連說明 3 ＝ 隱藏元素 9；
 *    shell 內圖示按鈕 5（主選單在頁首）；對照區 5 組；X 光 6 個。例頁改了這些數字就要跟著改。
 * 用法：node scripts/_tl-claims-2026-11-22.mjs [bundleDir]
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, readFileSync, readdirSync } from 'node:fs';
import http from 'node:http'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = process.argv[2] || 'tucked-label';
const BD = arg.includes('/') ? arg : path.join(ROOT, 'bundles', arg);
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = ms => new Promise(r => setTimeout(r, ms));
let nOk = 0, nBad = 0; const reds = [];
const claim = (id, ok, msg) => { console.log(`${ok ? '✓' : '✗'} ${id} ${msg}`); if (ok) nOk++; else { nBad++; reds.push(id); } };
const stripC = s => s.replace(/\/\*[\s\S]*?\*\//g, '');

/* ── T14 元件 ── */
{
  const api = createRequire(import.meta.url)(path.join(BD, 'components/components.bundle.js'));
  const must = [
    ['沒 label', () => api.IconButton({ icon: 'menu' })],
    ['空 label', () => api.IconButton({ icon: 'menu', label: '  ' })],
    ['aria-label', () => api.IconButton({ icon: 'menu', label: 'a', 'aria-label': 'b' })],
    ['ariaLabel', () => api.IconButton({ icon: 'menu', label: 'a', ariaLabel: 'b' })],
    ['class', () => api.IconButton({ icon: 'menu', label: 'a', class: 'x' })],
    ['hidden', () => api.IconButton({ icon: 'menu', label: 'a', hidden: true })],
    ['style', () => api.IconButton({ icon: 'menu', label: 'a', style: 'x' })],
    ['未知 icon', () => api.IconButton({ icon: 'nope', label: 'a' })],
  ];
  const leak = must.filter(([, f]) => { try { f(); return true; } catch { return false; } }).map(([n]) => n);
  let shape = false; try { const h = api.IconButton({ icon: 'menu', label: '主選單' }); shape = /<span class="tl-icon tl-icon--menu"><\/span><span>主選單<\/span>/.test(h) && /tl-btn--icon-only/.test(h) && !/aria-label/.test(h); } catch {}
  claim('T14', !leak.length && shape, leak.length ? '沒擋：' + leak.join('、') : `${must.length} 種壞參數全 throw；產出＝圖示 span＋標籤 span、無 aria-label`);
}
/* ── T11 靜態 ── */
{
  const css = [];
  const walk = d => { for (const f of readdirSync(path.join(BD, d), { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) walk(p); else if (f.name.endsWith('.css')) css.push(p); } };
  walk('.');
  const bad = []; let clipDecl = 0;
  for (const f of css) {
    const src = stripC(readFileSync(path.join(BD, f), 'utf8'));
    clipDecl += (src.match(/(^|[;{\s])clip\s*:/g) || []).length;
    for (const [, sel, body] of src.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const hit = /(^|[;\s])(clip|clip-path)\s*:|(left|top)\s*:\s*-\d{3,}|font-size\s*:\s*0(px)?\s*[;}]|opacity\s*:\s*0\s*[;}]/.test(body + ';');
      if (!hit) continue;
      const s = sel.trim().replace(/\s+/g, ' ');
      if (f === 'tokens/hidden.css' && s === '.tl-btn--icon-only > span + span, .tl-backlink > .tl-backlink__label, .tl-skip:not(:focus):not(:active)') continue;
      bad.push(`${f}: ${s.slice(0, 50)}`);
    }
  }
  claim('T11', !bad.length && clipDecl === 1 && css.length >= 5, bad.length ? '隱藏寫法出現在那條規則以外：' + bad.join('、') : `${css.length} 個 CSS：裁切／離屏／font-size:0／opacity:0 只在 hidden.css 那一條；clip 宣告 ${clipDecl} 處`);
}

const server = http.createServer((req, res) => {
  const p = path.join(BD, decodeURIComponent(req.url.split('?')[0]));
  try { const b = readFileSync(p); res.writeHead(200, { 'content-type': p.endsWith('.css') ? 'text/css' : p.endsWith('.js') ? 'text/javascript' : 'text/html; charset=utf-8' }); res.end(b); }
  catch { res.writeHead(404); res.end(); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const URL_KIT = `http://127.0.0.1:${server.address().port}/examples/ui-kit.html`;
const port = 9500 + Math.floor(Math.random() * 300);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-tl-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--force-device-scale-factor=1',
  '--headless=new', '--no-first-run', '--window-size=1280,900', '--hide-scrollbars'], { stdio: 'ignore' });
let closed = false;
const kill = () => { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} try { server.close(); } catch {} };
process.on('exit', kill);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { kill(); process.exit(1); });

let wsUrl;
for (let i = 0; i < 60 && !wsUrl; i++) { try { const l = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); wsUrl = l.find(x => x.type === 'page')?.webSocketDebuggerUrl; } catch {} if (!wsUrl) await sleep(250); }
if (!wsUrl) { console.log('✗ 啟動 Chrome 失敗'); console.log('REDS=,BOOT,'); process.exit(2); }
const sock = new WebSocket(wsUrl); await new Promise(r => sock.addEventListener('open', r));
let mid = 0; const pend = new Map();
sock.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const send = (method, params = {}) => new Promise(r => { const i = ++mid; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); setTimeout(() => { if (pend.has(i)) { pend.delete(i); r({ error: 'timeout ' + method }); } }, 20000); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || 'eval error'); return r.result?.result?.value; };
const LIGHT = [{ name: 'prefers-color-scheme', value: 'light' }];
await send('Page.enable'); await send('Runtime.enable'); await send('DOM.enable'); await send('CSS.enable'); await send('Accessibility.enable');
await send('Emulation.setFocusEmulationEnabled', { enabled: true });
await send('Emulation.setEmulatedMedia', { features: LIGHT });
const load = async () => { await send('Page.navigate', { url: URL_KIT }); await sleep(1200); };
await load();
const noTrans = on => ev(`(() => { let s = document.getElementById('__notrans'); if (${on}) { if (!s) { s = document.createElement('style'); s.id = '__notrans'; s.textContent = '*{transition:none!important}'; document.head.append(s); } } else if (s) s.remove(); return true; })()`);
const inject = (idn, css) => ev(`(() => { let s = document.getElementById(${JSON.stringify(idn)}); if (${JSON.stringify(css)} === '') { s && s.remove(); return true; } if (!s) { s = document.createElement('style'); s.id = ${JSON.stringify(idn)}; document.head.append(s); } s.textContent = ${JSON.stringify(css)}; return true; })()`);
const docRoot = async () => (await send('DOM.getDocument', { depth: -1 })).result.root.nodeId;
const nodesOf = async sel => (await send('DOM.querySelectorAll', { nodeId: await docRoot(), selector: sel })).result?.nodeIds || [];
const ax = async nid => { const t = await send('Accessibility.getPartialAXTree', { nodeId: nid, fetchRelatives: false }); const x = t.result?.nodes?.[0]; return { name: x?.name?.value ?? '', role: x?.role?.value ?? '', desc: (x?.properties || []).find(p => p.name === 'description')?.value?.value ?? x?.description?.value ?? '' }; };
// 主體＝排除 #xray 與對照區
const OUTSIDE = `e => !e.closest('#xray, #kit-pair-sec')`;
const HID_SEL = '.tl-btn--icon-only > span + span, .tl-backlink > .tl-backlink__label';
const MAIN_HID = `[...document.querySelectorAll(${JSON.stringify(HID_SEL)})].filter(${OUTSIDE})`;
await noTrans(true);
// 🔴 每條主張包 safe()：植入讓 DOM 形狀變了（例如沒有任何 icon-only）時，例外要變成那條紅，不能讓整支腳本崩掉沒印 REDS（負向控制 iconlabelon 第一輪就是這樣）
const safe = async (id, fn) => { try { await fn(); } catch (e) { claim(id, false, '腳本例外：' + String(e && e.message || e).slice(0, 160)); } };

/* ── T1 簽名＋同一條規則 ── */
await safe('T1', async () => {
  const r = await ev(`(() => { const L = ${MAIN_HID}.filter(e => getComputedStyle(e.closest('.tl-btn, .tl-backlink')).display !== 'none' && e.closest('.tl-btn, .tl-backlink').getClientRects().length); const bad = [];
    L.forEach((e, i) => e.setAttribute('data-t1', i));
    for (const e of L) { const c = getComputedStyle(e), b = e.getBoundingClientRect();
      const ok = c.position === 'absolute' && b.width === 1 && b.height === 1 && c.marginTop === '-1px' && c.marginLeft === '-1px' && c.paddingTop === '0px' && c.borderTopWidth === '0px'
        && c.overflow === 'hidden' && /^rect\\(1px,? 1px,? 1px,? 1px\\)$/.test(c.clip) && c.userSelect === 'none';
      if (!ok) bad.push(e.tagName + ' "' + e.textContent.slice(0, 12) + '" ' + [c.position, b.width + 'x' + b.height, c.marginTop, c.clip, c.userSelect].join('|')); }
    const sk = document.querySelector('.tl-skip'); sk.setAttribute('data-t1', 'skip'); const cs = getComputedStyle(sk), bs = sk.getBoundingClientRect();
    if (!(bs.width === 1 && bs.height === 1 && /^rect\\(1px/.test(cs.clip))) bad.push('skip ' + bs.width + 'x' + bs.height + ' ' + cs.clip);
    return { n: L.length, bad }; })()`);
  // clip 由哪條規則提供
  const srcs = new Set(); let unk = 0;
  for (const nid of await nodesOf('[data-t1]')) {
    const m = await send('CSS.getMatchedStylesForNode', { nodeId: nid });
    let hit = null;
    for (const rm of m.result?.matchedCSSRules || []) if ((rm.rule.style.cssProperties || []).some(p => p.name === 'clip' && p.value && !p.disabled)) hit = rm.rule;
    if (hit) srcs.add(hit.styleSheetId + '@' + JSON.stringify(hit.style.range?.startLine)); else unk++;
  }
  claim('T1', r.n === 9 && !r.bad.length && srcs.size === 1 && !unk, `主體隱藏元素 ${r.n} 個＋skip link` + (r.bad.length ? '；不符：' + r.bad.slice(0, 3).join('；') : '，簽名全一致（absolute 1×1、margin -1px、clip rect(1px…)、不可選取）') + `；clip 來源規則 ${srcs.size} 條${unk ? '、找不到來源 ' + unk : ''}`);
});
/* ── T2 名稱 ── */
await safe('T2', async () => {
  const btns = await nodesOf('.tl-btn--icon-only');
  const info = await ev(`[...document.querySelectorAll('.tl-btn--icon-only')].map(b => ({ out: (${OUTSIDE})(b), vis: getComputedStyle(b).display !== 'none' && b.getClientRects().length > 0, label: (b.querySelector(':scope > span + span') || {}).textContent || '', title: b.getAttribute('title') }))`);
  const bad = []; const names = [];
  for (let i = 0; i < btns.length; i++) { if (!info[i].out || !info[i].vis) continue; const a = await ax(btns[i]); names.push(a.name);
    if (!a.name || a.name.trim() !== info[i].label.trim() || (info[i].title && a.name === info[i].title)) bad.push(`「${info[i].label}」→「${a.name}」`); }
  // 只管控制項（a／button）：地標 <nav aria-label> 原站也這樣用（mw-panel-toc「Contents」、「Site」…），不在本主張範圍
  const aria = await ev(`[...document.querySelectorAll('a[aria-label], button[aria-label], [role=button][aria-label]')].filter(${OUTSIDE}).map(e => e.outerHTML.slice(0, 60))`);
  // 例頁表格：第一個 icon-only 列「主選單」等，比對可見按鈕的名稱集合
  const table = await ev(`[...document.querySelectorAll('#kit-heard tbody td:nth-child(3)')].map(td => td.textContent)`);
  const tblBtnNames = table.map(t => t.replace(/（描述：.*）$/, '')).filter(t => names.includes(t));
  claim('T2', names.length === 6 && !bad.length && !aria.length && tblBtnNames.length === names.length, `可見圖示按鈕 ${names.length} 顆，名稱＝標籤 span 的字` + (bad.length ? '；不符：' + bad.join('、') : '') + `；控制項 aria-label ${aria.length} 處${aria.length ? '：' + aria.join('、') : ''}；表格右欄對上 ${tblBtnNames.length}/${names.length}`);
});
/* ── T3 拿掉修飾類 ── */
await safe('T3', async () => {
  const r = await ev(`(async () => { const out = []; for (const b of [...document.querySelectorAll('.tl-btn--icon-only')].filter(${OUTSIDE}).filter(b => b.getClientRects().length && getComputedStyle(b).display !== 'none')) {
      const l = b.querySelector(':scope > span + span'); const w0 = b.offsetWidth; b.classList.remove('tl-btn--icon-only'); await new Promise(r => requestAnimationFrame(r));
      const lw = l.offsetWidth, w1 = b.offsetWidth; /* offsetWidth：收合的目錄鈕轉了 -90°，getBoundingClientRect 的寬是轉後的 */ b.classList.add('tl-btn--icon-only'); out.push({ t: l.textContent, lw: Math.round(lw), w0: Math.round(w0), w1: Math.round(w1) }); }
    const pairs = [...document.querySelectorAll('#kit-pair-sec .kit-pair li')].map(li => { const [a, b] = li.querySelectorAll('.tl-btn'); return a && b && a.outerHTML.replace(' tl-btn--icon-only', '') === b.outerHTML && a.classList.contains('tl-btn--icon-only') && !b.classList.contains('tl-btn--icon-only'); });
    return { out, pairs }; })()`);
  const ok = r.out.length === 6 && r.out.every(x => x.lw > 20 && x.w1 > x.w0 + 20) && r.pairs.length === 5 && r.pairs.every(Boolean);
  claim('T3', ok, `拿掉修飾類：${r.out.slice(0, 4).map(x => `「${x.t}」${x.w0}→${x.w1}`).join('、')}…（${r.out.length} 顆）；對照區 ${r.pairs.filter(Boolean).length}/${r.pairs.length} 組 markup 只差那個 class`);
});
/* ── T4 目錄展開鈕 ── */
await safe('T4', async () => {
  const tg = await nodesOf('.tl-shell .tl-toc .tl-toc-toggle');
  const names = []; for (const n of tg) names.push((await ax(n)).name);
  const st = () => ev(`(() => { const b = document.querySelector('.tl-shell .tl-toc .tl-toc-toggle'); const ul = document.getElementById(b.getAttribute('aria-controls')); const m = new DOMMatrix(getComputedStyle(b).transform);
    return { exp: b.getAttribute('aria-expanded'), disp: getComputedStyle(ul).display, deg: Math.round(Math.atan2(m.b, m.a) * 180 / Math.PI), label: b.querySelector(':scope > span + span').textContent }; })()`);
  const a = await st(); await ev(`(document.querySelector('.tl-shell .tl-toc .tl-toc-toggle').click(), true)`); await sleep(50);
  const b = await st(); const nb = (await ax(tg[0])).name;
  await ev(`(document.querySelector('.tl-shell .tl-toc .tl-toc-toggle').click(), true)`); await sleep(50); const c = await st();
  const ok = names.length === 3 && new Set(names).size === names.length && names.every(n => /^切換「.+」子章節$/.test(n)) && a.exp === 'true' && a.disp !== 'none' && a.deg === 0
    && b.exp === 'false' && b.disp === 'none' && b.deg === -90 && nb === names[0] && c.exp === 'true' && c.deg === 0;
  claim('T4', ok, `名稱 ${names.join('／')}；點前 ${JSON.stringify(a)}；點後 ${JSON.stringify(b)}（名稱「${nb}」）；再點 ${c.exp}/${c.deg}°`);
});
/* ── T5 儲存：名稱 vs 描述 ── */
await safe('T5', async () => {
  const [n] = await nodesOf('.tl-shell .tl-save'); const a = n ? await ax(n) : {};
  claim('T5', a.name === '儲存' && a.desc === '加入你的已儲存項目', `名稱「${a.name}」描述「${a.desc}」`);
});
/* ── T7 複製 ── */
await safe('T7', async () => {
  const r = await ev(`(() => { const s = getSelection(); const pick = el => { s.removeAllRanges(); const rg = document.createRange(); rg.selectNodeContents(el); s.addRange(rg); const t = s.toString(); s.removeAllRanges(); return t; };
    return { ref: pick(document.querySelector('.tl-shell .tl-refs li')), bar: pick(document.querySelector('.tl-shell .tl-pagebar')) }; })()`);
  claim('T7', /Bringhurst/.test(r.ref) && !/跳回引用處/.test(r.ref) && /閱讀/.test(r.bar) && !/儲存|工具/.test(r.bar), `選取引用第一條 → ${JSON.stringify(r.ref.trim().slice(0, 40))}；選取頁面工具列 → ${JSON.stringify(r.bar.trim())}`);
});
/* ── T6 skip link ── */
await safe('T6', async () => {
  const before = await ev(`(() => { const a = document.querySelector('.tl-skip'); const b = a.getBoundingClientRect(); return { w: b.width, h: b.height, head: document.querySelector('.tl-header').getBoundingClientRect().top }; })()`);
  await ev(`(document.activeElement && document.activeElement.blur(), window.scrollTo(0,0), true)`);
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  await sleep(150);
  const after = await ev(`(() => { const a = document.querySelector('.tl-skip'); const c = getComputedStyle(a); const b = a.getBoundingClientRect(); return { first: document.activeElement === a, w: Math.round(b.width), h: Math.round(b.height), pos: c.position, disp: c.display, fg: c.color, deco: c.textDecorationLine, ol: c.outlineStyle + ' ' + c.outlineWidth + ' ' + c.outlineColor, bg: c.backgroundColor, head: document.querySelector('.tl-header').getBoundingClientRect().top }; })()`);
  const ok = before.w === 1 && before.h === 1 && after.first && after.w > 20 && after.pos === 'static' && after.disp === 'inline' && after.fg === 'rgb(51, 102, 204)' && after.deco === 'underline'
    && after.ol === 'solid 2px rgb(51, 102, 204)' && after.bg === 'rgba(0, 0, 0, 0)' && after.head - before.head >= 16;
  claim('T6', ok, `聚焦前 ${before.w}×${before.h}；第一個 Tab 停點=${after.first}；聚焦後 ${after.w}×${after.h} ${after.pos}/${after.disp} 字 ${after.fg} ${after.deco} outline ${after.ol} 底 ${after.bg}；頁首 ${before.head}→${after.head}`);
  await ev(`(document.activeElement.blur(), true)`);
});
/* ── T8 :active ── */
await safe('T8', async () => {
  const [n] = await nodesOf('.tl-skip');
  await send('CSS.forcePseudoState', { nodeId: n, forcedPseudoClasses: ['active'] });
  const r = await ev(`(() => { const a = document.querySelector('.tl-skip'); const b = a.getBoundingClientRect(); return { w: Math.round(b.width), h: Math.round(b.height), focused: document.activeElement === a }; })()`);
  await send('CSS.forcePseudoState', { nodeId: n, forcedPseudoClasses: [] });
  claim('T8', !r.focused && r.w > 20 && r.h > 10, `只 :active（未聚焦=${!r.focused}）：${r.w}×${r.h}`);
});
/* ── T9 點 skip 後 Tab ── */
await safe('T9', async () => {
  await ev(`(() => { const a = document.querySelector('.tl-skip'); a.focus(); a.click(); return true; })()`); await sleep(200);
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  await sleep(150);
  const r = await ev(`(() => { const el = document.activeElement; return { inside: !!el.closest('#content'), tag: el.tagName.toLowerCase(), txt: (el.textContent || '').trim().slice(0, 20), hash: location.hash }; })()`);
  claim('T9', r.inside, `點 skip（hash ${r.hash}）再按 Tab → ${r.tag}「${r.txt}」${r.inside ? '在' : '不在'} #content 裡`);
  await ev(`(document.activeElement.blur(), history.replaceState(null, '', location.pathname), window.scrollTo(0,0), true)`);
});
/* ── T10 forced-colors ── */
await safe('T10', async () => {
  await send('Emulation.setEmulatedMedia', { features: [...LIGHT, { name: 'forced-colors', value: 'active' }] }); await sleep(300);
  const r = await ev(`(() => { const canvas = (() => { const d = document.createElement('div'); d.style.cssText = 'background:Canvas;color:CanvasText'; document.body.append(d); const v = getComputedStyle(d).backgroundColor; d.remove(); return v; })();
    const L = [...document.querySelectorAll('.tl-shell .tl-btn--icon-only')].filter(b => b.getClientRects().length && getComputedStyle(b).display !== 'none');
    const icons = L.map(b => getComputedStyle(b.querySelector('.tl-icon')).backgroundColor); const borders = L.map(b => getComputedStyle(b).borderTopWidth === '1px' ? getComputedStyle(b).borderTopColor : 'rgba(0, 0, 0, 0) /*無框*/');
    const hid = ${MAIN_HID}.filter(e => e.closest('.tl-btn, .tl-backlink').getClientRects().length && getComputedStyle(e.closest('.tl-btn, .tl-backlink')).display !== 'none').filter(e => { const b = e.getBoundingClientRect(); return !(b.width === 1 && b.height === 1); }).length;
    return { mq: matchMedia('(forced-colors: active)').matches, canvas, n: L.length, iconBad: icons.filter(c => c === canvas || /rgba\\(0, 0, 0, 0\\)/.test(c)).length, icon0: icons[0], borderTransparent: borders.filter(c => /rgba\\(0, 0, 0, 0\\)/.test(c)).length, border0: borders[0], hid }; })()`);
  await send('Emulation.setEmulatedMedia', { features: LIGHT }); await sleep(200);
  claim('T10', r.mq && r.n === 5 && !r.iconBad && !r.borderTransparent && !r.hid, `forced=${r.mq}；Canvas=${r.canvas}；圖示填色 ${r.icon0}（等於 Canvas／透明的 ${r.iconBad}/${r.n}）；按鈕框 ${r.border0}（仍透明 ${r.borderTransparent}/${r.n}）；隱藏標籤非 1×1 ${r.hid}`);
});
/* ── T12 不該隱藏的沒被隱藏 ── */
await safe('T12', async () => {
  const r = await ev(`(() => { const bad = []; for (const el of document.body.querySelectorAll('*')) { if (el.closest('script, style, #xray, .tl-skip') || el.matches(${JSON.stringify(HID_SEL)}) || el.closest(${JSON.stringify(HID_SEL)})) continue;
      if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue; const cs = getComputedStyle(el); if (cs.display === 'none' || !el.getClientRects().length) continue; const b = el.getBoundingClientRect(); if (b.width <= 2 || b.height <= 2) bad.push(el.tagName + ' "' + el.textContent.trim().slice(0, 16) + '"'); }
    return bad; })()`);
  claim('T12', !r.length, r.length ? `不在隱藏角色內卻縮成 ≤ 2px：${r.slice(0, 4).join('、')}` : '不在隱藏角色內、有字、有在排版的元素沒有任何一個 ≤ 2px');
});
/* ── T16 position !important ── */
await safe('T16', async () => {
  await inject('__t16', 'html body .tl-header .tl-btn > span { position: relative; }');
  const r = await ev(`(() => { const e = document.querySelector('.tl-header .tl-btn--icon-only > span + span'); const b = e.getBoundingClientRect(); return { p: getComputedStyle(e).position, w: b.width, h: b.height }; })()`);
  await inject('__t16', '');
  claim('T16', r.p === 'absolute' && r.w === 1 && r.h === 1, `注入權重 (0,2,3) 的 position:relative（無 !important）後：${r.p} ${r.w}×${r.h}`);
});
/* ── T15 X 光不外漏 ── */
await safe('T15', async () => {
  const r = await ev(`(() => ({ out: ${MAIN_HID}.filter(e => e.getBoundingClientRect().width > 1).length, inn: [...document.querySelectorAll('#xray .tl-btn--icon-only > span + span, #xray .tl-backlink__label')].filter(e => e.closest('.tl-btn, .tl-backlink').getClientRects().length && getComputedStyle(e.closest('.tl-btn, .tl-backlink')).display !== 'none').map(e => Math.round(e.getBoundingClientRect().width)) }))()`);
  claim('T15', r.out === 0 && r.inn.length === 6 && r.inn.every(w => w > 1), `#xray 外寬 > 1 的隱藏標籤：${r.out}；#xray 內寬 ${r.inn.join('/')}`);
});
/* ── T13 斷點 ── */
await safe('T13', async () => {
  const probe = `(() => { const d = s => { const e = document.querySelector(s); return e ? getComputedStyle(e).display : 'missing'; };
    const hid = ${MAIN_HID}.filter(e => e.closest('.tl-btn, .tl-backlink').getClientRects().length && getComputedStyle(e.closest('.tl-btn, .tl-backlink')).display !== 'none').filter(e => { const b = e.getBoundingClientRect(); return !(b.width === 1 && b.height === 1); }).length;
    return { vw: innerWidth, tocOpen: d('.tl-shell .tl-toc-open'), searchToggle: d('.tl-search-toggle'), search: d('.tl-search'), sideToc: d('.tl-shell > .tl-toc'), ov: document.documentElement.scrollWidth - innerWidth, hid }; })()`;
  const w1280 = await ev(probe);
  const at = async w => { await send('Emulation.setDeviceMetricsOverride', { width: w, height: 900, deviceScaleFactor: 1, mobile: w < 500 }); await sleep(400); return ev(probe); };
  const w1000 = await at(1000); const w390 = await at(390);
  await send('Emulation.clearDeviceMetricsOverride'); await sleep(200);
  const ok = w1280.tocOpen === 'none' && w1280.searchToggle === 'none' && w1280.search === 'flex' && w1280.sideToc === 'block'
    && /^(inline-)?flex$/.test(w1000.tocOpen) && /^(inline-)?flex$/.test(w1000.searchToggle) && w1000.search === 'none' && w1000.sideToc === 'none'
    && [w1280, w1000, w390].every(x => x.ov <= 0 && x.hid === 0);
  claim('T13', ok, [w1280, w1000, w390].map(x => `${x.vw}：目錄開關 ${x.tocOpen}／搜尋圖示 ${x.searchToggle}／搜尋框 ${x.search}／側欄 ${x.sideToc}／溢出 ${x.ov}／非 1×1 ${x.hid}`).join('；'));
});
console.log(`\n主張 ${nOk}/${nOk + nBad}`);
console.log(`REDS=,${reds.join(',')}${reds.length ? ',' : ''}`);
process.exit(nBad ? 1 : 0);
