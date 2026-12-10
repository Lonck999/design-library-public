#!/usr/bin/env node
/* _wh-orig-2026-11-22.mjs — visually-hidden 第 2 份：原站 en.wikipedia.org/wiki/Typography（Vector 2022＋Codex）實測
 * 輸出 captures/wiki-hidden/_wh-orig.json
 * 外殼從 _gh-orig-2026-11-21.mjs 複製。
 *
 * 量（「隱藏」判準同 _vh-live：有自己的文字、rect ≤2px 或在視窗外 < -500；排除 display:none／visibility:hidden；
 *     🔴 排除 title、noscript —— KNOWN-ISSUES 11-21 WATCH：_vh-live 把它們算進來）：
 *   A  每個隱藏元素的 computed 簽名（position／寬高／margin／clip／clip-path／white-space／user-select／top／left）＋最近的有 class 祖先
 *      → 簽名數、每種簽名的例子（原站是同一個 mixin 複製到多個選擇器，不是一支工具類）
 *   B  icon-only 按鈕：.cdx-button--icon-only 數量、第一個 span（圖示）與 span+span（標籤）的 rect、
 *      AX 名稱（Accessibility.getPartialAXTree）、title 屬性、名稱是否＝隱藏標籤文字
 *      → 拿掉 --icon-only 修飾類，同一份 markup 標籤是不是就出現（＝藏不藏由修飾類決定，不由 markup 決定）
 *   C  寬度：800／1280／1680 三種寬，同一批隱藏元素有沒有變成可見（斷點決定藏不藏）
 *   D  複製：選取第一個 <sup class="reference"> 的段落 → 是否含「Jump up to:」（cite-accessibility-label，沒有 user-select:none）
 *   E  skip link .mw-jump-link：未聚焦 rect；聚焦後 rect／position／display／bg／color／outline；只 :active 時；它後面的元素有沒有被推開
 *   F  離屏型：rect 在 < -500 的那些各是誰、靠什麼（top:-99999px、left:-9999px…）
 * 🔴 G-218②：Emulation.setEmulatedMedia 固定 light，印 matchMedia。
 * 🔴 headless 沒有焦點：Emulation.setFocusEmulationEnabled。
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const URL_ = process.argv[2] || 'https://en.wikipedia.org/wiki/Typography';
const OUT = process.argv[3] || path.join(ROOT, 'captures/wiki-hidden/_wh-orig.json');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9750 + Math.floor(Math.random() * 150);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-wh-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--headless=new', '--no-first-run', '--window-size=1280,900', '--hide-scrollbars'], { stdio: 'ignore' });
let closed = false;
const kill = () => { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} };
process.on('exit', kill);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { kill(); process.exit(1); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function ws() { for (let i = 0; i < 60; i++) { try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); const p = l.find(x => x.type === 'page'); if (p) return p.webSocketDebuggerUrl; } catch {} await sleep(300); } throw new Error('no chrome'); }
const sock = new WebSocket(await ws());
await new Promise(r => sock.addEventListener('open', r));
let id = 0; const pend = new Map();
sock.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 400)); return r.result?.result?.value; };
const width = async w => { await send('Emulation.setDeviceMetricsOverride', { width: w, height: 900, deviceScaleFactor: 1, mobile: false }); await sleep(900); };

await send('Page.enable'); await send('Runtime.enable'); await send('DOM.enable'); await send('CSS.enable'); await send('Accessibility.enable');
await send('Emulation.setFocusEmulationEnabled', { enabled: true });
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
await width(1280);
await send('Page.navigate', { url: URL_ });
await sleep(7000);

const out = { url: URL_, at: new Date().toISOString(), dark: await ev(`matchMedia('(prefers-color-scheme: dark)').matches`), htmlClass: await ev(`document.documentElement.className.slice(0, 400)`) };

// 共用：在頁面裡標出隱藏元素（data-wh-i），回傳清單
const SCAN = String.raw`(() => {
  const hidden = el => { const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') return null;
    const r = el.getBoundingClientRect(); const tiny = r.width <= 2 && r.height <= 2; const off = r.right < -500 || r.bottom < -500 || r.left < -500 || r.top < -500;
    return (tiny || off) ? { cs, r, tiny, off } : false; };
  const ownText = el => [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
  const P = ['position','width','height','marginTop','paddingTop','borderTopWidth','overflow','clip','clipPath','whiteSpace','userSelect','top','left','display'];
  const rows = []; let i = 0;
  for (const el of document.body.querySelectorAll('*')) {
    if (el.closest('title, noscript, svg, script, style')) continue;
    if (!ownText(el)) continue;
    const h = hidden(el); if (!h) continue;
    let p = el.parentElement, inner = false; while (p && p !== document.body) { const hp = hidden(p); if (hp === null || hp) { inner = true; break; } p = p.parentElement; }
    if (inner) continue;
    el.setAttribute('data-wh-i', String(i));
    const o = { i: i++, tag: el.tagName.toLowerCase(), cls: (typeof el.className === 'string' ? el.className : '').slice(0, 80), text: el.textContent.trim().slice(0, 50),
      host: (() => { let q = el.parentElement; while (q && !(typeof q.className === 'string' && q.className.trim())) q = q.parentElement; return q ? q.tagName.toLowerCase() + '.' + q.className.trim().split(/\s+/).slice(0, 3).join('.') : ''; })(),
      off: h.off, x: Math.round(h.r.left), y: Math.round(h.r.top) };
    for (const k of P) o[k] = h.cs[k];
    o.sig = P.filter(k => !['top','left'].includes(k)).map(k => o[k]).join('|') + '|off=' + h.off;
    rows.push(o);
  }
  const tally = {}; for (const r of rows) (tally[r.sig] ||= []).push(r.cls || r.host);
  return { n: rows.length, distinct: Object.keys(tally).length, tally: Object.fromEntries(Object.entries(tally).map(([k, v]) => [k, { n: v.length, ex: [...new Set(v)].slice(0, 6) }])), rows };
})()`;
out.A = await ev(SCAN);

// B icon-only
out.B = await ev(String.raw`(() => {
  const L = [...document.querySelectorAll('.cdx-button--icon-only')];
  return L.map(b => { const sp = b.querySelectorAll(':scope > span'); const r = b.getBoundingClientRect(); const cs = getComputedStyle(b);
    const icon = sp[0], lab = b.querySelector(':scope > span + span');
    const ri = icon ? icon.getBoundingClientRect() : null, rl = lab ? lab.getBoundingClientRect() : null;
    return { tag: b.tagName.toLowerCase(), cls: b.className.slice(0, 90), visible: cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0,
      w: Math.round(r.width), h: Math.round(r.height), title: b.getAttribute('title'), ariaLabel: b.getAttribute('aria-label'),
      icon: icon ? { cls: icon.className.slice(0, 60), w: Math.round(ri.width), h: Math.round(ri.height) } : null,
      label: lab ? { text: lab.textContent.trim(), w: +rl.width.toFixed(1), h: +rl.height.toFixed(1), clip: getComputedStyle(lab).clip, ws: getComputedStyle(lab).whiteSpace } : null,
      spans: sp.length, id: b.id || null };
  });
})()`);
{ // AX 名稱
  const doc = await send('DOM.getDocument', { depth: -1 });
  const q = await send('DOM.querySelectorAll', { nodeId: doc.result.root.nodeId, selector: '.cdx-button--icon-only' });
  const names = [];
  for (const nid of q.result.nodeIds) { const t = await send('Accessibility.getPartialAXTree', { nodeId: nid, fetchRelatives: false }); const n = t.result?.nodes?.[0];
    names.push({ name: n?.name?.value ?? null, role: n?.role?.value ?? null, ignored: n?.ignored ?? null, src: (n?.name?.sources || []).filter(s => s.value).map(s => s.type + (s.attribute ? ':' + s.attribute : '')).join(',') }); }
  out.B = out.B.map((b, i) => ({ ...b, ax: names[i] }));
}
// B2 拿掉 --icon-only：同一份 markup 標籤是否出現
out.B2 = await ev(String.raw`(async () => {
  const L = [...document.querySelectorAll('.cdx-button--icon-only')].filter(b => getComputedStyle(b).display !== 'none' && b.getBoundingClientRect().width > 0).slice(0, 6);
  const res = [];
  for (const b of L) { const lab = b.querySelector(':scope > span + span'); if (!lab) continue; const w0 = b.getBoundingClientRect().width;
    b.classList.remove('cdx-button--icon-only'); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    const rl = lab.getBoundingClientRect(); const w1 = b.getBoundingClientRect().width; b.classList.add('cdx-button--icon-only');
    res.push({ text: lab.textContent.trim(), labelW: Math.round(rl.width), btnW0: Math.round(w0), btnW1: Math.round(w1) }); }
  return res;
})()`);

// G 下拉的「假按鈕」<label class="cdx-button --icon-only">：真正可聚焦的是旁邊的 checkbox —— 它的名稱從哪來、跟隱藏標籤是不是同一段字
{
  const doc = await send('DOM.getDocument', { depth: -1 });
  const q = await send('DOM.querySelectorAll', { nodeId: doc.result.root.nodeId, selector: 'input.vector-dropdown-checkbox' });
  const rows = [];
  for (const nid of q.result.nodeIds) {
    const t = await send('Accessibility.getPartialAXTree', { nodeId: nid, fetchRelatives: false }); const n = t.result?.nodes?.[0];
    const a = await send('DOM.getAttributes', { nodeId: nid }); const at = {}; const L = a.result?.attributes || []; for (let i = 0; i < L.length; i += 2) at[L[i]] = L[i + 1];
    rows.push({ id: at.id, ariaLabel: at['aria-label'] ?? null, labelledby: at['aria-labelledby'] ?? null, role: n?.role?.value, name: n?.name?.value ?? null,
      src: (n?.name?.sources || []).filter(s => s.value).map(s => s.type + (s.attribute ? ':' + s.attribute : '')).join(',') });
  }
  const hiddenText = await ev(String.raw`(() => Object.fromEntries([...document.querySelectorAll('input.vector-dropdown-checkbox')].map(c => { const l = document.querySelector('label[for="' + c.id + '"]'); const s = l && l.querySelector(':scope > span + span'); const cs = getComputedStyle(c); const r = c.getBoundingClientRect();
    return [c.id, { label: s ? s.textContent.trim() : null, labelIconOnly: !!(l && l.classList.contains('cdx-button--icon-only')), cbOpacity: cs.opacity, cbW: Math.round(r.width), cbH: Math.round(r.height) }]; })))()`);
  out.G = rows.map(r => ({ ...r, ...(hiddenText[r.id] || {}), same: (hiddenText[r.id] || {}).label === r.name }));
}
// H cite-accessibility-label 的 user-select 從哪條規則來（computed 是 none，但 styles.css 那條沒寫）
{
  const doc = await send('DOM.getDocument', { depth: -1 });
  const q = await send('DOM.querySelector', { nodeId: doc.result.root.nodeId, selector: '.cite-accessibility-label' });
  const m = await send('CSS.getMatchedStylesForNode', { nodeId: q.result.nodeId });
  const hits = [];
  for (const rm of m.result?.matchedCSSRules || []) for (const p of rm.rule.style.cssProperties || []) if (/user-select|clip|position|top/.test(p.name) && p.value) hits.push(rm.rule.selectorList.text.slice(0, 80) + ' { ' + p.name + ': ' + p.value + ' }');
  const inh = []; for (const e of m.result?.inherited || []) for (const rm of e.matchedCSSRules || []) for (const p of rm.rule.style.cssProperties || []) if (/user-select/.test(p.name) && p.value) inh.push(rm.rule.selectorList.text.slice(0, 80) + ' { ' + p.name + ': ' + p.value + ' }');
  out.H = { own: [...new Set(hits)], inherited: [...new Set(inh)] };
}

// I icon-only 按鈕的外觀（三種尺寸各取第一顆）＋ hover／focus 狀態；目錄、引用回連的 markup
{
  const doc = await send('DOM.getDocument', { depth: -1 });
  const pick = { menu: '#vector-main-menu-dropdown-label', toc: '.vector-toc-toggle', save: '.cdx-button--icon-only[title]' };
  const P = String.raw`(el => { const cs = getComputedStyle(el); const r = el.getBoundingClientRect(); const ic = el.querySelector(':scope > span'); const ci = ic && getComputedStyle(ic); const ri = ic && ic.getBoundingClientRect();
    return { w: +r.width.toFixed(1), h: +r.height.toFixed(1), bg: cs.backgroundColor, color: cs.color, border: cs.borderTopWidth + ' ' + cs.borderTopStyle + ' ' + cs.borderTopColor, radius: cs.borderRadius, padding: cs.padding, minW: cs.minWidth, minH: cs.minHeight,
      outline: cs.outlineStyle + ' ' + cs.outlineWidth + ' ' + cs.outlineColor, shadow: cs.boxShadow, ws: cs.whiteSpace, transition: cs.transition.slice(0, 120), cursor: cs.cursor,
      icon: ic && { w: +ri.width.toFixed(1), h: +ri.height.toFixed(1), bg: ci.backgroundColor, mask: (ci.maskImage || ci.webkitMaskImage || '').slice(0, 60), maskSize: ci.maskSize || ci.webkitMaskSize, opacity: ci.opacity, minW: ci.minWidth } }; })`;
  out.I = {};
  for (const [k, sel] of Object.entries(pick)) {
    const q = await send('DOM.querySelector', { nodeId: doc.result.root.nodeId, selector: sel }); if (!q.result?.nodeId) { out.I[k] = null; continue; }
    out.I[k] = { rest: await ev(`(${P})(document.querySelector(${JSON.stringify(sel)}))`) };
    for (const st of [['hover'], ['active'], ['focus', 'focus-visible']]) {
      await send('CSS.forcePseudoState', { nodeId: q.result.nodeId, forcedPseudoClasses: st });
      out.I[k][st[0]] = await ev(`(${P})(document.querySelector(${JSON.stringify(sel)}))`);
      await send('CSS.forcePseudoState', { nodeId: q.result.nodeId, forcedPseudoClasses: [] });
    }
  }
  out.I.markup = await ev(String.raw`(() => ({
    menu: document.querySelector('#vector-main-menu-dropdown')?.outerHTML.slice(0, 700),
    tocItem: document.querySelector('.vector-toc-level-1:has(.vector-toc-toggle)')?.outerHTML.slice(0, 900),
    save: document.querySelector('.cdx-button--icon-only[title]')?.outerHTML.slice(0, 600),
    backlink: document.querySelector('.mw-cite-backlink')?.outerHTML.slice(0, 600),
    jump: document.querySelector('.mw-jump-link')?.outerHTML,
    linkColor: (q => q && getComputedStyle(q).color)(document.querySelector('.mw-parser-output p a:not(.new):not(.external)')),
    bodyBg: getComputedStyle(document.body).backgroundColor, pageBg: getComputedStyle(document.querySelector('.mw-page-container') || document.body).backgroundColor,
    text: (q => q && getComputedStyle(q).color)(document.querySelector('.mw-parser-output p')), font: (q => q && getComputedStyle(q).fontFamily)(document.querySelector('.mw-parser-output p')),
  }))()`);
}

// J 淺色下 :root 的 Codex token 實際值（styles.css 裡最後一份是 night 主題，不能直接讀檔）
out.J = await ev(String.raw`(() => { const cs = getComputedStyle(document.documentElement); const K = ['--color-base','--color-subtle','--color-placeholder','--color-progressive','--color-progressive--hover','--color-progressive--active','--color-visited','--color-emphasized','--background-color-base','--background-color-neutral-subtle','--background-color-interactive','--background-color-interactive-subtle','--background-color-interactive-subtle--hover','--background-color-interactive-subtle--active','--background-color-button-quiet--hover','--background-color-button-quiet--active','--border-color-base','--border-color-subtle','--border-color-muted','--border-color-divider','--border-color-progressive--focus','--outline-color-progressive--focus','--box-shadow-color-progressive--focus','--color-icon-notice'];
  return Object.fromEntries(K.map(k => [k, cs.getPropertyValue(k).trim()])); })()`);

// D 複製（cite-accessibility-label 沒有 user-select:none）
out.D = await ev(String.raw`(() => {
  const lab = document.querySelector('.cite-accessibility-label'); if (!lab) return { none: true };
  const li = lab.closest('li'); const sel = getSelection(); sel.removeAllRanges(); const rg = document.createRange(); rg.selectNodeContents(li); sel.addRange(rg);
  const s = sel.toString(); sel.removeAllRanges(); const cs = getComputedStyle(lab);
  // 對照：icon-only 標籤（有 user-select:none）
  const b = [...document.querySelectorAll('.cdx-button--icon-only')].find(x => x.querySelector(':scope > span + span') && x.getBoundingClientRect().width > 0);
  let s2 = null; if (b) { const rg2 = document.createRange(); rg2.selectNodeContents(b.parentElement); sel.addRange(rg2); s2 = sel.toString(); sel.removeAllRanges(); }
  return { labelText: lab.textContent.trim(), userSelect: cs.userSelect, top: cs.top, selectedHead: s.trim().slice(0, 80), containsLabel: s.includes(lab.textContent.trim()),
    iconOnlyParentSelected: s2 && s2.trim().slice(0, 80), iconLabelText: b && b.querySelector(':scope > span + span').textContent.trim(), iconOnlyContainsLabel: !!(s2 && b && s2.includes(b.querySelector(':scope > span + span').textContent.trim())) };
})()`);

// E skip link
out.E = {};
out.E.before = await ev(`(() => { const a = document.querySelector('.mw-jump-link'); const r = a.getBoundingClientRect(); const n = a.nextElementSibling; const rn = n ? n.getBoundingClientRect() : null; return { n: document.querySelectorAll('.mw-jump-link').length, text: a.textContent.trim(), w: r.width, h: r.height, x: r.left, y: r.top, href: a.getAttribute('href'), firstFocusable: [...document.querySelectorAll('a[href],button,input,[tabindex]')].find(x => x.tabIndex >= 0) === a, next: n ? n.tagName.toLowerCase() + '.' + n.className.split(' ')[0] : null, nextY: rn && rn.top }; })()`);
out.E.focus = await ev(String.raw`(async () => { const a = document.querySelector('.mw-jump-link'); a.focus({ focusVisible: true });
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  const cs = getComputedStyle(a); const r = a.getBoundingClientRect(); const n = a.nextElementSibling; const rn = n ? n.getBoundingClientRect() : null;
  const under = document.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2).slice(0, 4).map(e => e.tagName.toLowerCase() + '.' + String(e.className).split(' ')[0]);
  return { w: r.width, h: r.height, x: r.left, y: r.top, position: cs.position, display: cs.display, zIndex: cs.zIndex, bg: cs.backgroundColor, color: cs.color, outline: cs.outlineStyle + ' ' + cs.outlineWidth + ' ' + cs.outlineColor, padding: cs.padding, deco: cs.textDecorationLine, font: cs.fontSize + '/' + cs.lineHeight, nextY: rn && rn.top, under, active: document.activeElement === a }; })()`);
await ev(`document.activeElement.blur()`);
{
  const doc = await send('DOM.getDocument', { depth: 1 });
  const q = await send('DOM.querySelector', { nodeId: doc.result.root.nodeId, selector: '.mw-jump-link' });
  await send('CSS.forcePseudoState', { nodeId: q.result.nodeId, forcedPseudoClasses: ['active'] });
  out.E.activeOnly = await ev(`(() => { const r = document.querySelector('.mw-jump-link').getBoundingClientRect(); return { w: r.width, h: r.height }; })()`);
  await send('CSS.forcePseudoState', { nodeId: q.result.nodeId, forcedPseudoClasses: [] });
}
out.E.afterEnter = await ev(String.raw`(async () => { const a = document.querySelector('.mw-jump-link'); a.focus(); a.click();
  await new Promise(r => setTimeout(r, 400)); const el = document.activeElement; const t = document.querySelector(a.getAttribute('href'));
  return { activeTag: el.tagName.toLowerCase(), activeId: el.id, target: t ? t.tagName.toLowerCase() + '#' + t.id : null, targetTabindex: t && t.getAttribute('tabindex'), hash: location.hash }; })()`);
await ev(`history.replaceState(null, '', location.pathname); window.scrollTo(0, 0); document.activeElement.blur()`);

// F 離屏型
out.F = out.A.rows.filter(r => r.off).map(r => ({ tag: r.tag, cls: r.cls, host: r.host, text: r.text, top: r.top, left: r.left, x: r.x, y: r.y, clip: r.clip }));

// C 寬度
out.C = {};
for (const w of [800, 1280, 1680]) {
  await width(w);
  const s = await ev(SCAN);
  const vis = await ev(String.raw`(() => [...document.querySelectorAll('.cdx-button--icon-only')].filter(b => getComputedStyle(b).display !== 'none' && b.getBoundingClientRect().width > 0).map(b => (b.querySelector(':scope > span + span') || {}).textContent?.trim() || '?'))()`);
  out.C[w] = { vh: s.n, distinct: s.distinct, iconOnlyVisible: vis.length, iconOnlyLabels: vis };
}

writeFileSync(OUT, JSON.stringify(out, null, 2));
const short = { J: out.J, I: out.I, G: out.G, H: out.H, dark: out.dark, A: { n: out.A.n, distinct: out.A.distinct, tally: out.A.tally }, B: out.B.map(b => ({ v: b.visible, w: b.w, h: b.h, label: b.label?.text, title: b.title, ax: b.ax?.name, src: b.ax?.src, cls: b.cls.slice(0, 60) })), B2: out.B2, C: out.C, D: out.D, E: out.E, F: out.F };
console.log(JSON.stringify(short, null, 1));
process.exit(0);
