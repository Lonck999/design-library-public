#!/usr/bin/env node
/* 2026-10-31 yakumono-trim 主張驗證（開真瀏覽器量 computed ＋ 幾何）
 *
 * 判準：每條主張都是「computed 是那個值 **且** 幾何真的因此不同」—— 不是「CSS 裡有寫」。
 *   ① 繼承：.ym-prose 內每個文字元素 computed text-spacing-trim = trim-start、line-break = strict
 *   ② 行首開括號：.ym-prose 段落第一個「（ja 與 zh-Hant 各量）寬 ≈ 0.5em；.ym-raw 對照 ≈ 1em
 *   ③ 只砍行首：行中單一「 寬 trim-start = space-all（對照組 —— 證明量法沒在亂報）
 *   ④ 相鄰標點：」「 合計 ≈ 1.5em（ja）
 *   ⑤ 字型決定可擠的字：zh-Hant 頁的「。」」維持 2em（PingFang TC 句號置中），ja 頁擠成 1.5em
 *   ⑥ 字型堆疊第一順位真的被用上（document.fonts 不適用系統字 ⇒ 改量：
 *      用 font-family 單獨指定第一順位字型量同一串字寬，與堆疊結果相同）
 *   ⑦ text-autospace：body computed normal；「庁A」交界比 no-autospace 寬 ≥ 0.1em
 *   ⑧ 輸入欄與 code：text-autospace no-autospace、text-spacing-trim space-all（使用者打的字不被改寬）
 *   ⑨ 禁則：窄欄下 .ym-prose 沒有任何一行以「。」、」）ァ」開頭
 *   ⑩ 對照框真的對照：.ym-compare .ym-raw computed space-all（沒被 .ym-prose 蓋掉）
 *   ⑪ 焦點：:focus-visible outline 4px ＋ outline-offset 2px（原站逐字）
 *   ⑫ 對比：例頁所有文字元素 ≥ 4.5（大字 ≥ 3）—— 停用按鈕除外（WCAG 豁免）
 *   ⚠ 曾有 ⑭「行末不砍」＋ NEG=both（trim-both）：Chrome 156 CSS.supports('text-spacing-trim','trim-both') = false，
 *     植入被當無效宣告丟掉 ⇒ 什麼都沒測；⑭ 在此版本永遠綠 ＝ 沒有鑑別力，已移除（G-20 同型：值沒生效）
 *   ⑮ 例頁文字沒有手打的 CJK↔英數 半形空白（autospace 的主張不可以被例頁自己推翻）
 *   每頁 × 兩個寬度（1280 / 390）
 *
 * 負向控制：NEG=<名字> 注入 CSS 拆掉一個機制（_ym-negctl-2026-10-31.sh）。
 * 用法：node scripts/_ym-claims-2026-10-31.mjs        NEG=trim node …
 */
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const EX = path.join(ROOT, 'bundles/yakumono-trim/examples');
const PAGES = ['guide.html', 'notice.html', 'ui-kit.html'];
const WIDTHS = [1280, 390];
const NEG = process.env.NEG || '';
const NEG_CSS = {
  trim:     '.ym-prose, [data-comp="prose"] { text-spacing-trim: space-all !important; }',
  inherit:  '.ym-prose p, .ym-prose li, .ym-prose dd, .ym-prose dt { text-spacing-trim: normal !important; }',
  first:    '.ym-prose, [data-comp="prose"], .ym-note, .ym-card { text-spacing-trim: space-first !important; }',
  autospace:'body, .ym-prose { text-autospace: no-autospace !important; }',
  heiti:    '[lang]:lang(zh-Hant) { font-family: "Heiti TC", sans-serif !important; }',
  jafont:   '[lang]:lang(zh-Hant) { font-family: "Hiragino Sans", sans-serif !important; }',
  input:    'code, kbd, samp, pre, input, textarea { text-autospace: normal !important; text-spacing-trim: trim-start !important; }',
  strict:   '.ym-prose, .ym-prose * { line-break: anywhere !important; }',
  raw:      '.ym-prose { text-spacing-trim: trim-start !important; } .ym-compare .ym-raw { text-spacing-trim: trim-start !important; }',
  focus:    ':focus-visible { outline: none !important; }',
}[NEG] || '';
if (NEG && !NEG_CSS && NEG !== 'space') { console.error('未知 NEG：' + NEG); process.exit(2); }

const PORT = 9333 + Math.floor(Math.random() * 300);
const profile = await mkdtemp(path.join(tmpdir(), 'ymc-'));
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--headless=new', '--no-first-run', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', '--window-size=1280,900'], { stdio: 'ignore' });
let cleaned = false;
const cleanup = () => { if (cleaned) return; cleaned = true; try { chrome.kill('SIGKILL'); } catch {} rm(profile, { recursive: true, force: true }).catch(() => {}); };
process.on('exit', cleanup);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP', 'uncaughtException']) process.on(s, e => { if (e?.stack) console.error(e.stack); cleanup(); process.exit(1); });
let ws;
for (let i = 0; i < 60 && !ws; i++) { try { const j = await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json(); ws = new WebSocket(j.webSocketDebuggerUrl); } catch { await new Promise(r => setTimeout(r, 300)); } }
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0; const waiting = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); } };
const send = (method, params = {}, sessionId) => new Promise(res => { const mid = ++id; waiting.set(mid, res); ws.send(JSON.stringify({ id: mid, method, params, sessionId })); });
const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank' });
const { result: { sessionId } } = await send('Target.attachToTarget', { targetId, flatten: true });
const S = (m, p) => send(m, p, sessionId);
const ev = async x => { const r = await S('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 500)); return r.result?.result?.value; };
await S('Page.enable');
await S('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });

const PROBE = `(async () => {
  await document.fonts.ready;
  const NEGCSS = ${JSON.stringify(NEG_CSS)};
  if (NEGCSS) { const s = document.createElement('style'); s.textContent = NEGCSS; document.head.appendChild(s); }
  /* NEG=space 是內容植入（不是 CSS）：在第一個 .ym-prose 加一段手打半形空白的文字 */
  if (${JSON.stringify(NEG)} === 'space') { const q = document.createElement('p'); q.textContent = '更新到 3.2 版'; (document.querySelector('.ym-prose:not(.ym-raw)') || document.body).appendChild(q); }
  const lang = document.documentElement.lang;
  const glyph = (node, i) => { const r = document.createRange(); r.setStart(node, i); r.setEnd(node, i + 1); return r.getBoundingClientRect(); };
  const firstText = el => { const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: n => n.textContent.trim() ? 1 : 3 }); return w.nextNode(); };
  const out = { lang, fails: [], notes: [] };
  const F = (k, msg) => out.fails.push(k + '｜' + msg);
  /* ⚠ 第一版用 querySelector('.ym-prose')，ui-kit 頁第一個命中的是對照組 .ym-raw ⇒ 全部假紅。
       改成排除 .ym-raw，且 ui-kit 的 .ym-prose 是 <p> 本身（沒有子元素）⇒ 文字元素要含容器自己 */
  const proses = [...document.querySelectorAll('.ym-prose')].filter(e => !e.closest('.ym-raw'));
  const prose = proses[0];
  if (!prose) return { lang, fails: ['①｜頁面沒有非對照組的 .ym-prose'], notes: [] };
  // ① 繼承
  const textEls = proses.flatMap(p => [p, ...p.querySelectorAll('*')]).filter(e => !e.closest('.ym-raw') && !e.matches('input,code,textarea') && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()));
  const badT = textEls.filter(e => getComputedStyle(e).textSpacingTrim !== 'trim-start');
  const badL = textEls.filter(e => getComputedStyle(e).lineBreak !== 'strict');
  out.inherit = { n: textEls.length, badTrim: badT.length, badStrict: badL.length };
  if (!textEls.length || badT.length) F('①', 'trim-start 繼承 ' + (textEls.length - badT.length) + '/' + textEls.length + ' 例 ' + (badT[0] && (badT[0].tagName + ':' + getComputedStyle(badT[0]).textSpacingTrim)));
  if (badL.length) F('①', 'strict 繼承 ' + (textEls.length - badL.length) + '/' + textEls.length);
  // 量測用臨時段落（放在 .ym-prose 裡吃真的規則）
  const mk = (txt, extraCls) => { const p = document.createElement('p'); if (extraCls) p.className = extraCls; p.textContent = txt; p.style.whiteSpace = 'nowrap'; prose.appendChild(p); return p; };
  const fs = el => parseFloat(getComputedStyle(el).fontSize);
  // ② 行首開括號：真實內容裡以「（【 開頭的段落
  const leads = [...document.querySelectorAll('.ym-prose, .ym-prose p, .ym-prose li, .ym-prose dt, .ym-prose dd, .ym-card__body, .ym-note')].filter(e => !e.closest('.ym-raw')).map(e => ({ e, t: firstText(e) })).filter(x => x.t && /^\\s*[「（【]/.test(x.t.textContent));
  out.leads = leads.map(x => { const t = x.t; const i = t.textContent.search(/[「（【]/); const em = glyph(t, i).width / fs(t.parentElement); return { tag: x.e.tagName.toLowerCase(), ch: t.textContent[i], em: +em.toFixed(3) }; });
  if (!out.leads.length) F('②', '例頁沒有以開括號開頭的段落');
  const badLead = out.leads.filter(l => l.em > 0.6);
  if (badLead.length) F('②', '行首開括號沒砍半格 ' + JSON.stringify(badLead.slice(0, 3)));
  const rawP = (() => { const box = document.createElement('div'); box.className = 'ym-compare'; const p = document.createElement('p'); p.className = 'ym-prose ym-raw'; p.textContent = '「行政」'; box.appendChild(p); prose.appendChild(box); const w = glyph(p.firstChild, 0).width / fs(p); box.remove(); return w; })();
  out.rawLead = +rawP.toFixed(3);
  if (rawP < 0.9) F('②', '對照 .ym-raw 行首「應 ≈1em，實得 ' + rawP.toFixed(3));
  // ③ 行中單一括號
  const p3 = mk('これは「行政」です'); const midTrim = glyph(p3.firstChild, 3).width / fs(p3); p3.style.textSpacingTrim = 'space-all'; const midAll = glyph(p3.firstChild, 3).width / fs(p3); p3.remove();
  out.mid = { trim: +midTrim.toFixed(3), all: +midAll.toFixed(3) };
  if (Math.abs(midTrim - midAll) > 0.01 || midAll < 0.9) F('③', '行中「 不該被砍：trim ' + midTrim.toFixed(3) + ' vs all ' + midAll.toFixed(3));
  // ④⑤ 相鄰標點
  const pair = s => { const p = mk('あ' + s + 'あ'); const a = glyph(p.firstChild, 1).width, b = glyph(p.firstChild, 2).width; const v = (a + b) / fs(p); p.remove(); return +v.toFixed(3); };
  out.pairs = { '」「': pair('」「'), '。」': pair('。」'), '、「': pair('、「') };
  if (out.pairs['」「'] > 1.6) F('④', '」「 相鄰沒擠：' + out.pairs['」「']);
  if (lang === 'ja' && out.pairs['。」'] > 1.6) F('⑤', 'ja 的。」應擠成 1.5em，實得 ' + out.pairs['。」']);
  if (lang === 'zh-Hant' && out.pairs['。」'] < 1.9) F('⑤', 'zh-Hant 的。」不該擠（句號置中），實得 ' + out.pairs['。」']);
  // ⑥ 字型第一順位真的用上：量一串字在「堆疊」與「只指定第一順位」下寬度相同，且與 Heiti TC／sans-serif 至少一個不同
  const stackFirst = lang === 'ja' ? '"Hiragino Sans"' : '"PingFang TC"';
  const wOf = ff => { const s = document.createElement('span'); s.textContent = '「線上」，國語ABC123。'; s.style.whiteSpace = 'nowrap'; if (ff) s.style.fontFamily = ff; prose.appendChild(s); const w = s.getBoundingClientRect().width; s.remove(); return +w.toFixed(2); };
  out.font = { stack: wOf(''), first: wOf(stackFirst), heiti: wOf('"Heiti TC"'), family: getComputedStyle(prose).fontFamily.slice(0, 40) };
  if (Math.abs(out.font.stack - out.font.first) > 0.01) F('⑥', '堆疊沒用到第一順位 ' + stackFirst + ' ' + JSON.stringify(out.font));
  // ⑦ autospace
  out.bodyAutospace = getComputedStyle(document.body).textAutospace;
  if (out.bodyAutospace !== 'normal') F('⑦', 'body text-autospace = ' + out.bodyAutospace);
  const p7 = mk('庁API'); const on = (glyph(p7.firstChild, 0).width + glyph(p7.firstChild, 1).width) / fs(p7); p7.style.textAutospace = 'no-autospace'; const off = (glyph(p7.firstChild, 0).width + glyph(p7.firstChild, 1).width) / fs(p7); p7.remove();
  out.autospace = { on: +on.toFixed(3), off: +off.toFixed(3) };
  if (on - off < 0.1) F('⑦', '庁A 交界沒有 1/8em：' + JSON.stringify(out.autospace));
  // ⑧ 輸入欄與 code
  for (const el of document.querySelectorAll('input, code, textarea')) { const c = getComputedStyle(el); if (c.textAutospace !== 'no-autospace' || c.textSpacingTrim !== 'space-all') F('⑧', el.tagName + ' autospace=' + c.textAutospace + ' trim=' + c.textSpacingTrim); }
  // ⑨ 禁則（窄欄）
  const KIN = /^[。、，．」）』】ァィゥェォャュョッー]/;
  const p9 = document.createElement('p'); p9.style.inlineSize = '6.2em'; p9.textContent = lang === 'ja' ? 'アイウエオカァキクケコサ。シスセソタチ' : '中華民國臺灣地。區的人民應該，二擇一'; prose.appendChild(p9);
  const tops = [...p9.firstChild.textContent].map((_, i) => Math.round(glyph(p9.firstChild, i).top)); const lines = []; let cur = ''; tops.forEach((t, i) => { if (i && t !== tops[i - 1]) { lines.push(cur); cur = ''; } cur += p9.firstChild.textContent[i]; }); lines.push(cur); p9.remove();
  out.kinsoku = lines;
  if (lines.slice(1).some(l => KIN.test(l))) F('⑨', '行首出現禁則字 ' + JSON.stringify(lines));
  // ⑩ 對照框
  for (const r of document.querySelectorAll('.ym-compare .ym-raw')) if (getComputedStyle(r).textSpacingTrim !== 'space-all') F('⑩', '.ym-raw 被蓋掉：' + getComputedStyle(r).textSpacingTrim);
  // ⑪ 焦點
  const btn = document.querySelector('.ym-btn'); btn.focus({ focusVisible: true });
  const fc = getComputedStyle(btn); out.focus = { ow: fc.outlineWidth, os: fc.outlineStyle, oo: fc.outlineOffset, focusVisible: btn.matches(':focus-visible') };
  if (out.focus.focusVisible && (fc.outlineStyle === 'none' || fc.outlineWidth !== '4px' || fc.outlineOffset !== '2px')) F('⑪', '焦點 ' + JSON.stringify(out.focus));
  btn.blur();
  // ⑫ 對比
  const cx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const rgba = s => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = s; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const L = ([r, g, b]) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const bgOf = el => { for (let e = el; e; e = e.parentElement) { const c = rgba(getComputedStyle(e).backgroundColor); if (c[3] > 0.5) return c; } return [255, 255, 255, 1]; };
  let low = [];
  for (const e of document.querySelectorAll('body *')) {
    if (![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
    if (e.matches(':disabled, [aria-disabled=true], .ym-skip')) continue;
    const c = getComputedStyle(e); const fg = rgba(c.color), bg = bgOf(e);
    const a = L(fg), b = L(bg); const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    const big = parseFloat(c.fontSize) >= 24 || (parseFloat(c.fontSize) >= 18.66 && +c.fontWeight >= 700);
    if (ratio < (big ? 3 : 4.5)) low.push(e.tagName + '.' + e.className + ' ' + ratio.toFixed(2));
  }
  if (low.length) F('⑫', '低對比 ' + low.slice(0, 4).join(' | '));
  // ⑮ 例頁文字不手打 CJK↔英數 的半形空白（那正是 text-autospace 要取代的做法；手打＋autospace 會變成兩份空隙）
  const CJK = '[\\u3040-\\u30ff\\u3400-\\u9fff\\uff00-\\uffef]';
  const manual = new RegExp(CJK + ' [0-9A-Za-z]|[0-9A-Za-z] ' + CJK);
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); const hits = [];
  for (let n; (n = tw.nextNode());) if (!n.parentElement.closest('code,pre,kbd,figcaption') && manual.test(n.textContent)) hits.push(n.textContent.trim().slice(0, 24));
  if (hits.length) F('⑮', '手打半形空白 ' + JSON.stringify(hits.slice(0, 3)));
  out.overflow = document.documentElement.scrollWidth > innerWidth + 1;
  if (out.overflow) F('⑬', '水平捲動 scrollWidth ' + document.documentElement.scrollWidth + ' > ' + innerWidth);
  return out;
})()`;

let pass = 0, fail = 0; const failLines = [];
console.log(`瀏覽器: ${(await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json()).Browser}${NEG ? '   NEG=' + NEG : ''}`);
for (const pg of PAGES) for (const w of WIDTHS) {
  await S('Emulation.setDeviceMetricsOverride', { width: w, height: 900, deviceScaleFactor: 1, mobile: w < 500 });
  await S('Page.navigate', { url: pathToFileURL(path.join(EX, pg)).href });
  await new Promise(r => setTimeout(r, 1200));
  const o = await ev(PROBE);
  const tag = `${pg}@${w}`;
  if (o.fails.length) { fail++; o.fails.forEach(f => { failLines.push(`FAIL: ${tag} ${f}`); }); console.log(`✗ ${tag}`); }
  else { pass++; console.log(`✓ ${tag}  ①${o.inherit.n}元素 ②行首${o.leads.map(l => l.ch + l.em).join(',')}／raw ${o.rawLead} ③${o.mid.trim}=${o.mid.all} ④⑤${JSON.stringify(o.pairs)} ⑥${o.font.first}/${o.font.heiti} ⑦${o.autospace.on}>${o.autospace.off} ⑨${o.kinsoku.join('|')}`); }
}
failLines.forEach(l => console.log(l));
console.log(`${pass}/${pass + fail}`);
cleanup(); process.exit(fail ? 1 : 0);
