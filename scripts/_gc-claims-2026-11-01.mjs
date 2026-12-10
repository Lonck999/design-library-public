#!/usr/bin/env node
/* _gc-claims-2026-11-01.mjs — 驗 genko-cell 的每一條主張（開真瀏覽器量 computed 與每個字的 rect）
 *
 * 🔴 判準不是「CSS 裡有 writing-mode／有格線漸層」，是**每個字真的落在格子裡**：
 *    對 .gc-genko 裡每個非空白字，取 Range rect，算它相對格子原點的相位
 *      x 相位 = (content 右緣 − 字右緣) mod 行步      —— 全部字必須同一個值
 *      y 相位 = (字上緣 − content 上緣) mod 字步      —— 同上
 *    原站這兩個相位：y 一致（164/166）、x 散成六組（行步 33.12 ≠ tile 33）。
 *
 * 用法：node scripts/_gc-claims-2026-11-01.mjs
 *       NEG=<名稱> node scripts/_gc-claims-2026-11-01.mjs   （負向控制：植入 bug，必須轉紅）
 * 🔴 exit handler 必備。
 */
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { existsSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const B = path.join(ROOT, 'bundles/genko-cell/examples');
const PAGES = (process.env.PAGES ? process.env.PAGES.split(',') : ['manifesto.html', 'ui-kit.html', 'column.html']).map(f => path.join(B, f)).filter(existsSync);
const NEG = process.env.NEG || '';

/* 負向控制：每一個都是「真的會犯的錯」 */
const PLANTS = {
  lh207:   '.gc-genko { line-height: 2.07 !important; }',               // 原站的 33.12px 行步
  track45: '.gc-genko { letter-spacing: .45em !important; }',           // 字距跟格子脫鉤
  nodash:  '.gc-dash { display: inline !important; inline-size: auto !important; }',          // 原站寫法：線接著但出格
  dashgap: '.gc-dash { letter-spacing: inherit !important; }',                                // 線斷開
  dashjust:'.gc-dash { text-align-last: justify !important; }',                               // 初稿寫法：置中失效
  notcy:   '.gc-tcy { text-combine-upright: none !important; }',        // 半形數字側躺
  indent1: '.gc-quote { padding-inline-start: 1em !important; text-indent: -1em !important; }',  // 原站的 1em（少一個字距）
  block:   '.gc-island { display: block !important; }',                 // 撐滿父層，不再依內容置中
  pemb:    '.gc-genko p { padding-block-start: 1em !important; }',      // 原站 p padding 1em（非整數格）
  pxgrid:  '.gc-genko { background-size: 33px 24px !important; }',      // 格子寫死 px，改字級就脫鉤
  trim:    '.gc-genko { text-spacing-trim: normal !important; }',       // 瀏覽器預設：相鄰標點擠半格
  plh:     '.gc-genko p { line-height: 1.6 !important; }',              // 全域 p 行距漏繼承（初稿真的犯過）
  dashind: '.gc-dash { text-indent: inherit !important; }',             // dash 吃到段首縮排（初稿真的犯過）
  islen:   '.gc-island { inline-size: auto !important; }',               // 行長沒定在島上：引文比本文長（初稿真的犯過）
  tcyfc:   '@media (forced-colors: active) { .gc-tcy { forced-color-adjust: auto !important; } }',  // 拿掉卡死的繞法
};
if (NEG && !PLANTS[NEG]) { console.error(`未知 NEG=${NEG}；可用：${Object.keys(PLANTS).join(' ')}`); process.exit(2); }

const PORT = 9333 + Math.floor(Math.random() * 300);
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const profile = await mkdtemp(path.join(tmpdir(), 'gcclaims-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--headless=new', '--no-first-run', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', '--window-size=1440,900', '--lang=ja'], { stdio: 'ignore' });
const TMP = new Set();
let cleaned = false;
const cleanup = () => { if (cleaned) return; cleaned = true; try { chrome.kill('SIGKILL'); } catch {} rm(profile, { recursive: true, force: true }).catch(() => {}); for (const f of TMP) { try { unlinkSync(f); } catch {} } };
process.on('exit', cleanup);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { cleanup(); process.exit(1); });
async function wsUrl() { for (let i = 0; i < 60; i++) { try { const j = await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json(); if (j.webSocketDebuggerUrl) return j.webSocketDebuggerUrl; } catch {} await new Promise(r => setTimeout(r, 250)); } throw new Error('Chrome 沒起來'); }
const sock = new WebSocket(await wsUrl());
await new Promise((res, rej) => { sock.onopen = res; sock.onerror = rej; });
let id = 0; const pending = new Map();
sock.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
/* 🔴 每個 CDP 呼叫都要有逾時：第一版 forced-colors 那一輪卡死 7 分鐘、沒有任何輸出 */
const send = (method, params = {}, sessionId) => new Promise((res, rej) => { const i = ++id; const t = setTimeout(() => { pending.delete(i); rej(new Error(`CDP 逾時 15s：${method}`)); }, 15000); pending.set(i, (m) => { clearTimeout(t); res(m); }); sock.send(JSON.stringify({ id: i, method, params, ...(sessionId ? { sessionId } : {}) })); });

const MEASURE = (fontPx) => `(async () => {
  const out0 = {};
  out0.plantActive = !!document.getElementById('_gc-plant');
  ${fontPx ? `document.documentElement.style.setProperty('--gc-text-body', '${fontPx}px');` : ''}
  await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 2000))]);   /* forced-colors 輪 fonts.ready 永不 resolve（實測卡死）*/
  const out = Object.assign(out0, { genko: [], quote: [], island: [], vw: innerWidth, docW: document.documentElement.scrollWidth });
  for (const g of document.querySelectorAll('.gc-genko')) {
    const cs = getComputedStyle(g); const b = g.getBoundingClientRect();
    const fs = parseFloat(cs.fontSize), lead = parseFloat(cs.lineHeight), track = parseFloat(cs.letterSpacing);
    const cTop = b.top + parseFloat(cs.borderTopWidth) + parseFloat(cs.paddingTop);
    const cRight = b.right - parseFloat(cs.borderRightWidth) - parseFloat(cs.paddingRight);
    const chars = [];
    const w = document.createTreeWalker(g, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) {
      if (n.parentElement.closest('.gc-dash')) continue;   /* dash 另驗（⑫），不進格位相位 */
      const tcy = n.parentElement.closest('.gc-tcy');
      if (tcy) { const r = tcy.getBoundingClientRect(); chars.push({ ch: tcy.textContent, r }); continue; }
      for (let i = 0; i < n.length; i++) { const ch = n.data[i]; if (/\\s/.test(ch)) continue;
        const rg = document.createRange(); rg.setStart(n, i); rg.setEnd(n, i + 1); const r = rg.getBoundingClientRect(); if (!r.width) continue; chars.push({ ch, r }); }
    }
    /* tcy 的兩個 text node 只記一次 */
    const seen = new Set(); const uniq = chars.filter(c => { const k = c.ch + c.r.top + c.r.left; if (seen.has(k)) return false; seen.add(k); return true; });
    const cell = fs + track;
    out.genko.push({
      wm: cs.writingMode, fs, lead, track, cell, bgImg: cs.backgroundImage.slice(0, 40), bgSize: cs.backgroundSize,
      n: uniq.length,
      xph: uniq.map(c => +((((cRight - c.r.right) % lead) + lead) % lead).toFixed(2)),
      yph: uniq.map(c => +((((c.r.top - cTop) % cell) + cell) % cell).toFixed(2)),
      cw: uniq.map(c => +c.r.width.toFixed(2)),
      sample: uniq.slice(0, 3).map(c => c.ch).join(''),
      chars: uniq.map(c => c.ch),
      firstIndent: (() => { const p = g.querySelector('p.gc-indent'); if (!p) return null; const t = document.createTreeWalker(p, NodeFilter.SHOW_TEXT).nextNode(); const rg = document.createRange(); rg.setStart(t, 0); rg.setEnd(t, 1); return +((rg.getBoundingClientRect().top - cTop) / cell).toFixed(3); })(),
    });
  }
  out.dash = [...document.querySelectorAll('.gc-genko .gc-dash')].map(d => {
    const b = d.getBoundingClientRect(); const t = d.firstChild; const rs = [];
    for (let i = 0; i < t.length; i++) { const rg = document.createRange(); rg.setStart(t, i); rg.setEnd(t, i + 1); rs.push(rg.getBoundingClientRect()); }
    const g = d.closest('.gc-genko'); const cs = getComputedStyle(g); const cell = parseFloat(cs.fontSize) + parseFloat(cs.letterSpacing);
    /* ⚠ 第一版量「兩個 rect 的間隙」—— 但 Range rect **包含字距**，間隙永遠是 0，植入字距也是 0（無鑑別力）。
          改量每條 dash 的 rect 高：沒有字距 = 1em，有字距 = 1em + track */
    return { h: b.height, cell, fs: parseFloat(cs.fontSize), dashH: rs.map(r => +r.height.toFixed(2)), joint: rs.length > 1 ? +(rs[1].top - rs[0].bottom).toFixed(2) : null,
             padTop: +(rs[0].top - b.top).toFixed(2), padBot: +(b.bottom - rs[rs.length - 1].bottom).toFixed(2) };
  });
  for (const q of document.querySelectorAll('.gc-quote')) {
    const t = document.createTreeWalker(q, NodeFilter.SHOW_TEXT); const all = []; let n;
    while ((n = t.nextNode())) for (let i = 0; i < n.length; i++) { if (/\\s/.test(n.data[i])) continue; const rg = document.createRange(); rg.setStart(n, i); rg.setEnd(n, i + 1); const r = rg.getBoundingClientRect(); if (r.width) all.push({ ch: n.data[i], x: Math.round(r.right), y: r.top }); }
    const lines = [...new Set(all.map(c => c.x))].sort((a, b) => b - a);
    const L = lines.map(x => all.filter(c => c.x === x).sort((a, b) => a.y - b.y));
    const g = q.parentElement.querySelector('.gc-genko');
    out.quote.push({ qBottom: q.getBoundingClientRect().bottom, gBottom: g ? g.getBoundingClientRect().bottom : null, lines: L.length, open: L[0]?.[0]?.ch, secondOfFirst: L[0]?.[1]?.y, firstOfRest: L.slice(1).map(l => l[0].y) });
  }
  for (const i of document.querySelectorAll('.gc-island')) {
    const p = i.parentElement.getBoundingClientRect(), r = i.getBoundingClientRect(), cs = getComputedStyle(i);
    /* 內容實寬：子元素 margin-box 的水平聯集 —— island 是 shrink-to-fit 的話必須 ≈ 這個值 */
    let L = Infinity, R = -Infinity;
    for (const k of i.children) { const b = k.getBoundingClientRect(), c = getComputedStyle(k); L = Math.min(L, b.left - parseFloat(c.marginLeft)); R = Math.max(R, b.right + parseFloat(c.marginRight)); }
    out.island.push({ display: cs.display, wm: cs.writingMode, w: r.width, contentW: R - L, pw: p.width, gapL: r.left - p.left, gapR: p.right - r.right, h: r.height, stageAlign: getComputedStyle(i.parentElement).textAlign });
  }
  return JSON.stringify(out);
})()`;

let pass = 0, fail = 0;
const ok = (cond, msg) => { if (cond) { pass++; console.log(`  ✓ ${msg}`); } else { fail++; console.log(`  ✗ ${msg}`); } };
const spread = (a) => a.length ? +(Math.max(...a) - Math.min(...a)).toFixed(2) : 0;
/* 相位是環狀的（mod）：0.01 與 23.99 其實相鄰 ⇒ 先轉成到中位數的最短距離 */
const ringSpread = (a, m) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); const ref = s[Math.floor(s.length / 2)]; return +Math.max(...a.map(v => { const d = Math.abs(v - ref) % m; return Math.min(d, m - d); })).toFixed(2) * 2; };

async function run(file, w, opts = {}) {
  const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank' });
  const { result: { sessionId } } = await send('Target.attachToTarget', { targetId, flatten: true });
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: 900, deviceScaleFactor: 1, mobile: false }, sessionId);
  if (opts.forced) await send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }] }, sessionId);
  await send('Page.enable', {}, sessionId);
  /* 🔴 植入要在初次排版之前（document-start）：tcyfc 的卡死只在初次排版發生，
        載入後才 append <style> 不會觸發 ⇒ 第一版這項「沒轉紅」，原因是植入時機，不是斷言 */
  /* ⚠ 第二版用 Page.addScriptToEvaluateOnNewDocument append <style>：那時 document.head 還不存在，
        append 到 documentElement 後被 HTML 解析器丟掉 ⇒ 植入全部沒生效（🧪 那行抓到，G-199）。
        改成寫一份同目錄的臨時副本，<style> 直接放在 </head> 前 —— 初次排版就套用。 */
  let target = file;
  if (NEG) {
    const { readFileSync, writeFileSync } = await import('node:fs');
    target = path.join(path.dirname(file), `_tmp-neg-${NEG}-${path.basename(file)}`);
    writeFileSync(target, readFileSync(file, 'utf8').replace('</head>', `<style id="_gc-plant">${PLANTS[NEG]}</style></head>`));
    TMP.add(target);
  }
  await send('Page.navigate', { url: 'file://' + target }, sessionId);
  await send('Page.bringToFront', {}, sessionId);
  await new Promise(r => setTimeout(r, 1200));
  if (process.env.DEBUG) { const p = await send('Runtime.evaluate', { expression: '1+1', returnByValue: true }, sessionId).catch(e => e.message); console.log('    ping', JSON.stringify(p).slice(0, 120)); }
  const r = await send('Runtime.evaluate', { expression: MEASURE(opts.fontPx), returnByValue: true, awaitPromise: true }, sessionId);
  await send('Target.closeTarget', { targetId });
  if (!r.result?.result?.value) throw new Error('evaluate 失敗 ' + JSON.stringify(r).slice(0, 300));
  return JSON.parse(r.result.result.value);
}

console.log(`genko-cell 主張驗證${NEG ? `　🧪 NEG=${NEG}：${PLANTS[NEG]}` : ''}`);
for (const file of PAGES) {
  for (const [w, opts, tag] of (process.env.FORCEDONLY ? [] : process.env.QUICK ? [[1440, {}, '1440'], [1440, { fontPx: 21 }, '1440 字級 21px']] : [[1440, {}, '1440'], [1440, { fontPx: 21 }, '1440 字級 21px'], [390, {}, '390']])) {
    const d = await run(file, w, opts);
    console.log(`\n【${path.basename(file)} @ ${tag}】`);
    if (NEG) ok(d.plantActive, `🧪 植入的 <style> 在頁面上（document-start）`);
    d.genko.forEach((g, k) => {
      ok(g.wm === 'vertical-rl', `① genko#${k} writing-mode = ${g.wm}`);
      ok(g.n >= 20, `   genko#${k} 量到 ${g.n} 個字（${g.sample}…）`);
      const sx = ringSpread(g.xph, g.lead), sy = ringSpread(g.yph, g.cell);
      if (process.env.DEBUG) g.yph.forEach((v, i) => { if (Math.abs(v - g.yph[0]) > 0.6) console.log(`    y 相位異常 #${i}「${g.chars[i]}」${v}`); });
      if (process.env.DEBUG) console.log('    xph', JSON.stringify(g.xph.slice(0, 60)), '\n    yph', JSON.stringify(g.yph.slice(0, 60)), '\n    cw', JSON.stringify(g.cw.slice(0, 60)));
      ok(sx <= 0.6, `② genko#${k} 每個字的 x 相位一致（行步 ${g.lead}px）— 散佈 ${sx}px`);
      ok(sy <= 0.6, `③ genko#${k} 每個字的 y 相位一致（字步 ${g.cell}px）— 散佈 ${sy}px`);
      const cwm = g.cw.slice().sort((a, b) => a - b)[g.cw.length >> 1];
      const expectX = (g.lead - cwm) / 2;   /* 字的 rect 寬是字形的 inline box（Hiragino 直排 18px @16px），不是 font-size */
      const mx = g.xph.slice().sort((a, b) => a - b)[g.xph.length >> 1];
      ok(Math.abs(mx - expectX) <= 1, `④ genko#${k} 字置中在行裡（x 相位 ${mx} ≈ (行步−字寬)/2 = ${expectX.toFixed(2)}）`);
      if (g.firstIndent != null) ok(Math.abs(g.firstIndent - 1) < 0.02, `⑤ genko#${k} 段首縮排 = ${g.firstIndent} 格（必須 = 1 格）`);
      if (opts.forced) ok(g.bgImg === 'none', `⑧ forced-colors 下格線拿掉 — ${g.bgImg}`);
      else ok(/gradient/.test(g.bgImg) && /em|\d+(\.\d+)?px/.test(g.bgSize) && Math.abs(parseFloat(g.bgSize) - g.lead) < 0.01, `⑥ genko#${k} 格寬 = 行步（background-size ${g.bgSize}）`);
    });
    d.dash.forEach((x, k) => {
      ok(Math.abs(x.h - 2 * x.cell) < 0.5, `⑫ dash#${k} 佔兩格（${x.h} = 2 × ${x.cell}）`);
      ok(x.joint !== null && Math.abs(x.joint) <= 0.5 && x.dashH.every(h => Math.abs(h - x.fs) <= 0.5), `⑫ dash#${k} 兩條線接著（每條高 ${x.dashH.join('/')} = 1em ${x.fs}，間隙 ${x.joint}px）`);
      ok(Math.abs(x.padTop - x.padBot) <= 1, `⑫ dash#${k} 線置中在兩格裡（上 ${x.padTop} / 下 ${x.padBot}）`);
    });
    d.quote.forEach((q, k) => {
      if (q.lines < 2) { ok(false, `⑦ quote#${k} 只有 ${q.lines} 行，量不到懸掛`); return; }
      const bad = q.firstOfRest.filter(y => Math.abs(y - q.secondOfFirst) > 0.6);
      if (q.gBottom != null) ok(Math.abs(q.qBottom - q.gBottom) <= 1, `⑬ quote#${k} 與本文同一個行長（底緣 ${q.qBottom.toFixed(1)} / 本文 ${q.gBottom.toFixed(1)}）`);
      ok(q.open === '「' && bad.length === 0, `⑦ quote#${k} 續行首字對齊「後的那個字（${q.lines} 行，偏差 ${bad.length} 行；基準 y=${q.secondOfFirst?.toFixed(2)}）`);
    });
    if (w === 1440) d.island.forEach((i, k) => {
      /* ⚠ 第一版判準是「島寬 < 父層 90%」——ui-kit 把島放在會收縮的 figure 裡，父層也跟著縮，量錯對象 */
      ok(i.display === 'inline-block' && Math.abs(i.w - i.contentW) <= 1, `⑨ island#${k} 寬度 = 內容實寬（${i.w.toFixed(1)} / 子元素聯集 ${i.contentW.toFixed(1)}，display ${i.display}）`);
      if (i.pw - i.w > 20) ok(Math.abs(i.gapL - i.gapR) <= 1, `⑩ island#${k} 置中（左 ${Math.round(i.gapL)} / 右 ${Math.round(i.gapR)}）`);
    });
    if (w === 390) ok(d.docW <= d.vw + 1, `⑪ 390 寬頁面不橫向溢出（scrollWidth ${d.docW}）—— 直排島自己捲`);
  }
  if (process.env.QUICK && !process.env.FORCEDONLY) continue;
  const fd = await run(file, 1440, { forced: true });  // FORCEDONLY 測試用
  console.log(`\n【${path.basename(file)} @ forced-colors】`);
  fd.genko.forEach((g, k) => {
    ok(g.bgImg === 'none', `⑧ genko#${k} forced-colors 下格線拿掉 — ${g.bgImg}`);
    ok(ringSpread(g.yph, g.cell) <= 0.6 && ringSpread(g.xph, g.lead) <= 0.6, `⑧b genko#${k} 格線拿掉後字仍在格位（對齊靠字距行距，不靠格線）`);
  });
}
console.log(`\n${fail ? '✗' : '✓'} ${pass}/${pass + fail}`);
sock.close(); cleanup();
process.exit(fail ? 1 : 0);
