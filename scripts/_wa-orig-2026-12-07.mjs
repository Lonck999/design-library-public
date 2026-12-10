#!/usr/bin/env node
/* _wa-orig-2026-12-07.mjs — W3C WebRTC REC（www.w3.org/TR/webrtc/）原站 del／ins 與修訂標記 computed：寫 bundle 的逐字依據
 *
 * 承 BACKLOG 2026-12-06「strike-voided 第 2 份」第一列：文件編修的作廢 <del>/<ins> 成對。
 * curl（文字層）：<del 191、<ins 268、class="candidate correction" 25、"candidate addition" 16、fieldset.diff-ui 34（modify 16／append 18）。
 * 樣式表文字：webrtc.css `ins{background:green;color:white;text-decoration:none}` `del{background:maroon;color:white;line-through}`
 *   之後才載 W3C-REC → base.css `ins{color:var(--ins-text);background:var(--ins-bg);underline dashed}` `del{…;line-through}` —— 同權重、後寫的贏（要量才知道誰贏）
 *   base.css `.correction del, del[cite] { text-decoration-style: dotted }` —— 原站 .candidate.correction 是 del 的「兄弟的前一個」不是祖先（要量才知道有沒有套到）
 *
 * 量（1280×900，light，等 respec 完成）：
 *   A  所有可見 del／ins：數量、computed 色／底／線（line/style/color/thickness）／字級，依（tag, 線樣式, 色, 底）分組計數
 *   B  修訂標記 .candidate.correction／.addition 與 .marker：底、框、字、字色
 *   C  fieldset.diff-ui 與 label／radio
 *   D  切換：第一個 modify 的 radio 依序點 current／future／both，數該區塊可見 del／ins
 *   E  無障礙：第一個 del 與 ins 的 AX role 與 name（Accessibility.getPartialAXTree）
 *   F  forced-colors：del／ins 的字色、底、線
 * ⚠ 盲區：只量主文件，不進 shadow DOM；hover 狀態不量
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9600 + Math.floor(Math.random() * 150);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-wa-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--headless=new', '--no-first-run', '--window-size=1280,900', '--hide-scrollbars'], { stdio: 'ignore' });
let closed = false;
const kill = () => { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} };
process.on('exit', kill);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { kill(); process.exit(1); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function ws() {
  for (let i = 0; i < 60; i++) {
    try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); const p = l.find(x => x.type === 'page'); if (p) return p.webSocketDebuggerUrl; } catch {}
    await sleep(300);
  }
  throw new Error('no chrome');
}
const sock = new WebSocket(await ws());
await new Promise(r => sock.addEventListener('open', r));
let id = 0; const pend = new Map();
sock.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) return { ERR: JSON.stringify(r.result.exceptionDetails).slice(0, 400) }; return r.result?.result?.value; };

const out = {};
await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
await send('Page.navigate', { url: 'https://www.w3.org/TR/webrtc/' });
await sleep(9000);

const DECO = String.raw`(() => {
  const vis = e => e.checkVisibility();
  const one = e => { const c = getComputedStyle(e); return { tag: e.tagName.toLowerCase(), cls: e.className, line: c.textDecorationLine, style: c.textDecorationStyle, dcol: c.textDecorationColor,
    thick: c.textDecorationThickness, color: c.color, bg: c.backgroundColor, fs: c.fontSize, ff: c.fontFamily.slice(0, 50), hidden: e.hidden, cite: e.getAttribute('cite'),
    t: e.textContent.trim().replace(/\s+/g, ' ').slice(0, 50) }; };
  const all = [...document.querySelectorAll('del, ins')];
  const groups = {};
  for (const e of all) { const o = one(e); const k = [o.tag, o.line, o.style, o.color, o.bg, vis(e) ? 'vis' : 'hid'].join(' | '); groups[k] = (groups[k] || 0) + 1; }
  const firstDel = all.find(e => e.tagName === 'DEL' && vis(e)), firstIns = all.find(e => e.tagName === 'INS' && vis(e));
  return { total: all.length, del: all.filter(e => e.tagName === 'DEL').length, ins: all.filter(e => e.tagName === 'INS').length,
    visible: all.filter(vis).length, groups, firstDel: firstDel && one(firstDel), firstIns: firstIns && one(firstIns),
    childOfIns: (() => { const c = document.querySelector('ins a, ins code, ins var'); return c && { tag: c.tagName, color: getComputedStyle(c).color, line: getComputedStyle(c).textDecorationLine }; })(),
    body: (() => { const c = getComputedStyle(document.body); return { ff: c.fontFamily, fs: c.fontSize, lh: c.lineHeight, color: c.color, bg: c.backgroundColor, maxw: c.maxWidth, pad: c.padding }; })(),
    html: (() => { const c = getComputedStyle(document.documentElement); return { bg: c.backgroundColor }; })(),
  };
})()`;
out.A = await ev(DECO);

out.B = await ev(String.raw`(() => {
  const one = e => { const c = getComputedStyle(e); return { cls: e.className, t: e.textContent.trim().replace(/\s+/g, ' ').slice(0, 70), color: c.color, bg: c.backgroundColor,
    bd: [c.borderTopWidth, c.borderLeftWidth, c.borderTopStyle, c.borderTopColor].join(' '), pad: c.padding, fs: c.fontSize, fw: c.fontWeight, ff: c.fontFamily.slice(0, 40), rad: c.borderTopLeftRadius, disp: c.display, margin: c.margin }; };
  const r = {};
  for (const s of ['.candidate.correction', '.candidate.addition', '.candidate.correction > .marker', '.candidate.addition > .marker', 'p.correction', 'p.addition', '.note', '.issue', 'h2', 'h3', 'a[href]:not(.self-link)', 'a.internalDFN', 'code', 'var', '#toc', '.head h1', 'p.copyright'])
    { const els = [...document.querySelectorAll(s)].filter(e => e.checkVisibility()); r[s] = { n: els.length, first: els[0] && one(els[0]) }; }
  const m = document.querySelector('.candidate.correction');
  r.markerNext = m && [m.nextElementSibling?.tagName, m.nextElementSibling?.className, m.parentElement.tagName, m.parentElement.className].join(' / ');
  r.correctionAncestorOfDel = [...document.querySelectorAll('del')].filter(d => d.closest('.correction, .addition, .amendment')).length;
  r.delWithCite = document.querySelectorAll('del[cite], ins[cite]').length;
  r.ariaLabelled = [...document.querySelectorAll('[aria-label*="Candidate"]')].slice(0, 4).map(e => e.tagName + ' ' + e.getAttribute('aria-label'));
  r.ariaLabelledN = document.querySelectorAll('[aria-label*="Candidate"]').length;
  return r;
})()`);

out.C = await ev(String.raw`(() => {
  const f = document.querySelector('fieldset.diff-ui.modify'); if (!f) return null;
  const c = getComputedStyle(f); const l = f.querySelector('label'); const lc = getComputedStyle(l); const i = f.querySelector('input'); const ic = getComputedStyle(i);
  return { n: document.querySelectorAll('fieldset.diff-ui').length, modify: document.querySelectorAll('fieldset.diff-ui.modify').length, append: document.querySelectorAll('fieldset.diff-ui.append').length,
    fieldset: { bd: c.border, pad: c.padding, margin: c.margin, disp: c.display, fs: c.fontSize, color: c.color, bg: c.backgroundColor },
    label: { fs: lc.fontSize, color: lc.color, disp: lc.display, margin: lc.margin }, input: { accent: ic.accentColor, w: i.getBoundingClientRect().width },
    labels: [...f.querySelectorAll('label')].map(x => x.textContent.trim()), legend: !!f.querySelector('legend'), target: i.getAttribute('aria-controls') };
})()`);

// D：切換
out.D = await ev(String.raw`(async () => {
  const f = document.querySelector('fieldset.diff-ui.modify'); const id = f.querySelector('input').getAttribute('aria-controls'); const tgt = document.getElementById(id);
  const cnt = () => ({ del: [...tgt.querySelectorAll('del')].filter(e => e.checkVisibility()).length, ins: [...tgt.querySelectorAll('ins')].filter(e => e.checkVisibility()).length,
    delHidden: [...tgt.querySelectorAll('del')].filter(e => e.hidden).length, insHidden: [...tgt.querySelectorAll('ins')].filter(e => e.hidden).length });
  const r = { id, start: cnt() };
  for (const k of ['current', 'future', 'both']) { f.querySelector('input.' + k).click(); await new Promise(z => setTimeout(z, 200)); r[k] = cnt();
    const d = tgt.querySelector('ins:not([hidden])'); r[k + 'InsLook'] = d && [getComputedStyle(d).color, getComputedStyle(d).textDecorationLine, getComputedStyle(d).textDecorationStyle].join(' '); }
  const a = document.querySelector('fieldset.diff-ui.append'); const aid = a.querySelector('input').getAttribute('aria-controls'); const at = document.getElementById(aid);
  r.appendStart = at.checkVisibility(); a.querySelector('input.current').click(); await new Promise(z => setTimeout(z, 200));
  r.appendCurrent = { elVisible: at.checkVisibility(), insVisible: [...at.querySelectorAll('ins')].filter(e => e.checkVisibility()).length };
  a.querySelector('input.both').click();
  return r;
})()`);

// E：AX
await send('Accessibility.enable'); await send('DOM.enable');
const doc = await send('DOM.getDocument', { depth: 0 });
out.E = {};
for (const sel of ['del', 'ins', 'li[aria-label*="Candidate"]']) {
  const q = await send('DOM.querySelector', { nodeId: doc.result.root.nodeId, selector: sel });
  if (!q.result?.nodeId) { out.E[sel] = 'none'; continue; }
  const ax = await send('Accessibility.getPartialAXTree', { nodeId: q.result.nodeId, fetchRelatives: false });
  const n = ax.result?.nodes?.[0]; out.E[sel] = n && { role: n.role?.value, name: (n.name?.value || '').slice(0, 80), ignored: n.ignored };
}

// F：forced-colors
await send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }, { name: 'prefers-color-scheme', value: 'light' }] });
await sleep(600);
out.F = await ev(String.raw`(() => {
  const g = {}; for (const e of document.querySelectorAll('del, ins')) { if (!e.checkVisibility()) continue; const c = getComputedStyle(e);
    const k = [e.tagName, c.color, c.backgroundColor, c.textDecorationLine, c.textDecorationStyle].join(' | '); g[k] = (g[k] || 0) + 1; }
  const p = getComputedStyle(document.querySelector('p')); return { groups: g, bodyText: p.color };
})()`);

writeFileSync(process.argv[2] || new URL('../captures/webrtc-amend/_wa-orig-2026-12-07.json', import.meta.url), JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
kill(); process.exit(0);
