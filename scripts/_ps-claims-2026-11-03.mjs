#!/usr/bin/env node
/* _ps-claims-2026-11-03.mjs — part-seam 主張驗證（真瀏覽器、量 computed／幾何）
 *
 * 用法：node scripts/_ps-claims-2026-11-03.mjs            # 驗 bundles/part-seam
 *       BUNDLE_DIR=/tmp/x node scripts/_ps-claims-2026-11-03.mjs   # 驗副本（負向控制用）
 * exit 0 = 全過；1 = 有紅
 *
 * 每條主張的預期值都寫死（原站實測值來自 _wc-parts-2026-11-03.mjs 線上量測）。
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, existsSync, statSync } from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = process.env.BUNDLE_DIR || path.join(ROOT, 'bundles', 'part-seam');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9400 + Math.floor(Math.random() * 400);
const profile = mkdtempSync(path.join(os.tmpdir(), 'psclaims-'));

const MIME = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  const p = path.join(DIR, decodeURIComponent(new URL(req.url, 'http://api.example.com').pathname));
  if (!p.startsWith(DIR) || !existsSync(p) || statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' });
  res.end(readFileSync(p));
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;

const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--headless=new', '--no-first-run', '--no-default-browser-check', '--hide-scrollbars',
  '--window-size=1440,900',
], { stdio: 'ignore' });
const kill = () => { try { chrome.kill('SIGKILL'); } catch {} try { server.close(); } catch {} };
process.on('exit', kill);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { kill(); process.exit(1); });

async function wsUrl() {
  for (let i = 0; i < 60; i++) {
    try { return (await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json()).webSocketDebuggerUrl; }
    catch { await new Promise(r => setTimeout(r, 250)); }
  }
  throw new Error('Chrome 沒起來');
}
const sock = await new Promise(async (res, rej) => { const s = new WebSocket(await wsUrl()); s.onopen = () => res(s); s.onerror = () => rej(new Error('ws')); });
let id = 0; const pending = new Map();
sock.onmessage = ev => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
const send = (method, params = {}, sessionId) => new Promise(res => { const i = ++id; pending.set(i, res); sock.send(JSON.stringify({ id: i, method, params, ...(sessionId ? { sessionId } : {}) })); });

async function open(url, w = 1440, h = 900) {
  const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank' });
  const { result: { sessionId } } = await send('Target.attachToTarget', { targetId, flatten: true });
  await send('Page.enable', {}, sessionId);
  await send('Runtime.enable', {}, sessionId);
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false }, sessionId);
  /* G-？(bulkhead ⑤)：headless 會跟 macOS 外觀切深色 —— 鎖淺色，本份不跟系統 */
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] }, sessionId);
  await send('Page.navigate', { url }, sessionId);
  await new Promise(r => setTimeout(r, 1500));
  await ev(sessionId, 'document.fonts.ready.then(()=>1)');
  return { targetId, sessionId };
}
async function ev(sessionId, expr) {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }, sessionId);
  if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 300));
  return r.result?.result?.value;
}

const results = [];
const claim = (n, title, ok, detail) => { results.push({ n, title, ok }); console.log(`${ok ? '✓' : '✗'} ${n} ${title}${detail ? '  — ' + detail : ''}`); };

const HELP = `
  window.__q = (sel) => document.querySelector('[data-ps-probe="'+sel+'"]');
  window.__part = (sel, part) => { const h = __q(sel); return h && h.shadowRoot && h.shadowRoot.querySelector('[part="'+part+'"]'); };
  window.__cs = (el, pseudo) => { if (!el) return null; const c = getComputedStyle(el, pseudo||null); const r = el.getBoundingClientRect();
    return { bg: c.backgroundColor, color: c.color, bw: c.borderTopWidth, bs: c.borderTopStyle, bc: c.borderTopColor, r: c.borderTopLeftRadius,
             pad: c.paddingTop+' '+c.paddingRight, fs: c.fontSize, fw: c.fontWeight, ff: c.fontFamily, ol: c.outlineStyle+' '+c.outlineWidth,
             w: r.width, h: r.height, iw: c.inlineSize, cs: c.colorScheme }; };
  1`;

/* ── 主頁（已升級） ── */
const A = await open(`${BASE}/examples/ui-kit.html`);
await ev(A.sessionId, HELP);

const up = await ev(A.sessionId, `JSON.stringify({ cta: !!customElements.get('ps-cta'), parts: ['cta-primary','cta-secondary','cta-link'].map(s=>!!__part(s,'container')), undef: document.querySelectorAll(':not(:defined)').length })`);
{ const u = JSON.parse(up); claim('①', '五個元件升級完成、CTA 都有 [part=container]、頁面無未升級元素', u.cta && u.parts.every(Boolean) && u.undef === 0, up); }

const prim = JSON.parse(await ev(A.sessionId, `JSON.stringify(__cs(__part('cta-primary','container')))`));
claim('②', 'primary CTA 的 part＝原站實測：#EE0000 底、1px #EE0000 框、64px 圓角、16px 32px、白字 700',
  prim.bg === 'rgb(238, 0, 0)' && prim.bw === '1px' && prim.bc === 'rgb(238, 0, 0)' && prim.r === '64px' && prim.pad === '16px 32px' && prim.color === 'rgb(255, 255, 255)' && prim.fw === '700',
  JSON.stringify({ bg: prim.bg, bc: prim.bc, r: prim.r, pad: prim.pad, color: prim.color, fw: prim.fw }));

const sec = JSON.parse(await ev(A.sessionId, `JSON.stringify([__cs(__part('cta-secondary','container')), __cs(__part('cta-secondary-dark','container'))])`));
claim('③', 'secondary 同一個元件，淺區框 #151515、深區框 #FFFFFF（只靠區塊 color-scheme，無 dark variant）',
  sec[0].bc === 'rgb(21, 21, 21)' && sec[1].bc === 'rgb(255, 255, 255)' && sec[0].bg === 'rgba(0, 0, 0, 0)' && sec[1].color === 'rgb(255, 255, 255)',
  `light ${sec[0].bc} / dark ${sec[1].bc}`);

const shared = await ev(A.sessionId, `(() => { const a=__q('cta-primary').shadowRoot, b=__q('cta-secondary').shadowRoot, c=__q('cta-link').shadowRoot;
  const s=a.adoptedStyleSheets[0]; return JSON.stringify({ n: a.adoptedStyleSheets.length, same: !!s && s===b.adoptedStyleSheets[0] && s===c.adoptedStyleSheets[0],
    variantInShadow: [...(s?s.cssRules:[])].some(r=>/variant/.test(r.cssText)) }); })()`);
{ const s = JSON.parse(shared); claim('④', 'variant 不進 shadow：三種 CTA 共用同一張 adopted 樣式表、表內沒有任何 variant 選擇器', s.n === 1 && s.same === true && s.variantInShadow === false, shared); }

const cards = JSON.parse(await ev(A.sessionId, `JSON.stringify({ d: __cs(__part('card-default','container')), c: __cs(__part('card-compact','container')),
  dh: __cs(__q('card-default').querySelector('[slot=header]')), fh: __cs(__q('card-feature').querySelector('[slot=header]')), fc: __cs(__part('card-feature','container')) })`));
/* 🔴 量「使用者看到的 h3」，不量 [part=header] —— 第一版量 part 元素 28px 就綠了，
   但 slot 進來的 h3 有自己的 font 宣告時，part 的字級根本傳不到它 */
claim('⑤', '::part 生效且只動被點名的部位：compact 的 container padding 24→16；feature 的標題（slot 進來的 h3）20→28、container 不變',
  cards.d.pad === '24px 24px' && cards.c.pad === '16px 16px' && cards.dh.fs === '20px' && cards.fh.fs === '28px' && cards.fc.pad === '24px 24px',
  `default ${cards.d.pad} / compact ${cards.c.pad} / header ${cards.dh.fs}→${cards.fh.fs}`);

const sealed = await ev(A.sessionId, `(() => {
  const st = document.createElement('style'); st.id='__seal';
  st.textContent = 'ps-tag #container{background-color:rgb(0,255,0)!important} ps-card [part=body]{color:rgb(0,255,0)!important} ps-tag::part(container){outline:9px solid rgb(0,255,0)!important}';
  document.head.append(st);
  const tag = __q('tag-outline').shadowRoot.querySelector('#container'); const body = __part('card-default','body');
  const out = { tagBg: getComputedStyle(tag).backgroundColor, tagOl: getComputedStyle(tag).outlineStyle, body: getComputedStyle(body).color,
                light: document.querySelectorAll('ps-tag #container, ps-card [part]').length, tagParts: [...__q('tag-outline').shadowRoot.querySelectorAll('[part]')].map(e=>e.getAttribute('part')) };
  st.remove(); return JSON.stringify(out); })()`);
{ const s = JSON.parse(sealed); claim('⑥', '縫以外改不到：外部選擇器打 tag 的 #container、card 內部、tag::part(container) 全部無效（tag 只開 icon）',
  s.tagBg !== 'rgb(0, 255, 0)' && s.tagOl === 'none' && s.body !== 'rgb(0, 255, 0)' && s.light === 0 && s.tagParts.join() === 'icon', sealed); }
/* ⚠ 第一版斷言 outlineWidth === '0px' 假紅：Chrome 156 在 outline-style:none 時 computed outline-width 不歸零（印 3px）。看 style。 */

const dark = JSON.parse(await ev(A.sessionId, `JSON.stringify(__cs(__part('card-dark','container')))`));
claim('⑦', '深區卡片＝原站 rh-card 實測：底 #151515、1px #4D4D4D、16px 圓角（token 穿透 shadow）',
  dark.bg === 'rgb(21, 21, 21)' && dark.bc === 'rgb(77, 77, 77)' && dark.bw === '1px' && dark.r === '16px',
  `${dark.bg} / ${dark.bw} ${dark.bc} / ${dark.r}`);

const tabs = JSON.parse(await ev(A.sessionId, `(() => { const t = __q('tab-active'); const b = t.shadowRoot.querySelector('[part=button]');
  const other = t.nextElementSibling.shadowRoot.querySelector('[part=button]');
  const a = getComputedStyle(b,'::after'), o = getComputedStyle(other,'::after');
  return JSON.stringify({ abg: a.backgroundColor, aw: a.width, ah: parseFloat(a.height), bh: b.getBoundingClientRect().height, obg: o.backgroundColor, sel: t.getAttribute('aria-selected') }); })()`));
claim('⑧', '作用中分頁＝原站 rh-tab：[part=button]::after 3px 寬、整高、#EE0000；未選中為灰',
  tabs.abg === 'rgb(238, 0, 0)' && tabs.aw === '3px' && Math.abs(tabs.ah - tabs.bh) < 1 && tabs.obg !== 'rgb(238, 0, 0)' && tabs.sel === 'true', JSON.stringify(tabs));

const kb = await ev(A.sessionId, `(() => { const t = __q('tab-active'); t.focus();
  t.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
  const tabs=[...__q('tabs').querySelectorAll(':scope > ps-tab')], panels=[...__q('tabs').querySelectorAll(':scope > ps-tab-panel')];
  const r = JSON.stringify({ active: tabs.findIndex(x=>x.hasAttribute('active')), focus: tabs.indexOf(document.activeElement), shown: panels.findIndex(p=>!p.hidden) });
  __q('tabs').select(tabs[0]); return r; })()`);
claim('⑨', '鍵盤：↓ 把作用中、焦點、面板一起移到第 2 個', kb === '{"active":1,"focus":1,"shown":1}', kb);

const ring = JSON.parse(await ev(A.sessionId, `(() => { const a = __q('cta-primary').querySelector('a'); a.focus(); const c = getComputedStyle(__part('cta-primary','container'));
  const r = { ol: c.outlineStyle, ow: c.outlineWidth, oc: c.outlineColor }; a.blur(); return JSON.stringify(r); })()`));
claim('⑩', '焦點在 slot 進來的 <a> 時，shadow 內的 part 畫出 2px 焦點環（:host(:focus-within)）', ring.ol === 'solid' && ring.ow === '2px', JSON.stringify(ring));

const fonts = await ev(A.sessionId, `JSON.stringify([...document.fonts].filter(f=>/Red Hat/.test(f.family)).map(f=>f.family+':'+f.status))`);
const usedFamilies = await ev(A.sessionId, `(async()=>{ const s = await (async()=>{ return [...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family) })(); return JSON.stringify(s) })()`);
claim('⑪', '兩支內嵌字型實際載入（FontFace.status = loaded，不用 fonts.check，G-151）',
  /Red Hat Display"?:loaded/.test(fonts) && /Red Hat Text"?:loaded/.test(fonts), fonts + ' ' + usedFamilies);

/* ── 升級前（?nodefine）── */
const B = await open(`${BASE}/examples/ui-kit.html?nodefine`);
await ev(B.sessionId, HELP);
const pre = JSON.parse(await ev(B.sessionId, `JSON.stringify({ undef: document.querySelectorAll(':not(:defined)').length, p: __cs(__q('cta-primary')), s: __cs(__q('cta-secondary')), c: __cs(__q('card-default')), tab: getComputedStyle(__q('tab-active')).borderInlineStartColor })`));
claim('⑫', '升級前（JS 未註冊）:not(:defined) 畫出同一顆紅藥丸＝原站 NOJS 實測：宿主 #EE0000、1px 框、64px；卡片 16px 圓角；作用中分頁紅線',
  pre.undef > 0 && pre.p.bg === 'rgb(238, 0, 0)' && pre.p.bw === '1px' && pre.p.r === '64px' && pre.s.bc === 'rgb(21, 21, 21)' && pre.c.r === '16px' && pre.tab === 'rgb(238, 0, 0)',
  JSON.stringify({ undef: pre.undef, p: [pre.p.bg, pre.p.r, pre.p.h], card: pre.c.r, tab: pre.tab }));

const post = JSON.parse(await ev(A.sessionId, `JSON.stringify({ p: __cs(__q('cta-primary')), s: __cs(__q('cta-secondary')), l: __cs(__q('cta-link')), c: __cs(__q('card-default')) })`));
const dh = (k) => Math.abs(pre[k].h - post[k].h), dw = (k) => Math.abs(pre[k].w - post[k].w);
claim('⑬', '升級前後尺寸差 ≤ 2px（primary／secondary／卡片）—— 升級不造成版面跳動',
  dh('p') <= 2 && dw('p') <= 2 && dh('s') <= 2 && dw('s') <= 2 && dh('c') <= 2,
  `primary Δh ${dh('p').toFixed(1)} Δw ${dw('p').toFixed(1)} / secondary Δh ${dh('s').toFixed(1)} Δw ${dw('s').toFixed(1)} / card Δh ${dh('c').toFixed(1)}`);

/* ── 390 寬 ── */
const C = await open(`${BASE}/examples/ui-kit.html`, 390, 844);
const narrow = JSON.parse(await ev(C.sessionId, `JSON.stringify({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth,
  tabsCols: getComputedStyle(document.querySelector('ps-tabs')).gridTemplateColumns })`));
claim('⑭', '390 寬無水平溢出；分頁在窄容器改成單欄（shadow 內 @container 查到 light DOM 的容器）',
  narrow.sw <= narrow.cw && narrow.tabsCols.split(' ').length === 1, JSON.stringify(narrow));

const rowH = JSON.parse(await ev(A.sessionId, `JSON.stringify(['card-default','card-compact','card-feature'].map(s => Math.round(__part(s,'container').getBoundingClientRect().height)))`));
claim('⑱', '同一列三張卡（含包 div 示範 ::part 的兩張）高度一致', Math.max(...rowH) - Math.min(...rowH) <= 1, JSON.stringify(rowH));

/* ── 對比 ── */
const lum = (rgb) => { const [r, g, b] = rgb.match(/\d+/g).slice(0, 3).map(Number).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const cr = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

/* ⑯ 🔴 2026-11-03 補：量「使用者看到的字」——slot 進來的 <a>——對它**實際所在**的底色。
   底色：shadow 內 [part=container] 不透明就用它，否則往宿主外的 light DOM 祖先找。
   第一版 ②⑮ 量的是 container 自己的 color（白），而 <a> 被外部 `a{color}` 蓋成藍 —— 全綠但畫面是藍字紅底。 */
const slotted = JSON.parse(await ev(A.sessionId, `(() => {
  const bgOf = (el) => { for (let e = el; e; e = e.parentElement) { const c = getComputedStyle(e).backgroundColor; if (!/rgba\\(0, 0, 0, 0\\)|transparent/.test(c)) return c; } return 'rgb(255, 255, 255)'; };
  return JSON.stringify([...document.querySelectorAll('ps-cta')].map(h => { const a = h.querySelector('a'); const p = h.shadowRoot.querySelector('[part=container]');
    const pb = getComputedStyle(p).backgroundColor; const bg = /rgba\\(0, 0, 0, 0\\)/.test(pb) ? bgOf(h.parentElement) : pb;
    return { v: h.getAttribute('variant'), fg: getComputedStyle(a).color, bg, t: a.textContent.trim().slice(0, 20) }; })); })()`));
const slotCrs = slotted.map(x => ({ ...x, c: cr(x.fg, x.bg) }));
const primInk = slotted.filter(x => x.v === 'primary').every(x => x.fg === 'rgb(255, 255, 255)');
claim('⑯', 'slot 進 CTA 的 <a>（使用者看到的字）對它實際所在底色 ≥ 4.5，primary 一律白字',
  primInk && slotCrs.every(x => x.c >= 4.5), slotCrs.map(x => `${x.v || 'link'} ${x.c.toFixed(2)}`).join(' / '));
const link = JSON.parse(await ev(A.sessionId, `JSON.stringify({ l: __cs(__part('cta-link','container')).color, ld: __cs(__part('cta-link-dark','container')).color, tag: getComputedStyle(__q('tag-outline').shadowRoot.querySelector('#container')).color })`));
const pairs = [['primary 白/#EE0000', prim.color, prim.bg], ['link 淺', link.l, 'rgb(255, 255, 255)'], ['link 深', link.ld, 'rgb(21, 21, 21)'], ['tag 淺', link.tag, 'rgb(255, 255, 255)']];
const crs = pairs.map(([n, f, b]) => [n, cr(f, b)]);
claim('⑮', '文字對比 ≥ 4.5（primary 白字／#EE0000 是原站值 4.53，貼線）', crs.every(([, v]) => v >= 4.5), crs.map(([n, v]) => `${n} ${v.toFixed(2)}`).join('；'));

/* ── forced-colors ──（verify-forced-colors.mjs 對本份印「按鈕 0/0、卡片 0/0」＝沒量到，不算通過）*/
const F = await open(`${BASE}/examples/ui-kit.html`);
await send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }, { name: 'prefers-color-scheme', value: 'light' }] }, F.sessionId);
await new Promise(r => setTimeout(r, 400));
await ev(F.sessionId, HELP);
const fc = JSON.parse(await ev(F.sessionId, `JSON.stringify({ m: matchMedia('(forced-colors: active)').matches,
  ctas: ['cta-primary','cta-secondary','cta-primary-dark'].map(s => { const c = getComputedStyle(__part(s,'container')); return c.borderTopStyle + ' ' + c.borderTopWidth; }),
  card: (c => c.borderTopStyle + ' ' + c.borderTopWidth)(getComputedStyle(__part('card-default','container'))),
  tab: getComputedStyle(__q('tab-active').shadowRoot.querySelector('[part=button]'), '::after').backgroundColor,
  tabOff: getComputedStyle(__q('tab-active').nextElementSibling.shadowRoot.querySelector('[part=button]'), '::after').backgroundColor })`));
claim('⑰', 'forced-colors：三顆有底的 CTA 與卡片的 part 都有實線邊界；作用中分頁線與未選中可分辨',
  fc.m && fc.ctas.every(x => /^solid [1-9]/.test(x)) && /^solid [1-9]/.test(fc.card) && fc.tab !== fc.tabOff, JSON.stringify(fc));

const red = results.filter(r => !r.ok);
console.log(`\n${results.length - red.length}/${results.length}${red.length ? '  紅：' + red.map(r => r.n).join(' ') : ''}`);
sock.close(); kill();
process.exit(red.length ? 1 : 0);
