#!/usr/bin/env node
/* _ds-live-2026-11-09.mjs — 新分類候選實測：filter: drop-shadow() 在頁面上「真的畫在非矩形輪廓上」的有幾個。
 *
 * G-203：CSS 文字裡有 ≠ 頁面上有。Tailwind 的 .drop-shadow-* 工具類會讓 capture 數字膨脹，
 * 所以這支只數「可見、computed filter 含 drop-shadow」的元素，並依輪廓分類：
 *   SVG   元素本身或唯一子元素是 svg（輪廓＝向量形狀）
 *   IMG   img / picture / 背景圖（輪廓＝透明 PNG 的 alpha）
 *   CLIP  自己或子孫有 clip-path / mask（box-shadow 會被裁掉，只有 drop-shadow 跟得上）
 *   TAIL  ::before/::after 是箭頭（border 三角或 clip-path 或 rotate）—— 泡泡＋尾巴共用一道影子
 *   TEXT  文字（無背景）—— drop-shadow 當 text-shadow 用
 *   BOX   上面都不是：矩形盒子，等同 box-shadow（不算識別度）
 * ⚠ 盲區（G-207）：shadow DOM 內、iframe 內、canvas 不數；只量 1280 寬，捲動 4 屏觸發 lazy。
 * 用法：node scripts/_ds-live-2026-11-09.mjs <url> [url...]
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9600 + Math.floor(Math.random() * 150);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-ds-'));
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

await send('Page.enable');
const urls = process.argv.slice(2);
for (const url of urls) {
  try {
    await send('Page.navigate', { url });
    await sleep(6000);
    for (let i = 1; i <= 4; i++) { await ev(`scrollTo(0, innerHeight*${i})`); await sleep(500); }
    await ev('scrollTo(0,0)'); await sleep(500);
    const r = await ev(`(() => {
      const out = { SVG: 0, IMG: 0, CLIP: 0, TAIL: 0, TEXT: 0, BOX: 0 }; const ex = {};
      const isTail = (el, pe) => { const cs = getComputedStyle(el, pe); if (cs.content === 'none' || cs.display === 'none') return false;
        const w = parseFloat(cs.width) || 0, h = parseFloat(cs.height) || 0;
        const tri = ['Top','Right','Bottom','Left'].filter(s => parseFloat(cs['border'+s+'Width']) > 0 && cs['border'+s+'Color'].includes('0, 0, 0, 0') || cs['border'+s+'Color'] === 'transparent').length >= 2 && w < 2 && h < 2;
        return tri || (cs.clipPath !== 'none' && w < 60) || (/matrix\\(0\\.7/.test(cs.transform) && w < 40); };
      for (const el of document.querySelectorAll('body *')) {
        const cs = getComputedStyle(el); if (!cs.filter.includes('drop-shadow')) continue;
        const b = el.getBoundingClientRect(); if (b.width < 2 || b.height < 2 || cs.visibility === 'hidden' || +cs.opacity === 0) continue;
        const tag = el.tagName.toLowerCase(); let k;
        const kids = el.children;
        if (tag === 'svg' || el.closest('svg') || (kids.length === 1 && kids[0].tagName.toLowerCase() === 'svg')) k = 'SVG';
        else if (tag === 'img' || tag === 'picture' || (kids.length === 1 && /^(img|picture)$/i.test(kids[0].tagName)) || (cs.backgroundImage.includes('url(') && cs.backgroundColor === 'rgba(0, 0, 0, 0)')) k = 'IMG';
        else if (cs.clipPath !== 'none' || cs.maskImage !== 'none' || el.querySelector('[style*=clip-path]') || [...el.querySelectorAll('*')].slice(0, 200).some(d => getComputedStyle(d).clipPath !== 'none')) k = 'CLIP';
        else if (isTail(el, '::before') || isTail(el, '::after') || [...el.querySelectorAll('*')].slice(0, 200).some(c => { const cn = (c.getAttribute('class') || ''); const cb = c.getBoundingClientRect();
          return (/(^|[-_ ])(arrow|tail|caret|tip)([-_ ]|$)/i.test(cn) && cb.width > 0 && cb.width < 40 && getComputedStyle(c).display !== 'none') || ((c.children.length === 0) && (isTail(c, '::before') || isTail(c, '::after'))); })) k = 'TAIL';
        else if (cs.backgroundColor === 'rgba(0, 0, 0, 0)' && !cs.backgroundImage.includes('gradient') && el.textContent.trim().length > 0 && el.children.length < 3) k = 'TEXT';
        else k = 'BOX';
        out[k]++; (ex[k] ||= []).length < 3 && ex[k].push(tag + '.' + (el.className + '').slice(0, 40) + ' ' + Math.round(b.width) + 'x' + Math.round(b.height) + ' f=' + cs.filter.slice(0, 70));
      }
      return { out, ex, title: document.title.slice(0, 50) };
    })()`);
    const o = r.out || {}; const sil = (o.SVG||0)+(o.IMG||0)+(o.CLIP||0)+(o.TAIL||0);
    console.log(`\n== ${url}  「${r.title}」  非矩形輪廓=${sil}  ` + JSON.stringify(o));
    for (const [k, v] of Object.entries(r.ex || {})) for (const s of v) console.log(`   ${k.padEnd(4)} ${s}`);
  } catch (e) { console.log(`\n== ${url}  ERROR ${e.message}`); }
}
kill(); process.exit(0);
