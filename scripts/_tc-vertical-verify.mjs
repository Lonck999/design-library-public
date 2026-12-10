#!/usr/bin/env node
/* _tc-vertical-verify.mjs — 驗 tategaki-column 的每一條主張
 *
 * 🔴 為什麼要自寫：五支通用驗證器（verify / audit-render / check-bundles /
 *    verify-fonts / design.md lint）驗的都是「bundle 有沒有自相矛盾」，
 *    沒有一支問「直排真的排出來了嗎」（G-7）。
 *
 * 🔴 判準不是「CSS 裡有 writing-mode」而是 **computed 上真的換了座標系**，
 *    而且**幾何真的反過來**（同一段文字在直排時應該是窄而高）。
 *
 * 用法：node scripts/_tc-vertical-verify.mjs
 *       node scripts/_tc-vertical-verify.mjs --keep   （不關瀏覽器，供人工看）
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9500 + Math.floor(Math.random() * 400);
const profile = mkdtempSync(path.join(os.tmpdir(), 'tcverify-'));
const KEEP = process.argv.includes('--keep');

const PAGES = {
  kit: path.join(ROOT, 'bundles/tategaki-column/examples/ui-kit.html'),
  reader: path.join(ROOT, 'bundles/tategaki-column/examples/reader.html'),
  list: path.join(ROOT, 'bundles/tategaki-column/examples/booklist.html'),
};
for (const [k, p] of Object.entries(PAGES))
  if (!existsSync(p)) { console.error(`✗ 缺頁面 ${k}: ${p}`); process.exit(2); }

const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--headless=new', '--no-first-run', '--no-default-browser-check',
  '--window-size=1280,900', '--hide-scrollbars', '--allow-file-access-from-files',
], { stdio: 'ignore' });

/* 🔴 55 支 .mjs 都漏了這個：finally 在 node 被殺時不跑 → 永生瀏覽器 */
const kill = () => { if (!KEEP) { try { chrome.kill('SIGKILL'); } catch {} } };
process.on('exit', kill);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { kill(); process.exit(1); });

const sleep = (ms) => new Promise(r => setTimeout(r, ms));
async function wsUrl() {
  for (let i = 0; i < 80; i++) {
    try { const r = await fetch(`http://127.0.0.1:${PORT}/json/version`); return (await r.json()).webSocketDebuggerUrl; }
    catch { await sleep(250); }
  }
  throw new Error('Chrome 沒起來');
}
const sock = await new Promise(async (res, rej) => {
  const s = new WebSocket(await wsUrl());
  s.onopen = () => res(s); s.onerror = () => rej(new Error('ws fail'));
});
let mid = 0; const pend = new Map();
sock.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } };
const send = (method, params = {}, sid) => new Promise(res => {
  const id = ++mid; pend.set(id, res);
  sock.send(JSON.stringify({ id, method, params, ...(sid ? { sessionId: sid } : {}) }));
});

async function open(file) {
  const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank' });
  const { result: { sessionId } } = await send('Target.attachToTarget', { targetId, flatten: true });
  await send('Page.enable', {}, sessionId);
  await send('Runtime.enable', {}, sessionId);
  await send('Log.enable', {}, sessionId);   /* 🔴 先開 log，不然錯誤全都長成「載入逾時」 */
  await send('Page.navigate', { url: 'file://' + file }, sessionId);
  await sleep(2600);
  return { targetId, sessionId };
}
async function ev(sid, expr) {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }, sid);
  if (r.result?.exceptionDetails) throw new Error('JS 錯誤：' + JSON.stringify(r.result.exceptionDetails).slice(0, 400));
  return r.result?.result?.value;
}

let pass = 0, fail = 0;
const T = (label, cond, detail) => {
  if (cond) { pass++; console.log(`  ✓ ${label}${detail ? ' — ' + detail : ''}`); }
  else { fail++; console.log(`  ✗ ${label}${detail ? ' — ' + detail : ''}`); }
};

/* ══════════════ UI KIT ══════════════ */
console.log('\n【ui-kit.html】');
const kit = await open(PAGES.kit);

/* ① 直排真的生效在 computed 上（不是只寫在 CSS 裡） */
const wm = await ev(kit.sessionId, `(() => {
  const els = [...document.querySelectorAll('*')];
  let n = 0; const tags = {};
  for (const e of els) { const w = getComputedStyle(e).writingMode;
    if (w && w.startsWith('vertical')) { n++; tags[e.tagName] = (tags[e.tagName]||0)+1; } }
  return JSON.stringify({ n, tags });
})()`);
const wmD = JSON.parse(wm);
T('① computed 上有直排元素', wmD.n > 0, `${wmD.n} 個 ${JSON.stringify(wmD.tags)}`);

/* ② 幾何真的反過來 —— 直排元素應該窄而高。
   🔴 這一項才是「直排真的排出來」的證據：宣告可能全對而畫面上看不出來
      （transit-sequence 那次的「兩頁幾何真的不同」是同型判準）。 */
const geo = await ev(kit.sessionId, `(() => {
  const t = document.querySelector('.tc-section-title');
  const r = t.getBoundingClientRect();
  return JSON.stringify({ w: Math.round(r.width), h: Math.round(r.height), wm: getComputedStyle(t).writingMode });
})()`);
const g = JSON.parse(geo);
T('② 直排標題是窄而高', g.h > g.w * 2, `${g.w}×${g.h} (${g.wm})`);

/* ③ 縦中横真的合成了 —— 合成後的 span 應該「寬 > 高」（一團橫排的字），
   而它的父層是直排。不合成的話它會是窄而高（一個數字一行）。 */
const tcy = await ev(kit.sessionId, `(() => {
  const s = [...document.querySelectorAll('.tc-tcy')];
  const out = s.slice(0, 6).map(e => { const r = e.getBoundingClientRect();
    return { t: e.textContent, w: Math.round(r.width), h: Math.round(r.height),
             tcu: getComputedStyle(e).textCombineUpright }; });
  return JSON.stringify({ count: s.length, out });
})()`);
const tD = JSON.parse(tcy);
T('③ 頁面上有縦中横元素', tD.count > 0, `${tD.count} 個`);
const combined = tD.out.filter(x => x.tcu === 'all');
T('③b computed textCombineUpright = all', combined.length === tD.out.length,
  tD.out.map(x => `${x.t}:${x.tcu} ${x.w}×${x.h}`).join(' | '));
/* 合成成功的多位數應該是「寬≈高」的一團，而不是「高 = 位數×字高」 */
const multi = tD.out.filter(x => x.t.length >= 2);
T('③c 多位數合成後不是一個一行', multi.length > 0 && multi.every(x => x.h <= x.w * 1.6),
  multi.map(x => `${x.t} ${x.w}×${x.h}`).join(' | '));

/* ④ ruby 標記真的產生了，而且 rt 在直排時位於親字的「右側」 */
const ruby = await ev(kit.sessionId, `(() => {
  const rs = [...document.querySelectorAll('ruby')];
  if (!rs.length) return JSON.stringify({ count: 0 });
  const r0 = rs[0], rt = r0.querySelector('rt'), rp = r0.querySelectorAll('rp');
  const rr = r0.getBoundingClientRect(), tr = rt.getBoundingClientRect();
  const cs = getComputedStyle(r0);
  return JSON.stringify({ count: rs.length, rubyPosition: cs.rubyPosition,
    rpCount: rp.length, rtText: rt.textContent,
    rtRight: Math.round(tr.left) >= Math.round(rr.left),
    rtSmaller: tr.width < rr.width,
    rtColor: getComputedStyle(rt).color });
})()`);
const rD = JSON.parse(ruby);
T('④ ruby 標記真的產生了', rD.count > 0, `${rD.count} 個`);
T('④b 有 <rp> 後備括號（複製貼上不會混進注音）', rD.rpCount === 2, `rp=${rD.rpCount}`);
T('④c ruby-position = over', rD.rubyPosition === 'over', String(rD.rubyPosition));
T('④d rt 比親字窄（0.5em 生效）', rD.rtSmaller === true, `rtText=${rD.rtText}`);

/* ⑤ 傍点真的畫出來了 —— computed textEmphasisStyle 非 none，
   且 <em> 的合成斜體被關掉（font-style: normal）。 */
const em = await ev(kit.sessionId, `(() => {
  const e = document.querySelector('.tc-em');
  const o = document.querySelector('.tc-em--open');
  const t = document.querySelector('.tc-em--term');
  const cs = getComputedStyle(e);
  return JSON.stringify({
    style: cs.textEmphasisStyle, color: cs.textEmphasisColor, fontStyle: cs.fontStyle,
    openStyle: o ? getComputedStyle(o).textEmphasisStyle : null,
    termStyle: t ? getComputedStyle(t).textEmphasisStyle : null });
})()`);
const eD = JSON.parse(em);
T('⑤ 傍点 computed 非 none', eD.style && eD.style !== 'none', eD.style);
T('⑤b 三種傍点彼此不同', new Set([eD.style, eD.openStyle, eD.termStyle]).size === 3,
  `${eD.style} / ${eD.openStyle} / ${eD.termStyle}`);
T('⑤c font-style 是 normal（沒有合成斜體）', eD.fontStyle === 'normal', eD.fontStyle);

/* ⑥ 直排欄文的溢出是水平的（overflow-x），而且真的有可捲動的量 */
const col = await ev(kit.sessionId, `(() => {
  const c = document.getElementById('demo-column');
  const cs = getComputedStyle(c);
  return JSON.stringify({ wm: cs.writingMode, ox: cs.overflowX, oy: cs.overflowY,
    sw: c.scrollWidth, cw: c.clientWidth, sh: c.scrollHeight, ch: c.clientHeight,
    inlineSize: cs.inlineSize });
})()`);
const cD = JSON.parse(col);
T('⑥ 直排欄文 writing-mode 是 vertical-rl', cD.wm === 'vertical-rl', cD.wm);
T('⑥b 溢出方向是水平（overflow-x: auto）', cD.ox === 'auto' && cD.oy === 'hidden', `x=${cD.ox} y=${cD.oy}`);

/* ⑦ 沒有任何物理方向屬性洩漏到直排規則裡 ——
   這是本 bundle 的核心紀律，用 CSSOM 直接掃原始碼。
   🔴 掃的是「同一條規則裡同時有 writing-mode 與物理屬性」，
      而不是「整份 CSS 有沒有 left」（那會誤報展示頁的樣式）。 */
const logical = await ev(kit.sessionId, `(() => {
  const PHYS = /(^|[^-])(top|right|bottom|left|width|height|margin-(top|right|bottom|left)|padding-(top|right|bottom|left)|border-(top|right|bottom|left)(-(width|style|color))?)$/;
  const bad = [];
  for (const sheet of document.styleSheets) {
    let rules; try { rules = sheet.cssRules; } catch { continue; }
    const walk = (list, ctx) => {
      for (const r of list) {
        if (r.cssRules) { walk(r.cssRules, (ctx ? ctx + ' > ' : '') + (r.conditionText || r.cssText.split('{')[0])); continue; }
        if (!r.style) continue;
        const wmv = r.style.getPropertyValue('writing-mode');
        if (!wmv) continue;
        /* 只查 bundle 自己的規則：展示頁的 class 前綴不是 tc- 的略過 */
        if (!/\\.tc-/.test(r.selectorText || '')) continue;
        for (let i = 0; i < r.style.length; i++) {
          const p = r.style[i];
          if (PHYS.test(p)) bad.push({ sel: r.selectorText, prop: p, val: r.style.getPropertyValue(p), ctx });
        }
      }
    };
    walk(rules, '');
  }
  return JSON.stringify(bad);
})()`);
const lD = JSON.parse(logical);
T('⑦ 直排規則裡沒有物理方向屬性洩漏', lD.length === 0,
  lD.length ? lD.map(x => `${x.sel} { ${x.prop}: ${x.val} } @${x.ctx}`).join(' | ') : '0 筆');

/* ⑧ 淺色叢書標籤真的用了墨字（不是白字） */
const tags = await ev(kit.sessionId, `(() => {
  const out = [];
  for (const t of document.querySelectorAll('.tc-tag')) {
    const cs = getComputedStyle(t);
    out.push({ ink: t.classList.contains('tc-tag--ink'), color: cs.color, bg: cs.backgroundColor, text: t.textContent });
  }
  return JSON.stringify(out);
})()`);
const tagD = JSON.parse(tags);
const inkTags = tagD.filter(x => x.ink);
T('⑧ 有淺色叢書標籤改用墨字', inkTags.length > 0 && inkTags.every(x => x.color === 'rgb(34, 34, 34)'),
  inkTags.map(x => `${x.text}=${x.color}`).join(' | ') || '無');
/* 書脊色真的因卡片而異（--tc-spine 生效，不是全部同一色） */
const spines = await ev(kit.sessionId, `(() => {
  const s = [...document.querySelectorAll('.tc-card--spine')]
    .map(e => getComputedStyle(e).borderInlineStartColor);
  return JSON.stringify({ all: s, uniq: [...new Set(s)].length });
})()`);
const sD = JSON.parse(spines);
T('⑧b 書脊色因叢書而異（--tc-spine 生效）', sD.uniq >= 4, `${sD.uniq} 種 / ${sD.all.length} 張`);

await send('Target.closeTarget', { targetId: kit.targetId });

/* ══════════════ READER ══════════════ */
console.log('\n【reader.html】');
const rd = await open(PAGES.reader);

/* ⑨ 切換橫排真的生效 —— 🔴 這一項專門抓 specificity 打不贏的情況：
   .tc-horizontal 是單一 class，.tc-column-page 也是，
   但後者在 CSS 裡出現得比較早，所以順序決定勝負。
   只看「class 加上去了」不算 —— 要看 computed 真的變了。 */
const before = await ev(rd.sessionId, `getComputedStyle(document.getElementById('book-col')).writingMode`);
await ev(rd.sessionId, `document.getElementById('toggle').click(); true`);
await sleep(400);
const after = await ev(rd.sessionId, `getComputedStyle(document.getElementById('book-col')).writingMode`);
T('⑨ 切橫排前是 vertical-rl', before === 'vertical-rl', String(before));
T('⑨b 切換後 computed 真的變成 horizontal-tb', after === 'horizontal-tb',
  `${before} → ${after}${after === before ? '  🔴 class 加了但 specificity 打不贏' : ''}`);

/* ⑩ assertNoWritingModeChange 真的會擋 —— 負向控制。
   🔴 只驗「正常情況不擋」等於沒驗；要證明它在該擋的時候會擋。 */
const guard = await ev(rd.sessionId, `(() => {
  try {
    window.TategakiColumn.assertNoWritingModeChange(function () {
      document.getElementById('book-col').style.writingMode = 'horizontal-tb';
    }, document.body);
    return 'NOT_THROWN';
  } catch (e) { return 'THREW: ' + e.message.slice(0, 60); }
})()`);
T('⑩ 用 inline style 改 writing-mode 會被擋下（負向控制）',
  String(guard).startsWith('THREW'), String(guard));

/* ⑪ 禁則與懸掛標點真的生效 */
const brk = await ev(rd.sessionId, `(() => {
  const c = document.getElementById('book-col');
  const cs = getComputedStyle(c);
  return JSON.stringify({ lineBreak: cs.lineBreak, hanging: cs.hangingPunctuation,
    hpSupported: CSS.supports('hanging-punctuation', 'allow-end'),
    wordBreak: cs.wordBreak, overflowWrap: cs.overflowWrap, palt: getComputedStyle(document.body).fontFeatureSettings });
})()`);
const bD = JSON.parse(brk);
T('⑪ line-break: strict（JIS 禁則）', bD.lineBreak === 'strict', bD.lineBreak);
/* 🔴 hanging-punctuation 在 Chrome/Blink **不支援**（實測 Chrome 153：
   CSS.supports 回 false）。所以這一項不能斷言「生效」——
   那會逼我為了讓測試變綠去改一個本來就正確的宣告（G-21/G-44）。
   改成斷言「支援度與 computed 一致」：
     支援 → computed 必須是我們寫的值
     不支援 → computed 是 undefined 才對（有值反而代表讀錯欄位）
   ⚠ 這樣它在 Safari 上會自動升級成真正的檢查，不必改程式。 */
T('⑪b hanging-punctuation 與引擎支援度一致（Chrome 不支援＝預期 undefined）',
  bD.hpSupported ? bD.hanging === 'allow-end' : bD.hanging === undefined,
  `supports=${bD.hpSupported} computed=${String(bD.hanging)}`);
T('⑪c body 有 font-feature-settings: palt（實測原站 4 處）',
  /palt/.test(String(bD.palt)), String(bD.palt));

/* ⑪d 🔴 逃脫檢查也要在這一頁跑 ——
   初版只在 booklist.html 驗（第 ⑫ 項），但 booklist 用的是
   card() / sectionTitle() / inline()，**columnPage() 只出現在
   reader.html 與 ui-kit.html**。
   於是「columnPage 退回 tcy(ruby(x)) 的雙重逃脫」這個真的犯過的 bug
   植入後驗證器仍然全綠 —— 負向控制第 4 項抓到的。
   ⚠ 教訓：檢查項要跟「產生它的元件實際出現在哪一頁」對齊，
     不是挑一頁驗了就算驗過。 */
const rclean = await ev(rd.sessionId, `(() => {
  const t = document.body.innerText;
  const bad = [];
  for (const p of ['NaN', 'undefined', '[object Object]', '&lt;ruby', '<ruby', '&lt;span']) if (t.includes(p)) bad.push(p);
  const raw = (t.match(/[\\u3040-\\u30ff\\u4e00-\\u9fff]（[^）]+）/g) || []);
  return JSON.stringify({ bad, rawCount: raw.length, rawRuby: raw.slice(0, 3),
    rubyEls: document.querySelectorAll('#book-col ruby').length,
    tcyEls: document.querySelectorAll('#book-col .tc-tcy').length });
})()`);
const rcD = JSON.parse(rclean);
T('⑪d 直排本文沒有逃脫的標籤原文', rcD.bad.length === 0, rcD.bad.join(',') || '乾淨');
T('⑪e 直排本文的 ruby 語法全部轉成標記', rcD.rawCount === 0,
  rcD.rawCount ? rcD.rawRuby.join(' | ') : `0 筆（ruby ${rcD.rubyEls} 個 / 縦中横 ${rcD.tcyEls} 個）`);
T('⑪f columnPage 真的同時產出 ruby 與縦中横', rcD.rubyEls > 0 && rcD.tcyEls > 0,
  `ruby=${rcD.rubyEls} tcy=${rcD.tcyEls}`);

await send('Target.closeTarget', { targetId: rd.targetId });

/* ══════════════ BOOKLIST ══════════════ */
console.log('\n【booklist.html】');
const bl = await open(PAGES.list);

/* ⑫ 元件輸出沒有 NaN / undefined / 未轉換的標記語法 */
const clean = await ev(bl.sessionId, `(() => {
  const t = document.body.innerText;
  const bad = [];
  for (const p of ['NaN', 'undefined', '[object Object]', '&lt;ruby', '<ruby']) if (t.includes(p)) bad.push(p);
  /* 🔴 未轉換的 ruby 語法：正文裡不該再看到「（よみ）」這種括號 */
  const raw = (t.match(/[\\u3040-\\u30ff\\u4e00-\\u9fff]（[^）]+）/g) || []);
  return JSON.stringify({ bad, rawRuby: raw.slice(0, 5), rawCount: raw.length });
})()`);
const clD = JSON.parse(clean);
T('⑫ 頁面沒有 NaN / undefined / 逃脫的標籤', clD.bad.length === 0, clD.bad.join(',') || '乾淨');
T('⑫b ruby 語法全部轉成標記（沒有殘留的（よみ））', clD.rawCount === 0,
  clD.rawCount ? clD.rawRuby.join(' | ') : '0 筆');

/* ⑬ 窄螢幕真的切回橫排（實測原站斷點 768px） */
await send('Emulation.setDeviceMetricsOverride',
  { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }, bl.sessionId);
await sleep(700);
const narrow = await ev(bl.sessionId, `(() => {
  const t = document.querySelector('.tc-section-title');
  const cs = getComputedStyle(t);
  const r = t.getBoundingClientRect();
  const grid = getComputedStyle(document.querySelector('.tc-grid')).gridTemplateColumns;
  return JSON.stringify({ wm: cs.writingMode, fs: cs.fontSize, ls: cs.letterSpacing,
    w: Math.round(r.width), h: Math.round(r.height), gridCols: grid.split(' ').length });
})()`);
const nD = JSON.parse(narrow);
T('⑬ 390px 時直排標題切回橫排', nD.wm === 'horizontal-tb', nD.wm);
T('⑬b 切回後變寬而矮', nD.w > nD.h, `${nD.w}×${nD.h}`);
T('⑬c 字級降到 24px（實測原站 3rem→2.4rem）', nD.fs === '24px', nD.fs);
T('⑬d 網格是 2 欄（實測原站 390px 時 .booklist = 2）', nD.gridCols === 2, `${nD.gridCols} 欄`);

await send('Target.closeTarget', { targetId: bl.targetId });
sock.close();
kill();

console.log(`\n${fail === 0 ? '✅' : '🔴'} ${pass}/${pass + fail} 項通過`);
process.exit(fail === 0 ? 0 : 1);
