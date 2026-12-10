#!/usr/bin/env node
/* _tsg-claims-2026-11-24.mjs — turn-signal 的主張（每條對應 README「紅線」一行）
 *
 * 用法：node scripts/_tsg-claims-2026-11-24.mjs [bundleDir]   （預設 bundles/turn-signal；負向控制傳暫存副本）
 *       SHOW=1 印每條的量測值
 *
 * 靜態（讀 CSS 文字）：
 *   T1  整份 CSS 沒有 [dir 選擇器；每條含 :dir( 的規則只宣告自訂屬性（--*）
 *   T2  沒有物理起點終點：left:/right:/margin|padding|border-left|right/text-align:left|right/float:left|right/inset-inline 以外的 inset 左右
 * 動態（Chrome，file://examples/ui-kit.html，light、1280×900；T3 另量 390）：
 *   T3  無橫向溢出：documentElement.scrollWidth ≤ clientWidth（1280 與 390）
 *   T4  箭頭：RTL 內容的 .ts-arrow computed scale = "-1 1"；#ts-island（dir=ltr lang=en）與 kit ltr 欄的箭頭不翻
 *   T5  反事實（原站寫法）：在孤島裡插 Tailwind 的 :where(:dir(rtl),[dir=rtl],[dir=rtl] *) 規則 ⇒ 孤島裡被翻（-1）；
 *       同一個孤島插純 :dir(rtl) 規則 ⇒ 不翻 —— 證明「只用 :dir()」那條紅線有作用
 *   T6  箭頭面板：kit 兩欄多邊形互為鏡像（x → w − x，±1.5px）；尖端那一側的內距 = 88px、起點 = 44px（兩欄都是）
 *   T7  箭頭面板文字不出多邊形（每行上下緣處的多邊形邊界 vs 字的左右；主頁＋兩欄）
 *   T8  淡出：起點時 track 無 data-fade-start、有 data-fade-end；RTL 的 mask 角度 270deg、LTR 90deg
 *   T9  按「下一個」後：RTL 軌道 scrollLeft < 0（往終點＝左邊走）、出現 data-fade-start、第 2 項的 inline 起點（右緣）對齊軌道右緣 ±2
 *   T10 字族跟 :lang 走：阿拉伯文卡片標題含 Geeza Pro；孤島（lang=en）不含 Geeza Pro；zh 說明區含 PingFang
 *   T11 reduced-motion：.ts-cue animationName = none
 *   T12 header：RTL 時 logo 在最右（右緣 = inner 右緣 − 48 ±2）、EN 在最左（左緣 = inner 左緣 ＋ 48 ±2）；主按鈕在次按鈕右邊
 *   T13 平台事實：Chrome UA 讓 div／p computed unicode-bidi = isolate、span = normal（_rtl-live BIDI=117 的來源）
 *   T14 數字的符號位置（只記錄、不判對錯）：「+50」「%99」裡符號字元的 x 在數字的哪一側（DUMP=1 另存放大裁圖）
 *   T16 components.bundle.js 不收 dir／rtl／flip 參數、不讀 direction、不拿 scrollLeft 比大小；用 Math.abs(scrollLeft) 與 scrollIntoView inline:start
 *   T17 kit 兩欄 class 序列完全相同
 *   T18 forced-colors 下 .ts-card／.ts-chip／.ts-quote／.ts-stat／.ts-promo 全部有可見邊框（verify-forced-colors 的 [class*=card] 會抓到 BEM 子元素）
 *   T15 推廣卡：RTL（主頁＋kit rtl 欄）漸層 120deg、光暈 at 88%；LTR 欄 240deg、12%（以原站 ar 頁為準，ltr 是它的鏡像）
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, readFileSync, readdirSync, statSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIR = path.resolve(process.argv[2] || path.join(__dirname, '..', 'bundles', 'turn-signal'));
const SHOW = !!process.env.SHOW;
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9150 + Math.floor(Math.random() * 140);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-tsg-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--headless=new', '--no-first-run', '--window-size=1280,900', '--hide-scrollbars', '--allow-file-access-from-files'], { stdio: 'ignore' });
let closed = false;
const kill = () => { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} };
process.on('exit', kill); for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { kill(); process.exit(1); });
const sleep = ms => new Promise(r => setTimeout(r, ms));

const results = [];
const claim = (id, ok, detail) => { results.push({ id, ok: !!ok, detail }); };

try {
  // ── 靜態 ──
  const cssFiles = [];
  const walkDir = d => { for (const f of readdirSync(d)) { const p = path.join(d, f); if (statSync(p).isDirectory()) walkDir(p); else if (p.endsWith('.css')) cssFiles.push(p); } };
  walkDir(DIR);
  const css = cssFiles.map(f => readFileSync(f, 'utf8')).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
  const attrDir = (css.match(/\[dir\b/g) || []).length;
  const dirRules = [...css.matchAll(/([^{}]*:dir\([^)]*\)[^{]*)\{([^}]*)\}/g)].map(m => ({ sel: m[1].trim(), body: m[2].trim() }));
  const badDirRules = dirRules.filter(r => r.body.split(';').map(s => s.trim()).filter(Boolean).some(d => !d.startsWith('--')));
  claim('T1', attrDir === 0 && dirRules.length >= 4 && badDirRules.length === 0, `[dir 選擇器 ${attrDir}；:dir() 規則 ${dirRules.length}；含非 token 宣告 ${badDirRules.length} ${badDirRules.map(r => r.sel).join(' | ')}`);
  const PHYS = /(?:^|[;{\s])(?:left|right)\s*:|(?:margin|padding|border)-(?:left|right)\b|text-align\s*:\s*(?:left|right)\b|float\s*:\s*(?:left|right)\b|border-(?:top|bottom)-(?:left|right)-radius/g;
  const phys = css.match(PHYS) || [];
  claim('T2', phys.length === 0, `物理起點終點宣告 ${phys.length} ${phys.slice(0, 5).join(' ')}`);
  const js = readFileSync(path.join(DIR, 'components', 'components.bundle.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  const dirParam = js.match(/txt\(o,\s*'(dir|rtl|flip|direction)'/g) || [];
  const dirRead = js.match(/\.direction\b|getAttribute\('dir'\)|\.dir\b|scrollLeft\s*[<>]/g) || [];
  claim('T16', dirParam.length === 0 && dirRead.length === 0 && /Math\.abs\(track\.scrollLeft\)/.test(js) && /inline:\s*'start'/.test(js), `方向參數 ${dirParam.length}；讀方向／scrollLeft 比大小 ${dirRead.length} ${dirRead.join(' ')}`);

  // ── 動態 ──
  async function ws() { for (let i = 0; i < 60; i++) { try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); const p = l.find(x => x.type === 'page'); if (p) return p.webSocketDebuggerUrl; } catch {} await sleep(300); } throw new Error('no chrome'); }
  const sock = new WebSocket(await ws()); await new Promise(r => sock.addEventListener('open', r));
  let id = 0; const pend = new Map();
  sock.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result?.result?.value; };
  const URL_ = pathToFileURL(path.join(DIR, 'examples', 'ui-kit.html')).href;
  await send('Page.enable'); await send('Runtime.enable');
  async function load(w, media = []) {
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: 900, deviceScaleFactor: 1, mobile: false });
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }, ...media] });
    await send('Page.navigate', { url: URL_ }); await sleep(1200);
  }
  const safe = async (idd, fn) => { try { await fn(); } catch (e) { claim(idd, false, '腳本例外 ' + String(e.message || e).slice(0, 200)); } };

  // T3
  await safe('T3', async () => {
    const o = [];
    for (const w of [1280, 390]) { await load(w); o.push(await ev(`(() => { const d = document.documentElement; let worst = null, wr = 0; for (const el of document.querySelectorAll('body *')) { const r = el.getBoundingClientRect(); const over = Math.max(r.right - d.clientWidth, -r.left); if (over > wr && getComputedStyle(el).position !== 'fixed') { let p = el.parentElement, clipped = false; while (p && p !== document.body) { const o = getComputedStyle(p).overflowX; if (o !== 'visible') { clipped = true; break; } p = p.parentElement; } if (!clipped) { wr = over; worst = el.className || el.tagName; } } } return { w: ${w}, sw: d.scrollWidth, cw: d.clientWidth, worst: String(worst).slice(0, 60), wr: Math.round(wr) }; })()`)); }
    claim('T3', o.every(x => x.sw <= x.cw), o.map(x => `${x.w}: scrollWidth ${x.sw}／client ${x.cw}（最溢出 ${x.worst} ${x.wr}px）`).join('；'));
  });
  await load(1280);
  // T4
  await safe('T4', async () => {
    const r = await ev(`(() => { const sc = el => getComputedStyle(el).scale;
      const main = [...document.querySelectorAll('main .ts-cards .ts-arrow')].map(sc);
      const island = [...document.querySelectorAll('#ts-island .ts-arrow')].map(sc);
      const ltr = [...document.querySelectorAll('[data-col=ltr] .ts-arrow')].map(sc);
      const rtl = [...document.querySelectorAll('[data-col=rtl] .ts-arrow')].map(sc);
      return { main, island, ltr, rtl }; })()`);
    const flip = v => v === '-1 1'; const plain = v => v === '1' || v === 'none' || v === '1 1';
    claim('T4', r.main.length === 6 && r.main.every(flip) && r.rtl.length && r.rtl.every(flip) && r.island.length === 1 && r.island.every(plain) && r.ltr.length && r.ltr.every(plain), JSON.stringify(r));
  });
  // T5
  await safe('T5', async () => {
    const r = await ev(`(() => { const st = document.createElement('style');
      st.textContent = '.tw-flip:where(:dir(rtl),[dir=rtl],[dir=rtl] *){scale:-1 1} .pure-flip:dir(rtl){scale:-1 1}';
      document.head.append(st); const isl = document.querySelector('#ts-island');
      const a = document.createElement('span'); a.className = 'tw-flip'; a.textContent = '→'; const b = document.createElement('span'); b.className = 'pure-flip'; b.textContent = '→';
      isl.append(a, b); const out = { tw: getComputedStyle(a).scale, pure: getComputedStyle(b).scale, islandDir: getComputedStyle(isl).direction }; a.remove(); b.remove(); st.remove(); return out; })()`);
    claim('T5', r.tw === '-1 1' && (r.pure === 'none' || r.pure === '1') && r.islandDir === 'ltr', `孤島 direction=${r.islandDir}；Tailwind 原寫法 scale=${r.tw}（翻了＝錯）；純 :dir(rtl) scale=${r.pure}`);
  });
  // T6 T7
  const CHEV = String.raw`(sel) => { const out = []; for (const el of document.querySelectorAll(sel)) { const cs = getComputedStyle(el); const R = el.getBoundingClientRect();
      const pts = [...cs.clipPath.matchAll(/(-?[\d.]+)(px|%)\s+(-?[\d.]+)(px|%)/g)].map(m => [m[2] === '%' ? R.width * m[1] / 100 : +m[1], m[4] === '%' ? R.height * m[3] / 100 : +m[3]]);
      const span = y => { const xs = []; for (let i = 0; i < pts.length; i++) { const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length]; if ((y1 <= y && y < y2) || (y2 <= y && y < y1)) xs.push(x1 + (y - y1) * (x2 - x1) / (y2 - y1)); } xs.sort((a, b) => a - b); return [xs[0], xs[xs.length - 1]]; };
      let worst = -1e9; const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n;
      while ((n = tw.nextNode())) { if (!n.textContent.trim()) continue; const rg = document.createRange(); rg.selectNodeContents(n);
        for (const r of rg.getClientRects()) { if (r.width < 2) continue; for (const y of [r.top - R.top + .5, r.bottom - R.top - .5]) { const [l, rr] = span(Math.min(Math.max(y, .5), R.height - .5)); worst = Math.max(worst, l - (r.left - R.left), (r.right - R.left) - rr); } } }
      const tipRight = pts.some(([x, y]) => Math.abs(y - R.height / 2) < 1 && x > R.width - 1);
      out.push({ dir: cs.direction, w: R.width, pts, pl: parseFloat(cs.paddingLeft), pr: parseFloat(cs.paddingRight), tipRight, worst: Math.round(worst) }); } return out; }`;
  await safe('T6', async () => {
    const [a] = await ev(`(${CHEV})('[data-col=rtl] .ts-chevron')`); const [e] = await ev(`(${CHEV})('[data-col=ltr] .ts-chevron')`);
    const mirror = a.pts.length === e.pts.length && e.pts.every(([x, y]) => a.pts.some(([ax, ay]) => Math.abs(ax - (a.w - x * a.w / e.w)) <= 1.5 && Math.abs(ay - y) <= 1.5));
    const tipPad = c => c.tipRight ? [c.pr, c.pl] : [c.pl, c.pr];
    const [at, as] = tipPad(a), [et, es] = tipPad(e);
    claim('T6', mirror && !a.tipRight && e.tipRight && at === 88 && as === 44 && et === 88 && es === 44, `鏡像 ${mirror}；rtl 尖端在${a.tipRight ? '右' : '左'} 尖端側內距 ${at}／起點 ${as}；ltr 尖端在${e.tipRight ? '右' : '左'} ${et}／${es}`);
  });
  await safe('T7', async () => {
    const all = await ev(`(${CHEV})('.ts-chevron')`);
    claim('T7', all.length === 3 && all.every(c => c.worst <= 0), all.map(c => `${c.dir} 最差 ${c.worst}px`).join('；') + '（>0 ＝字出了多邊形）');
  });
  // T8 T9
  await safe('T8', async () => {
    const r = await ev(`(() => { const t = document.querySelector('#ts-rail-main .ts-rail__track'); const k = [...document.querySelectorAll('[data-col] .ts-rail__track')];
      return { start: t.hasAttribute('data-fade-start'), end: t.hasAttribute('data-fade-end'), sl: t.scrollLeft, maskMain: getComputedStyle(t).maskImage.slice(0, 40), kit: k.map(x => getComputedStyle(x).direction + ':' + getComputedStyle(x).maskImage.slice(0, 30)) }; })()`);
    const rtlOk = /270deg/.test(r.maskMain), kitOk = r.kit.some(s => s.startsWith('rtl') && /270deg/.test(s)) && r.kit.some(s => s.startsWith('ltr') && /90deg/.test(s) && !/270deg/.test(s));
    claim('T8', !r.start && r.end && rtlOk && kitOk, JSON.stringify(r));
  });
  await safe('T9', async () => {
    await ev(`document.querySelector('#ts-rail-main .ts-rail__btn--next').click(); new Promise(r => setTimeout(r, 1500))`);
    const r = await ev(`(() => { const t = document.querySelector('#ts-rail-main .ts-rail__track'); const tr = t.getBoundingClientRect(); const it = t.children[1].getBoundingClientRect();
      return { sl: Math.round(t.scrollLeft), start: t.hasAttribute('data-fade-start'), d: Math.round(tr.right - it.right), prevDisabled: document.querySelector('#ts-rail-main .ts-rail__btn--prev').disabled }; })()`);
    claim('T9', r.sl < 0 && r.start && Math.abs(r.d) <= 2 && !r.prevDisabled, JSON.stringify(r));
  });
  await load(1280);
  // T10
  await safe('T10', async () => {
    const r = await ev(`(() => ({ ar: getComputedStyle(document.querySelector('main .ts-card__title')).fontFamily, island: getComputedStyle(document.querySelector('#ts-island .ts-quote__text')).fontFamily, zh: getComputedStyle(document.querySelector('#kit-mirror > p')).fontFamily }))()`);
    claim('T10', /Geeza Pro/.test(r.ar) && !/Geeza Pro/.test(r.island) && /PingFang/.test(r.zh), JSON.stringify(r));
  });
  // T12
  await safe('T12', async () => {
    const r = await ev(`(() => { const R = s => document.querySelector(s).getBoundingClientRect(); const inner = R('.ts-header__inner'), brand = R('.ts-header .ts-brand'), loc = R('.ts-header .ts-locale'), pri = R('.ts-header .ts-btn--primary'), ter = R('.ts-header .ts-btn--tertiary');
      return { brandGap: Math.round(inner.right - 48 - brand.right), locGap: Math.round(loc.left - inner.left - 48), priRightOfTer: pri.left > ter.left }; })()`);
    claim('T12', Math.abs(r.brandGap) <= 2 && Math.abs(r.locGap) <= 2 && r.priRightOfTer, JSON.stringify(r));
  });
  // T13
  await safe('T13', async () => {
    const r = await ev(`(() => { const d = document.createElement('div'), p = document.createElement('p'), s = document.createElement('span'); document.body.append(d, p, s); const o = [d, p, s].map(e => getComputedStyle(e).unicodeBidi); d.remove(); p.remove(); s.remove(); return o; })()`);
    claim('T13', r[0] === 'isolate' && r[1] === 'isolate' && r[2] === 'normal', `div／p／span = ${r.join('／')}`);
  });
  // T14（記錄）
  await safe('T14', async () => {
    const r = await ev(`(() => [...document.querySelectorAll('main .ts-stat__num')].map(el => { const n = el.firstChild; const t = n.textContent; const at = i => { const rg = document.createRange(); rg.setStart(n, i); rg.setEnd(n, i + 1); const b = rg.getBoundingClientRect(); return b.left + b.width / 2; };
      const si = t.search(/[+%]/); const di = t.search(/[0-9]/); if (si < 0) return t + '：無符號'; return t + '：符號在數字' + (at(si) < at(di) ? '左' : '右') + '側'; }))()`);
    claim('T14', true, r.join('；'));
    if (process.env.DUMP) {
      const rects = await ev(`[...document.querySelectorAll('main .ts-stat__num')].map(el => { const b = el.getBoundingClientRect(); return { x: b.left + scrollX, y: b.top + scrollY, w: b.width, h: b.height }; })`);
      const { writeFileSync } = await import('node:fs');
      for (const [i, c] of rects.entries()) {
        const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: c.x - 4, y: c.y - 4, width: c.w + 8, height: c.h + 8, scale: 3 } });
        const f = path.join(process.env.TMPDIR || '/tmp', `tsg-stat-${i}.png`); writeFileSync(f, Buffer.from(shot.result.data, 'base64')); console.log('DUMP', f);
      }
    }
  });
  // T15
  await safe('T15', async () => {
    const r = await ev(`(() => ['#ts-promo-main', '[data-col=rtl] .ts-promo', '[data-col=ltr] .ts-promo'].map(s => { const el = document.querySelector(s); const bi = getComputedStyle(el).backgroundImage; return { s, dir: getComputedStyle(el).direction, ang: (bi.match(/linear-gradient\\((\\d+)deg/) || [])[1], glow: (bi.match(/at ([\\d.]+)% 10%/) || [])[1] }; }))()`);
    const ok = r[0].ang === '120' && r[0].glow === '88' && r[1].ang === '120' && r[1].glow === '88' && r[2].ang === '240' && r[2].glow === '12';
    claim('T15', ok, JSON.stringify(r));
  });
  // T17：kit 兩欄 class 序列相同（同一份 markup，只差外層 dir／lang 與文字）
  await safe('T17', async () => {
    const r = await ev(`(() => ['rtl', 'ltr'].map(d => [...document.querySelectorAll('[data-col=' + d + '] *')].filter(e => !e.closest('.kit-cap')).map(e => e.tagName + '.' + (e.getAttribute('class') || '') + (e.hasAttribute('dir') ? '[dir]' : '')).join('|')))()`);
    claim('T17', r[0] === r[1] && r[0].length > 200, `rtl ${r[0].length} 字／ltr ${r[1].length} 字${r[0] === r[1] ? '，相同' : '，不同'}`);
  });
  // T18：forced-colors 下真的卡片類元件（.ts-card／.ts-chip／.ts-quote／.ts-stat／.ts-promo）都有可見邊框
  //      —— verify-forced-colors 用 [class*="card"] 會抓到 BEM 子元素（__title、__desc、ts-cards 清單），那個 0/1 不代表元件沒邊界
  await safe('T18', async () => {
    await load(1280, [{ name: 'forced-colors', value: 'active' }]);
    const r = await ev(`(() => { const out = {}; for (const s of ['.ts-card', '.ts-chip', '.ts-quote', '.ts-stat', '.ts-promo']) { const els = [...document.querySelectorAll(s)]; out[s] = els.filter(el => { const cs = getComputedStyle(el); const w = parseFloat(cs.borderTopWidth); const m = cs.borderTopColor.match(/[\\d.]+/g) || []; const a = m.length > 3 ? +m[3] : 1; return w > 0 && a > 0.1; }).length + '/' + els.length; } out.forced = matchMedia('(forced-colors: active)').matches; return out; })()`);
    await load(1280);
    claim('T18', r.forced && Object.entries(r).filter(([k]) => k !== 'forced').every(([, v]) => { const [a, b] = v.split('/'); return a === b && +b > 0; }), JSON.stringify(r));
  });
  // T11
  await safe('T11', async () => {
    await load(1280, [{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    const r = await ev(`getComputedStyle(document.querySelector('.ts-cue')).animationName`);
    await load(1280);
    const r2 = await ev(`getComputedStyle(document.querySelector('.ts-cue')).animationName`);
    claim('T11', r === 'none' && r2 !== 'none', `reduce=${r}／一般=${r2}`);
  });
} catch (e) {
  claim('FATAL', false, String(e.stack || e).slice(0, 400));
}
results.sort((a, b) => (+a.id.slice(1) || 99) - (+b.id.slice(1) || 99));
let bad = 0;
for (const r of results) { if (!r.ok) bad++; console.log(`${r.ok ? '✓' : '✗'} ${r.id}${SHOW || !r.ok || r.id === 'T14' ? '  ' + r.detail : ''}`); }
console.log(`\n${results.length - bad}/${results.length}`);
console.log(`REDS=${results.filter(r => !r.ok).map(r => r.id).join(',')}`);
kill(); process.exit(bad ? 1 : 0);
