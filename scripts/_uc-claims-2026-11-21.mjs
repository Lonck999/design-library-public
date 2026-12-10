#!/usr/bin/env node
/* _uc-claims-2026-11-21.mjs — unseen-cue（visually-hidden 第 1 份）主張腳本。
 *
 * 外殼從 _ti-claims-2026-11-20.mjs 複製。
 * 🔴 輸出最後一行 ASCII `REDS=,U1,U6,` 給負向控制讀（G-208）。DPR 1（啟動旗標，G-216）。
 * 🔴 注入樣式後讀 computed 前一律 noTrans（G-219③；本份沒有 transition，但規則照做）。
 * 🔴 只量例頁主體（排除 #xray：那一區刻意把 .uc-vh 撐開）。
 * 主張：
 *   U1  主體所有 .uc-vh：absolute、rect 1×1、margin/padding/border 0、overflow hidden、clip rect(0…)、clip-path inset(50%)、nowrap、user-select none
 *   U2  .uc-vh 的 ::before／::after content 都是 " "；skip link（.uc-vh-focusable）沒有前後空白
 *   U3  nowrap 反事實：同一段隱藏尾巴，nowrap 時文字 1 行；注入 white-space:normal 後 > 1 行（＝nowrap 這行有作用）
 *   U4  !important：注入更重但沒有 !important 的元件規則（position:static／width:auto）⇒ 仍 1×1
 *   U5  無障礙名稱：3 顆範例連結名稱互不相同、各＝可見字＋空白＋隱藏尾巴；側欄 nav 名稱「本區頁面」；搜尋框「搜尋設計系統」；
 *       頁尾有 heading「支援連結」；與例頁「看到的與聽到的」表格的右欄逐字一致
 *   U6  複製：選取範例工具列 → toString() 不含隱藏尾巴
 *   U7  skip link：頁面第一個 Tab 停點；聚焦前 1×1；聚焦後寬＝視窗寬、高 40、底 #FFDD00、字 #0B0C0C、outline 3px solid；頁首被往下推 40px
 *   U8  只 :active（forcePseudoState）也還原成同一條
 *   U9  點 skip link ⇒ activeElement＝main#main、outline-style none
 *   U10 live region：3 個空的 assertive；按複製 ⇒ 該框的 live 文字「已複製程式碼」、按鈕字「已複製」，其他兩框仍空
 *   U11 forced-colors：.uc-vh 仍 1×1 且被裁；🔴 G-218①「不該出現的」：服務選單非目前項 border-bottom 0（沒有 transparent 邊框可被系統色畫出來）
 *   U12 🔴 不該隱藏的沒被隱藏：主體裡不在 .uc-vh 內、自己有字的元素，rect ≤ 2px 的數量 0（skip link 除外）
 *   U13 反事實（紅線 1 的依據）：把一個隱藏尾巴改 display:none ⇒ 那顆連結的名稱只剩可見字；改 opacity:0（拿掉裁切）⇒ 連結變寬（仍佔版面）
 *   U14 X 光不外漏：#xray 外沒有任何 .uc-vh 寬 > 1；#xray 內每個 .uc-vh 寬 > 1（例頁專用規則有作用）
 *   U15 390 寬：skip 還原寬＝390、.uc-vh 仍 1×1、無水平溢出；1280 無水平溢出
 *   U16 元件：Example 不給 name throw；ContextLink 收 class／hidden／style throw；隱藏字空字串 throw（live 除外）
 *   U17 靜態：bundle CSS（去註解）裡 clip／clip-path／left:-9999／font-size:0／opacity:0 只出現在 tokens/hidden.css 的兩支工具類
 * 用法：node scripts/_uc-claims-2026-11-21.mjs [bundleDir]
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, readFileSync, readdirSync } from 'node:fs';
import http from 'node:http'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = process.argv[2] || 'unseen-cue';
const BD = arg.includes('/') ? arg : path.join(ROOT, 'bundles', arg);
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = ms => new Promise(r => setTimeout(r, ms));
let nOk = 0, nBad = 0; const reds = [];
const claim = (id, ok, msg) => { console.log(`${ok ? '✓' : '✗'} ${id} ${msg}`); if (ok) nOk++; else { nBad++; reds.push(id); } };
const stripC = s => s.replace(/\/\*[\s\S]*?\*\//g, '');

/* ── U16 元件 ── */
{
  const api = createRequire(import.meta.url)(path.join(BD, 'components/components.bundle.js'));
  const must = [
    ['Example 無 name', () => api.Example({})],
    ['ContextLink class', () => api.ContextLink({ text: 'a', context: 'b', class: 'x' })],
    ['ContextLink hidden', () => api.ContextLink({ text: 'a', context: 'b', hidden: true })],
    ['SubNav style', () => api.SubNav({ style: 'x' })],
    ['ContextLink 空 context', () => api.ContextLink({ text: 'a', context: '   ' })],
    ['SubNav 空 heading', () => api.SubNav({ heading: ' ' })],
  ];
  const leak = must.filter(([, f]) => { try { f(); return true; } catch { return false; } }).map(([n]) => n);
  let liveOk = false; try { liveOk = /aria-live="assertive"><\/span>/.test(api.Example({ name: 'x' })); } catch {}
  claim('U16', !leak.length && liveOk, leak.length ? '沒擋：' + leak.join('、') : '6 種壞參數全 throw；Example 內空的 live region 照產');
}
/* ── U17 靜態 ── */
{
  const css = [];
  const walk = d => { for (const f of readdirSync(path.join(BD, d), { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) walk(p); else if (f.name.endsWith('.css')) css.push(p); } };
  walk('.');
  const bad = [];
  for (const f of css) {
    const src = stripC(readFileSync(path.join(BD, f), 'utf8'));
    const rules = [...src.matchAll(/([^{}]+)\{([^{}]*)\}/g)];
    for (const [, sel, body] of rules) {
      const hit = /(^|[;\s])(clip|clip-path)\s*:|left\s*:\s*-\d{3,}|font-size\s*:\s*0(px)?\s*[;}]|opacity\s*:\s*0\s*[;}]/.test(body + ';');
      if (!hit) continue;
      const s = sel.trim();
      if (f === 'tokens/hidden.css' && /^\.uc-vh$|^\.uc-vh-focusable:not\(:active\):not\(:focus\)$/.test(s)) continue;
      bad.push(`${f}: ${s.slice(0, 50)}`);
    }
  }
  claim('U17', !bad.length && css.length >= 4, bad.length ? '隱藏寫法出現在工具類以外：' + bad.join('、') : `${css.length} 個 CSS：clip／clip-path／離屏／font-size:0／opacity:0 只在兩支工具類`);
}

const server = http.createServer((req, res) => {
  const p = path.join(BD, decodeURIComponent(req.url.split('?')[0]));
  try { const b = readFileSync(p); res.writeHead(200, { 'content-type': p.endsWith('.css') ? 'text/css' : p.endsWith('.js') ? 'text/javascript' : 'text/html; charset=utf-8' }); res.end(b); }
  catch { res.writeHead(404); res.end(); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const URL_KIT = `http://127.0.0.1:${server.address().port}/examples/ui-kit.html`;
const port = 9500 + Math.floor(Math.random() * 300);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-uc-'));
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
const nodeOf = async sel => { const doc = await send('DOM.getDocument', { depth: -1 }); return (await send('DOM.querySelector', { nodeId: doc.result.root.nodeId, selector: sel })).result?.nodeId; };
const axName = async sel => { const n = await nodeOf(sel); if (!n) return null; const t = await send('Accessibility.getPartialAXTree', { nodeId: n, fetchRelatives: false }); const x = t.result?.nodes?.[0]; return { name: x?.name?.value ?? '', role: x?.role?.value ?? '' }; };
const MAIN_VH = `[...document.querySelectorAll('.uc-vh')].filter(e => !e.closest('#xray'))`;
await noTrans(true);

/* ── U1 ── */
{
  const r = await ev(`(() => { const bad = []; const L = ${MAIN_VH};
    for (const e of L) { const c = getComputedStyle(e), b = e.getBoundingClientRect();
      const ok = c.position === 'absolute' && b.width === 1 && b.height === 1 && c.marginTop === '0px' && c.marginLeft === '0px' && c.paddingTop === '0px' && c.paddingLeft === '0px' && c.borderTopWidth === '0px'
        && c.overflow === 'hidden' && /^rect\\(0px,? 0px,? 0px,? 0px\\)$/.test(c.clip) && c.clipPath === 'inset(50%)' && c.whiteSpace === 'nowrap' && c.userSelect === 'none';
      if (!ok) bad.push(e.tagName + ' "' + e.textContent.slice(0, 12) + '" ' + [c.position, b.width + 'x' + b.height, c.clip, c.clipPath, c.whiteSpace, c.userSelect].join('|')); }
    return { n: L.length, bad }; })()`);
  claim('U1', r.n >= 8 && !r.bad.length, `主體 .uc-vh ${r.n} 個` + (r.bad.length ? '；不符：' + r.bad.slice(0, 3).join('；') : '，簽名全一致（absolute 1×1、0 邊距、clip＋clip-path、nowrap、不可選取）'));
}
/* ── U2 ── */
{
  const r = await ev(`(() => { const L = ${MAIN_VH}; const bad = L.filter(e => getComputedStyle(e, '::before').content !== '" "' || getComputedStyle(e, '::after').content !== '" "').length;
    const sk = document.querySelector('.uc-skip'); return { n: L.length, bad, skB: getComputedStyle(sk, '::before').content, skA: getComputedStyle(sk, '::after').content }; })()`);
  claim('U2', !r.bad && /^(none|normal)$/.test(r.skB) && /^(none|normal)$/.test(r.skA), `.uc-vh 前後空白 ${r.n - r.bad}/${r.n}；skip link ::before=${r.skB} ::after=${r.skA}`);
}
/* ── U3 nowrap 反事實 ── */
{
  const lines = `(() => { const e = document.querySelector('#ex-2-1 .uc-example__toolbar .uc-vh'); const t = [...e.childNodes].find(n => n.nodeType === 3); const rg = document.createRange(); rg.selectNodeContents(t); return new Set([...rg.getClientRects()].map(r => Math.round(r.top))).size; })()`;
  const a = await ev(lines);
  await inject('__u3', 'html body .uc-vh { white-space: normal !important; }');
  const b = await ev(lines);
  await inject('__u3', '');
  claim('U3', a === 1 && b > 1, `隱藏尾巴「：三分之二欄加三分之一欄」nowrap ${a} 行；改 normal 後 ${b} 行`);
}
/* ── U4 !important ── */
{
  await inject('__u4', '.uc-example .uc-example__toolbar a.uc-link span.uc-vh { position: static; width: auto; height: auto; clip: auto; clip-path: none; overflow: visible; }');
  const r = await ev(`(() => { const e = document.querySelector('#ex-2-1 .uc-example__toolbar .uc-vh'); const b = e.getBoundingClientRect(); return { p: getComputedStyle(e).position, w: b.width, h: b.height }; })()`);
  await inject('__u4', '');
  claim('U4', r.p === 'absolute' && r.w === 1 && r.h === 1, `注入權重 (0,4,2) 的元件規則（無 !important）後：${r.p} ${r.w}×${r.h}`);
}
/* ── U5 無障礙名稱 ── */
{
  const ex = [];
  for (const id of ['ex-2-1', 'ex-1-1', 'ex-3-1']) ex.push(await axName(`#${id} .uc-example__toolbar a`));
  const vis = await ev(`[...document.querySelectorAll('.uc-split .uc-example__toolbar a')].map(a => a.firstChild.textContent)`);
  const tails = await ev(`[...document.querySelectorAll('.uc-split .uc-example__toolbar a .uc-vh')].map(e => e.textContent)`);
  const norm = s => s.replace(/\s+/g, ' ').trim();
  const exOk = ex.every((x, i) => x && x.role === 'link' && norm(x.name) === norm(vis[i] + ' ' + tails[i])) && new Set(ex.map(x => x.name)).size === 3;
  const nav = await axName('.uc-split .uc-subnav'); const search = await axName('#uc-search-input');
  const foot = await ev(`(() => { const h = document.querySelector('body > .uc-footer h2'); return h ? h.textContent : null; })()`);
  const footAx = await axName('body > .uc-footer h2');
  const table = await ev(`[...document.querySelectorAll('#kit-heard tbody tr td:nth-child(3)')].map(td => td.textContent)`);
  // ⚠ 名稱前後會帶 ::before／::after 補的空白（第一輪 U5 紅就是 " 本區頁面 "）⇒ 一律 norm 後比
  const want = [norm('略過導覽，跳到主要內容'), norm(ex.map(x => norm(x.name)).join(' ／ ')), norm(nav?.name ?? ''), norm(footAx?.name ?? ''), norm(search?.name ?? '')];
  const tableOk = table.length === 6 && want.every((w, i) => norm(table[i]) === w);
  const ok = exOk && want[2] === '本區頁面' && want[4] === '搜尋設計系統' && footAx?.role === 'heading' && want[3] === '支援連結' && tableOk;
  claim('U5', ok, `範例連結名稱 ${ex.map(x => JSON.stringify(x?.name)).join('、')}；nav「${nav?.name}」；搜尋框「${search?.name}」；頁尾 ${footAx?.role}「${footAx?.name}」；例頁表格右欄 ${tableOk ? '逐字一致' : '不一致：' + JSON.stringify(table.slice(0, 5))}`);
}
/* ── U6 複製 ── */
{
  const r = await ev(`(() => { const host = document.querySelector('#ex-1-1 .uc-example__toolbar'); const s = getSelection(); s.removeAllRanges(); const rg = document.createRange(); rg.selectNodeContents(host); s.addRange(rg); const t = s.toString(); s.removeAllRanges(); return t; })()`);
  claim('U6', /另開新分頁檢視範例/.test(r) && !/二分之一欄/.test(r), `選取工具列 → ${JSON.stringify(r.trim())}`);
}
/* ── U7 skip link ── */
{
  const before = await ev(`(() => { const a = document.querySelector('.uc-skip'); const b = a.getBoundingClientRect(); return { w: b.width, h: b.height, head: document.querySelector('body > .uc-header').getBoundingClientRect().top }; })()`);
  await ev(`(document.activeElement && document.activeElement.blur(), window.scrollTo(0,0), true)`);
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  await sleep(150);
  const after = await ev(`(() => { const a = document.querySelector('.uc-skip'); const c = getComputedStyle(a); const b = a.getBoundingClientRect(); return { first: document.activeElement === a, w: b.width, h: b.height, vw: innerWidth, bg: c.backgroundColor, fg: c.color, ol: c.outlineStyle + ' ' + c.outlineWidth + ' ' + c.outlineColor, head: document.querySelector('body > .uc-header').getBoundingClientRect().top }; })()`);
  const ok = before.w === 1 && before.h === 1 && after.first && after.w === after.vw && after.h === 40 && after.bg === 'rgb(255, 221, 0)' && after.fg === 'rgb(11, 12, 12)' && after.ol === 'solid 3px rgb(255, 221, 0)' && after.head - before.head === 40;
  claim('U7', ok, `聚焦前 ${before.w}×${before.h}；第一個 Tab 停點=${after.first}；聚焦後 ${after.w}×${after.h}（視窗 ${after.vw}）底 ${after.bg} 字 ${after.fg} outline ${after.ol}；頁首 ${before.head}→${after.head}`);
  await ev(`(document.activeElement.blur(), true)`);
}
/* ── U8 :active ── */
{
  const n = await nodeOf('.uc-skip');
  await send('CSS.forcePseudoState', { nodeId: n, forcedPseudoClasses: ['active'] });
  const r = await ev(`(() => { const a = document.querySelector('.uc-skip'); const b = a.getBoundingClientRect(); return { w: b.width, h: b.height, focused: document.activeElement === a, bg: getComputedStyle(a).backgroundColor }; })()`);
  await send('CSS.forcePseudoState', { nodeId: n, forcedPseudoClasses: [] });
  claim('U8', !r.focused && r.w > 100 && r.h === 40 && r.bg === 'rgb(255, 221, 0)', `只 :active（未聚焦=${!r.focused}）：${r.w}×${r.h} 底 ${r.bg}`);
}
/* ── U9 點 skip ── */
{
  const r = await ev(`(async () => { const a = document.querySelector('.uc-skip'); a.focus(); a.click(); await new Promise(r => setTimeout(r, 200)); const el = document.activeElement; return { tag: el.tagName.toLowerCase(), id: el.id, ol: getComputedStyle(el).outlineStyle, hash: location.hash }; })()`);
  claim('U9', r.tag === 'main' && r.id === 'main' && r.ol === 'none', `點下後 activeElement=${r.tag}#${r.id} outline-style=${r.ol} hash=${r.hash}`);
  await ev(`(document.activeElement.blur(), history.replaceState(null, '', location.pathname), window.scrollTo(0,0), true)`);
}
/* ── U10 live region ── */
{
  const before = await ev(`[...document.querySelectorAll('.uc-split .uc-vh[aria-live]')].map(e => e.getAttribute('aria-live') + ':' + e.textContent)`);
  await ev(`(document.querySelector('#ex-1-1 [data-uc-copy]').click(), true)`); await sleep(150);
  const after = await ev(`(() => ({ lives: [...document.querySelectorAll('.uc-split .uc-vh[aria-live]')].map(e => e.textContent), btn: document.querySelector('#ex-1-1 [data-uc-copy]').textContent }))()`);
  const ok = before.length === 3 && before.every(x => x === 'assertive:') && after.lives[1] === '已複製程式碼' && after.lives[0] === '' && after.lives[2] === '' && after.btn === '已複製';
  claim('U10', ok, `按前 ${JSON.stringify(before)}；按第 2 框後 ${JSON.stringify(after)}`);
  await load(); await noTrans(true);
}
/* ── U11 forced-colors ── */
{
  await send('Emulation.setEmulatedMedia', { features: [...LIGHT, { name: 'forced-colors', value: 'active' }] }); await sleep(300);
  const r = await ev(`(() => { const L = ${MAIN_VH}; const bad = L.filter(e => { const b = e.getBoundingClientRect(); return !(b.width === 1 && b.height === 1 && getComputedStyle(e).clipPath === 'inset(50%)'); }).length;
    const li = [...document.querySelectorAll('.uc-servicenav li')]; const nonCur = li.filter(x => !x.hasAttribute('aria-current')).map(x => getComputedStyle(x).borderBottomWidth);
    return { mq: matchMedia('(forced-colors: active)').matches, n: L.length, bad, nonCur, cur: getComputedStyle(li.find(x => x.hasAttribute('aria-current'))).borderBottomWidth }; })()`);
  await send('Emulation.setEmulatedMedia', { features: LIGHT }); await sleep(200);
  claim('U11', r.mq && !r.bad && r.nonCur.length >= 3 && r.nonCur.every(w => w === '0px') && r.cur === '5px', `forced=${r.mq}；.uc-vh 仍 1×1 裁切 ${r.n - r.bad}/${r.n}；服務選單非目前項底框 ${r.nonCur.join('/')}（不該有）、目前項 ${r.cur}`);
}
/* ── U12 不該隱藏的沒被隱藏 ── */
{
  const r = await ev(`(() => { const bad = []; for (const el of document.querySelectorAll('body *')) { if (el.closest('.uc-vh, .uc-skip, script, style, #xray')) continue;
      if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue; const b = el.getBoundingClientRect(); if (b.width <= 2 || b.height <= 2) bad.push(el.tagName + ' "' + el.textContent.trim().slice(0, 16) + '"'); }
    return bad; })()`);
  claim('U12', !r.length, r.length ? `不在 .uc-vh 卻縮成 ≤ 2px：${r.slice(0, 4).join('、')}` : '主體裡不在 .uc-vh 內、有字的元素沒有任何一個 ≤ 2px');
}
/* ── U13 反事實：display:none／opacity:0 ── */
{
  const sel = '#ex-3-1 .uc-example__toolbar a';
  const base = await axName(sel); const w0 = await ev(`document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect().width`);
  await inject('__u13', `html body ${sel} .uc-vh { display: none !important; }`); await sleep(50);
  const none = await axName(sel);
  await inject('__u13', `html body ${sel} .uc-vh { position: static !important; width: auto !important; height: auto !important; clip: auto !important; clip-path: none !important; overflow: visible !important; opacity: 0; }`); await sleep(50);
  const op = await axName(sel); const w1 = await ev(`document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect().width`);
  await inject('__u13', '');
  const ok = /四分之三/.test(base.name) && !/四分之三/.test(none.name) && /四分之三/.test(op.name) && w1 - w0 > 40;
  claim('U13', ok, `原本「${base.name.trim()}」；display:none →「${none.name.trim()}」（尾巴不見）；opacity:0 → 名稱仍在但連結寬 ${Math.round(w0)}→${Math.round(w1)}px（佔版面）`);
}
/* ── U14 X 光不外漏 ── */
{
  const r = await ev(`(() => ({ out: ${MAIN_VH}.filter(e => e.getBoundingClientRect().width > 1).length, inn: [...document.querySelectorAll('#xray .uc-vh')].map(e => Math.round(e.getBoundingClientRect().width)) }))()`);
  claim('U14', r.out === 0 && r.inn.length >= 4 && r.inn.every(w => w > 1), `#xray 外寬 > 1 的 .uc-vh：${r.out}；#xray 內寬 ${r.inn.join('/')}`);
}
/* ── U15 版面／390 ── */
{
  const ov1 = await ev(`document.documentElement.scrollWidth - innerWidth`);
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true }); await sleep(400);
  const r = await ev(`(async () => { const a = document.querySelector('.uc-skip'); a.focus({ focusVisible: true }); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); const w = a.getBoundingClientRect().width; a.blur();
    const vh = ${MAIN_VH}.filter(e => { const b = e.getBoundingClientRect(); return !(b.width === 1 && b.height === 1); }).length; return { w, vw: innerWidth, vh, ov: document.documentElement.scrollWidth - innerWidth }; })()`);
  await send('Emulation.clearDeviceMetricsOverride');
  claim('U15', ov1 <= 0 && r.ov <= 0 && r.w === r.vw && r.vh === 0, `1280 溢出 ${ov1}px；390：skip 還原寬 ${r.w}（視窗 ${r.vw}）、.uc-vh 非 1×1 ${r.vh} 個、溢出 ${r.ov}px`);
}
console.log(`\n主張 ${nOk}/${nOk + nBad}`);
console.log(`REDS=,${reds.join(',')}${reds.length ? ',' : ''}`);
process.exit(nBad ? 1 : 0);
