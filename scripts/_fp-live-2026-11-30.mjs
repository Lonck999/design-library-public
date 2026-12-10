#!/usr/bin/env node
/* _fp-live-2026-11-30.mjs — 新分類候選「圖片取景由框比例＋每張圖的焦點決定」選站：真瀏覽器量頁上的圖（G-203：CSS 文字裡有 ≠ 頁面上有）
 *
 * 承 _gap-2026-11-30.sh：object-position b=6（只有 relay-passage／transit-sequence 兩份，皆附帶）／c=198、image-set( b=0／c=17。
 *   10-19 `_gap2` 的 AB 組（媒體的構圖控制）量過但從沒實測（BACKLOG 10-19 只寫了 R／T／X／AA）。
 *
 * 量（1280×900 與 390×844 各一次，light）：
 *   IMG      可見 <img>／<video>（≥ 40×40）
 *   COVER    其中 object-fit: cover
 *   CROP     COVER 裡「框比例 ≠ 原圖比例」≥ 8% 的（真的有被裁）
 *   FOCAL    CROP 裡 object-position ≠ 50% 50% 的
 *   DIST     🔴 主指標：FOCAL 的相異 object-position 值數 —— ≥ 2 ⇒ 每張圖各有焦點（一條「全站 top」的規則只會是 1）
 *   INLINE   FOCAL 裡值來自 inline style（含 var(--…) 的另計 VAR）—— 每張圖的資料帶著焦點
 *   VAR      FOCAL 的 inline style 或 class 規則用 var(--…) 讀焦點
 *   ARt      同一張圖（同一個 DOM 節點）在 1280 與 390 的框比例差 ≥ 15% 的數（框比例跟著版面層換）
 *   PICT     <picture> 裡帶 media 的 <source> 數 ——「每個尺寸各裁一張圖」的做法（本維度要取代的，G-222：不計分）
 *   ASPECT   COVER 的框是否由 aspect-ratio 決定（computed aspect-ratio ≠ auto，量 img 自己或父層）
 * 🔴 --self-test：data: 頁三組（兩張不同焦點＋aspect-ratio 框 ⇒ CROP 2 FOCAL 2 DIST 2；全部置中 ⇒ FOCAL 0；全站一條 top ⇒ DIST 1）
 * ⚠ 盲區：CSS background-image（background-position 才是焦點，不量 —— 另記）；canvas；shadow DOM；lazy 圖未載入時 naturalWidth=0 ⇒ CROP 不計
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9750 + Math.floor(Math.random() * 150);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-fp-'));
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

// 捲過整頁讓 lazy 圖載入，再回頂
const SCROLL = `(async () => { const H = document.documentElement.scrollHeight; for (let y = 0; y < Math.min(H, 20000); y += 700) { scrollTo(0, y); await new Promise(r => setTimeout(r, 120)); } scrollTo(0, 0); await new Promise(r => setTimeout(r, 600)); return H; })()`;

const SCAN = String.raw`(() => {
  window.__fpId = window.__fpId || 0;
  const els = [...document.querySelectorAll('img, video')];
  const out = { img: 0, cover: 0, crop: 0, focal: 0, inline: 0, varr: 0, aspect: 0, vals: {}, ex: [], frames: {} };
  for (const el of els) {
    const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
    if (r.width < 40 || r.height < 40 || cs.display === 'none' || cs.visibility === 'hidden') continue;
    out.img++;
    if (!el.dataset.fpid) el.dataset.fpid = String(++window.__fpId);
    out.frames[el.dataset.fpid] = r.width / r.height;
    if (cs.objectFit !== 'cover') continue;
    out.cover++;
    const p = el.parentElement; const pcs = p ? getComputedStyle(p) : null;
    if (cs.aspectRatio !== 'auto' || (pcs && pcs.aspectRatio !== 'auto')) out.aspect++;
    const nw = el.naturalWidth || el.videoWidth, nh = el.naturalHeight || el.videoHeight;
    if (!nw || !nh) continue;
    const ratio = (r.width / r.height) / (nw / nh);
    if (Math.abs(ratio - 1) < 0.08) continue;
    out.crop++;
    const pos = cs.objectPosition;
    if (pos === '50% 50%') continue;
    out.focal++;
    out.vals[pos] = (out.vals[pos] || 0) + 1;
    const st = el.getAttribute('style') || '';
    if (/object-position|--/.test(st)) out.inline++;
    if (/var\(--/.test(st) || /--[\w-]*(focal|focus|pos|x|y)/i.test(st)) out.varr++;
    if (out.ex.length < 4) out.ex.push((el.className && typeof el.className === 'string' ? el.className.slice(0, 40) : el.tagName) + ' @' + pos + (st ? ' style=' + st.slice(0, 60) : ''));
  }
  out.pict = document.querySelectorAll('picture source[media]').length;
  out.dist = Object.keys(out.vals).length;
  // 樣式表裡讀 var() 的 object-position
  let sheetVar = 0, blocked = 0;
  const walk = rs => { for (const x of rs) { if (x.style && /var\(/.test(x.style.objectPosition || '')) sheetVar++; if (x.cssRules) { try { walk(x.cssRules); } catch {} } } };
  for (const s of document.styleSheets) { try { walk(s.cssRules); } catch { blocked++; } }
  out.sheetVar = sheetVar; out.blocked = blocked;
  return out;
})()`;

async function at(w, h, mobile) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
  await sleep(900);
  return ev(SCAN);
}
async function run(url) {
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url });
  await sleep(url.startsWith('data:') ? 800 : +(process.env.WAIT || 7000));
  if (!url.startsWith('data:')) await ev(SCROLL);
  const d = await at(1280, 900, false);
  if (!d || d.img === undefined) return { err: String(JSON.stringify(d)).slice(0, 200) };
  const m = await at(390, 844, true);
  let art = 0;
  if (m && m.frames) for (const [k, v] of Object.entries(d.frames)) { const v2 = m.frames[k]; if (v2 && Math.abs(v / v2 - 1) >= 0.15) art++; }
  return { ...d, art, m };
}

const svg = (w, h) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="red"/></svg>`);
const page = (css, imgs) => 'data:text/html,' + encodeURIComponent(`<style>.f{width:300px;aspect-ratio:1}.f img{width:100%;height:100%;object-fit:cover;display:block}${css}</style><body>${imgs}`);
const SELF = [
  ['self:focal2', page('', `<div class=f><img src="${svg(800, 400)}" style="object-position:20% 30%"></div><div class=f><img src="${svg(800, 400)}" style="object-position:80% 10%"></div>`), { crop: 2, focal: 2, dist: 2, inline: 2 }],
  ['self:center', page('', `<div class=f><img src="${svg(800, 400)}"></div><div class=f><img src="${svg(800, 400)}"></div>`), { crop: 2, focal: 0 }],
  ['self:sitetop', page('.f img{object-position:top}', `<div class=f><img src="${svg(800, 400)}"></div><div class=f><img src="${svg(400, 800)}"></div>`), { crop: 2, focal: 2, dist: 1, inline: 0 }],
];
const args = process.argv.slice(2);
const urls = args.includes('--self-test') ? SELF : args.map(u => [u, u, null]);
let bad = 0;
for (const [label, url, exp] of urls) {
  let r; try { r = await Promise.race([run(url), sleep(60000).then(() => ({ err: 'timeout 60s' }))]); } catch (e) { console.log(`✗ ${label} ${e.message}`); if (exp) bad++; continue; }
  if (r.err) { console.log(`✗ ${label} ${r.err}`); if (exp) bad++; continue; }
  let mark = '';
  if (exp) { const ok = Object.entries(exp).every(([k, v]) => r[k] === v); mark = ok ? '✓ ' : '✗ '; if (!ok) bad++; }
  const mm = r.m || {};
  console.log(`${mark}${label.slice(0, 44).padEnd(44)} IMG=${r.img} COVER=${r.cover} CROP=${r.crop} FOCAL=${r.focal} DIST=${r.dist} INLINE=${r.inline} VAR=${r.varr} sheetVar=${r.sheetVar} ASPECT=${r.aspect} ART=${r.art} PICT=${r.pict} blocked=${r.blocked} ｜390: CROP=${mm.crop} FOCAL=${mm.focal} DIST=${mm.dist}`);
  if (r.dist) console.log(`     vals: ${Object.entries(r.vals).slice(0, 8).map(([k, v]) => k + '×' + v).join(' ｜ ')}`);
  if (process.env.V && r.ex.length) console.log(`     ex: ${r.ex.join(' ｜ ')}`);
}
kill();
process.exit(bad ? 1 : 0);
