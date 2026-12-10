#!/usr/bin/env node
/* _hq-live-2026-11-25.mjs — 新分類候選「依視窗高度分支」選站：真瀏覽器量頁面上的高度查詢（G-203：CSS 文字裡有 ≠ 頁面上有）
 *
 * 承 _gap-2026-11-25.sh DE：`@media` 高度查詢 bundle=0／capture=257（flip-axis 84、airbnb 39、patternfly 30、retool 19、primer 10…多站）。
 *
 * 量（兩個視窗：TALL 1280×900、SHORT 1280×560；Emulation.setEmulatedMedia light）：
 *   RULES      樣式表裡「條件含 height」的 @media 底下的 style rule 數（含巢狀）
 *   SITES      其中 selector 在本頁選得到「可見元素」的規則數（＝頁上真的有人吃這條）
 *   LIVE_T/S   TALL／SHORT 時，條件成立的高度規則所選中的可見元素數
 *   FLIPS      同一元素在 TALL 與 SHORT 之間「被不同組高度規則選中」的數量（＝有分支、不是只有一邊）
 *   PROPS      頁上有選中元素的高度規則裡，最常見的屬性（看它拿高度來決定什麼：sticky？display？留白？）
 * 🔴 --self-test：data: 頁兩組（有 min-height 分支 ⇒ LIVE_T=1 LIVE_S=0 FLIPS=1；只有 min-width ⇒ RULES=0）
 * ⚠ 盲區：跨網域樣式表讀不到（blocked）；shadow DOM 不數；@container 高度查詢不算；JS 用 innerHeight 分支的看不到
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9750 + Math.floor(Math.random() * 150);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-hq-'));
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
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); return r.result?.result?.value ?? r.result; };

// 回傳每條高度規則選中的「可見元素索引」（以 querySelectorAll('*') 的序號當身分）＋目前 matchMedia
const SCAN = String.raw`(() => {
  const HQ = /\((?:max-|min-)?height\b|height\s*[<>]/i;
  const all = [...document.querySelectorAll('*')]; const idx = new Map(all.map((e, i) => [e, i]));
  const vis = el => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden'; };
  let blocked = 0; const rules = [];
  const walk = (rs, conds) => { for (const r of rs) {
      if (r.styleSheet) { try { walk(r.styleSheet.cssRules, conds); } catch { blocked++; } continue; }
      if (r.media && r.cssRules && r.constructor.name === 'CSSMediaRule') { walk(r.cssRules, conds.concat(r.conditionText || r.media.mediaText)); continue; }
      if (r.selectorText && r.style && conds.some(c => HQ.test(c))) rules.push({ sel: r.selectorText, conds, props: [...r.style].filter(p => !p.startsWith('--')).slice(0, 12) });
      if (r.cssRules) walk(r.cssRules, conds);
  } };
  for (const s of document.styleSheets) { try { walk(s.cssRules, []); } catch { blocked++; } }
  const out = rules.map(r => {
    let els = []; try { els = [...document.querySelectorAll(r.sel)].filter(vis).map(e => idx.get(e)); } catch {}
    return { sel: r.sel.slice(0, 70), conds: r.conds.join(' ∧ ').slice(0, 120), on: r.conds.every(c => matchMedia(c).matches), els, props: r.props };
  });
  return { blocked, rules: out, ih: innerHeight, iw: innerWidth };
})()`;

async function metrics(w, h) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
  await sleep(700);
  return ev(SCAN);
}

async function run(url) {
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url });
  await sleep(url.startsWith('data:') ? 800 : 9000);
  const T = await metrics(1280, 900), S = await metrics(1280, 560);
  if (!T?.rules || !S?.rules) return { err: JSON.stringify(T).slice(0, 200) };
  const live = R => { const s = new Set(); R.rules.forEach(r => r.on && r.els.forEach(e => s.add(e))); return s; };
  const lt = live(T), ls = live(S);
  // FLIPS：元素在 TALL 與 SHORT 被選中的高度規則集合不同
  const sig = R => { const m = new Map(); R.rules.forEach((r, i) => r.on && r.els.forEach(e => m.set(e, (m.get(e) || '') + i + ','))); return m; };
  const st = sig(T), ss = sig(S); let flips = 0;
  for (const e of new Set([...st.keys(), ...ss.keys()])) if ((st.get(e) || '') !== (ss.get(e) || '')) flips++;
  const sites = T.rules.filter(r => r.els.length).length;
  const props = {}; T.rules.filter(r => r.els.length).forEach(r => r.props.forEach(p => props[p] = (props[p] || 0) + 1));
  const conds = {}; T.rules.filter(r => r.els.length).forEach(r => conds[r.conds] = (conds[r.conds] || 0) + 1);
  const ex = T.rules.filter(r => r.els.length).slice(0, 4).map(r => `${r.sel} @ ${r.conds}`);
  return { rules: T.rules.length, sites, lt: lt.size, ls: ls.size, flips, blocked: T.blocked,
    props: Object.entries(props).sort((a, b) => b[1] - a[1]).slice(0, 8), conds: Object.entries(conds).sort((a, b) => b[1] - a[1]).slice(0, 4), ex };
}

const SELF = [
  ['self:height', 'data:text/html,' + encodeURIComponent(`<style>.s{height:40px;background:red}@media (min-height:700px){.s{position:sticky;top:0}}</style><body><div class=s>x</div>`), { lt: 1, ls: 0, flips: 1 }],
  ['self:width-only', 'data:text/html,' + encodeURIComponent(`<style>.s{height:40px}@media (min-width:700px){.s{position:sticky;top:0}}</style><body><div class=s>x</div>`), { rules: 0 }],
];
const args = process.argv.slice(2);
const urls = args.includes('--self-test') ? SELF : args.map(u => [u, u, null]);
let bad = 0;
for (const [label, url, exp] of urls) {
  let r; try { r = await run(url); } catch (e) { console.log(`✗ ${label} ${e.message}`); continue; }
  if (r.err) { console.log(`✗ ${label} ${r.err}`); continue; }
  let mark = '';
  if (exp) { const ok = Object.entries(exp).every(([k, v]) => r[k] === v); mark = ok ? '✓ ' : '✗ '; if (!ok) bad++; }
  console.log(`${mark}${label.slice(0, 52).padEnd(52)} RULES=${r.rules} SITES=${r.sites} LIVE_T=${r.lt} LIVE_S=${r.ls} FLIPS=${r.flips} blocked=${r.blocked}`);
  if (r.props.length) console.log(`     props: ${r.props.map(([p, n]) => p + ':' + n).join(' ')}`);
  if (r.conds.length) console.log(`     conds: ${r.conds.map(([c, n]) => c + '×' + n).join(' ｜ ')}`);
  if (r.ex.length) console.log(`     ex: ${r.ex.join(' ｜ ')}`);
}
kill();
process.exit(bad ? 1 : 0);
