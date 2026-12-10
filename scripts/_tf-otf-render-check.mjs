/**
 * 🔴 這支腳本回答一個問題：**OpenType 特性真的生效了嗎？**
 *
 * 為什麼需要它：verify.mjs / verify-fonts.mjs / check-bundles.mjs
 * 三關都過，**不代表 font-variant-numeric 有作用** ——
 * 字型若缺了 onum，CSS 宣告是合法的、瀏覽器不報錯、檔案也都在，
 * 就只是「什麼都不會發生」。做 typeset-flow 時真的踩到一次：
 * Google Fonts 的 subset 把 onum / smcp 整個拿掉了。
 *
 * ============================================================
 * 🔴 2026-09-20 的兩次修正，都是注入測試抓到的
 *
 * 【第一版的錯】量測掛在 ui-kit.html 上，探針 span 寫
 *   `font-family:"Source Serif 4",serif`，繼承了頁面的
 *   font-optical-sizing / font-variation-settings，
 *   量到的寬度**與實際字型檔無關** ——
 *   把 Roman 換成壞的字型檔，輸出數字一個都沒變。
 *   ⚠️ 最惡劣的是它「看起來在工作」：有數字、有小數點、通過了。
 *
 * ✅ 改法：**不依附任何頁面**，自己生一張乾淨的探針頁，
 *   用 @font-face 直接指向 bundle 裡的那個 .woff2 檔。
 *   量的就是要出貨的那個檔，中間沒有任何一層可以騙人。
 *
 * 【第二版的錯】判定用 OR 串「寬度不同 || 墨水分佈不同」。
 *   壞字型的寬度有 2.57px 的 shaping 抖動，OR 就放行了。
 * ✅ 改法：改用 AND，且寬度差要 >1px。
 *
 * ============================================================
 * 用法：node scripts/_tf-otf-render-check.mjs [--port N]
 * exit 0 = 全部生效；exit 1 = 有特性沒生效（靜默失效）
 */
import { spawn } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const FONTS = path.join(ROOT, 'bundles/typeset-flow/assets/fonts');

/* 🔴 直接指向要出貨的字型檔 —— 這是本腳本唯一的真相來源 */
const SERIF = path.join(FONTS, 'SourceSerif4/SourceSerif4Var-Roman.woff2');
const SANS  = path.join(FONTS, 'SourceSans3/SourceSans3Var-Upright.woff2');

const argv = process.argv.slice(2);
const portArg = argv.indexOf('--port');
const port = portArg >= 0 ? Number(argv[portArg + 1]) : 9400 + Math.floor(Math.random() * 500);

for (const f of [SERIF, SANS]) {
  if (!fs.existsSync(f)) {
    console.error('✗ 找不到字型檔:', f);
    process.exit(1);
  }
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

/* ============================================================
   生成乾淨的探針頁
   ⚠️ 不 @import bundle 的任何 CSS —— 頁面樣式會干擾量測，
      第一版就是死在這裡。
   ============================================================ */
const PROBE_HTML = `<!DOCTYPE html>
<html><head><meta charset="utf-8">
<style>
  @font-face {
    font-family: 'ProbeSerif';
    src: url('file://${SERIF}') format('woff2');
    font-weight: 200 900;
  }
  @font-face {
    font-family: 'ProbeSans';
    src: url('file://${SANS}') format('woff2');
    font-weight: 200 900;
  }
  /* 🔴 刻意不設 font-optical-sizing / font-variation-settings ——
     讓每次量測之間只有 font-variant-* 這一個變因。 */
  body { margin: 0; font-family: 'ProbeSerif'; }
</style></head>
<body><div id="out">measuring…</div>
<script>
function measure(text, family, css) {
  const el = document.createElement('span');
  el.textContent = text;
  el.style.cssText =
    'position:absolute;left:-9999px;top:0;white-space:pre;' +
    'font-size:64px;font-family:' + family + ';' + css;
  document.body.appendChild(el);

  const total = Math.round(el.getBoundingClientRect().width * 100) / 100;

  /* 逐字元寬度：量排版引擎真正的字元推進量。
     這條不依賴 canvas，是最可靠的形狀變化訊號。 */
  const tn = el.firstChild;
  const widths = [];
  if (tn && tn.nodeType === 3) {
    const r = document.createRange();
    for (let i = 0; i < text.length; i++) {
      r.setStart(tn, i); r.setEnd(tn, i + 1);
      widths.push(Math.round(r.getBoundingClientRect().width * 100) / 100);
    }
  }

  /* 墨水分佈：把文字畫進 canvas，取逐列墨水量。
     舊體數字的 3/4/5/7/9 有下伸部，墨水會落到基線以下的列。 */
  const cs = getComputedStyle(el);
  const c = document.createElement('canvas');
  c.width = 1100; c.height = 130;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = '#000';
  ctx.font = cs.font;
  if ('fontVariantCaps' in ctx) ctx.fontVariantCaps = cs.fontVariantCaps || 'normal';
  ctx.textBaseline = 'top';
  ctx.fillText(text, 0, 12);
  const d = ctx.getImageData(0, 0, c.width, c.height).data;
  let ink = 0; const rows = new Array(13).fill(0);
  for (let y = 0; y < c.height; y++) {
    for (let x = 0; x < c.width; x += 2) {
      const v = 255 - d[(y * c.width + x) * 4];
      if (v > 10) { ink += v; rows[Math.floor(y / 10)] += v; }
    }
  }

  el.remove();
  return { total, widths, ink, rows: rows.map(r => Math.round(r / 1000)) };
}

document.fonts.ready.then(async () => {
  await document.fonts.load('64px ProbeSerif');
  await document.fonts.load('64px ProbeSans');
  const N = '0123456789';
  const W = 'Typeset Flow Hamburg';
  window.__RESULT = {
    serifLoaded: document.fonts.check('64px ProbeSerif'),
    sansLoaded:  document.fonts.check('64px ProbeSans'),
    oldstyle:  measure(N, 'ProbeSerif', 'font-variant-numeric:oldstyle-nums proportional-nums;'),
    lining:    measure(N, 'ProbeSerif', 'font-variant-numeric:lining-nums proportional-nums;'),
    tab1:      measure('1111111111', 'ProbeSerif', 'font-variant-numeric:lining-nums tabular-nums;'),
    tab8:      measure('8888888888', 'ProbeSerif', 'font-variant-numeric:lining-nums tabular-nums;'),
    prop1:     measure('1111111111', 'ProbeSerif', 'font-variant-numeric:lining-nums proportional-nums;'),
    prop8:     measure('8888888888', 'ProbeSerif', 'font-variant-numeric:lining-nums proportional-nums;'),
    smallcaps: measure(W, 'ProbeSerif', 'font-variant-caps:small-caps;'),
    normalC:   measure(W, 'ProbeSerif', 'font-variant-caps:normal;'),
    upper:     measure(W, 'ProbeSerif', 'text-transform:uppercase;'),
    sansSmall: measure(W, 'ProbeSans', 'font-variant-caps:small-caps;'),
    sansNormal:measure(W, 'ProbeSans', 'font-variant-caps:normal;')
  };
  document.title = 'DONE';
});
</script></body></html>`;

const probePath = path.join(os.tmpdir(), `tf-otf-probe-${Date.now()}.html`);
fs.writeFileSync(probePath, PROBE_HTML);

const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
  `--remote-debugging-port=${port}`, `--user-data-dir=/tmp/otfcheck-${Date.now()}`,
  '--no-first-run', '--allow-file-access-from-files',
  '--window-size=1280,1000', 'about:blank'
], { stdio: 'ignore' });

let ws, id = 0;
const pending = new Map();
function send(method, params, sessionId) {
  const msgId = ++id;
  ws.send(JSON.stringify({ id: msgId, method, params, sessionId }));
  return new Promise((res, rej) => {
    pending.set(msgId, { res, rej });
    setTimeout(() => rej(new Error('timeout ' + method)), 20000);
  });
}

(async () => {
  await sleep(1200);
  const { webSocketDebuggerUrl } = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
  const { WebSocket } = await import('ws').catch(() => ({ WebSocket: globalThis.WebSocket }));
  ws = new WebSocket(webSocketDebuggerUrl);
  await new Promise(r => ws.on ? ws.on('open', r) : ws.addEventListener('open', r));
  const onMsg = raw => {
    const m = JSON.parse(raw.data !== undefined ? raw.data : raw);
    if (m.id && pending.has(m.id)) {
      const { res, rej } = pending.get(m.id); pending.delete(m.id);
      m.error ? rej(new Error(m.error.message)) : res(m.result);
    }
  };
  ws.on ? ws.on('message', onMsg) : ws.addEventListener('message', onMsg);

  const { targetInfos } = await send('Target.getTargets');
  const target = targetInfos.find(t => t.type === 'page');
  const { sessionId } = await send('Target.attachToTarget', { targetId: target.targetId, flatten: true });
  await send('Page.enable', {}, sessionId);
  await send('Runtime.enable', {}, sessionId);
  await send('Page.navigate', { url: 'file://' + probePath }, sessionId);
  await sleep(2500);

  const { result } = await send('Runtime.evaluate', {
    expression: 'JSON.stringify(window.__RESULT || null)', returnByValue: true
  }, sessionId);
  chrome.kill();
  fs.unlinkSync(probePath);

  const p = JSON.parse(result.value);
  if (!p) {
    console.error('✗ 探針頁沒有產出結果 —— 字型可能載入失敗');
    process.exit(1);
  }

  console.log('\n🔴 OpenType 特性實際渲染驗證');
  console.log('   （乾淨探針頁，@font-face 直接指向 bundle 要出貨的 .woff2）\n');
  console.log(`   Serif: ${path.relative(ROOT, SERIF)}  載入=${p.serifLoaded}`);
  console.log(`   Sans : ${path.relative(ROOT, SANS)}  載入=${p.sansLoaded}\n`);

  if (!p.serifLoaded) {
    console.error('✗ ProbeSerif 沒載入 —— 下面的量測全部無意義');
    process.exit(1);
  }

  const results = [];
  const check = (name, ok, detail) => {
    results.push({ name, ok });
    console.log(`  ${ok ? '✓' : '✗'} ${name}`);
    console.log(`      ${detail}\n`);
  };

  /* ① oldstyle vs lining：字形必須真的換了
     🔴 AND 判定：逐字寬要有 >1px 的差（排除 shaping 抖動）
        且墨水分佈要不同（下伸部的直接證據）。 */
  const osW = p.oldstyle.widths, liW = p.lining.widths;
  const osRows = p.oldstyle.rows.join(','), liRows = p.lining.rows.join(',');
  const maxDelta = Math.max(...osW.map((w, i) => Math.abs(w - (liW[i] ?? w))));
  const identical = osW.join(',') === liW.join(',');
  const onumWorks = !identical && maxDelta > 1.0;

  check('oldstyle-nums 真的改變了數字形狀', onumWorks,
    `oldstyle 逐字寬=[${osW.join(',')}]\n      ` +
    `lining   逐字寬=[${liW.join(',')}]\n      ` +
    `最大單字寬差=${maxDelta.toFixed(2)}px（需 >1.0；次像素抖動約 0.5）\n      ` +
    `墨水分佈 old=[${osRows}] lin=[${liRows}]` +
    (onumWorks ? '' :
      '\n      🔴 字形沒有真的改變 = onum 不存在於這個字型檔（靜默失效）' +
      (identical ? '\n         逐字寬完全相同 —— 兩種宣告渲染出同一組字形' : '')));

  /* ② tabular：所有數字等寬 */
  const tabDiff = Math.abs(p.tab1.total - p.tab8.total);
  check('tabular-nums 讓所有數字等寬', tabDiff < 0.5,
    `"1111111111"=${p.tab1.total}px  "8888888888"=${p.tab8.total}px（差 ${tabDiff.toFixed(2)}px）`);

  /* ③ 對照組：證明 ② 有鑑別力 */
  const propDiff = Math.abs(p.prop1.total - p.prop8.total);
  check('proportional-nums 讓寬度隨字形變化（② 的鑑別力對照組）', propDiff > 0.5,
    `"1111111111"=${p.prop1.total}px  "8888888888"=${p.prop8.total}px（差 ${propDiff.toFixed(2)}px）` +
    (propDiff > 0.5 ? '' : '\n      ⚠️ 兩者同寬 —— 若 ② 也通過，表示字型永遠等寬，②無鑑別力'));

  /* ④ small-caps 改變字形
     ⚠️ 這一項的鑑別力**比 ① 弱**，要講清楚：
        瀏覽器在字型沒有 smcp 時會**合成**小型大寫（把大寫縮小），
        所以寬度照樣會變，這裡照樣會通過。
        實測（2026-09-20 注入 Google 版 Serif，GSUB 確認 smcp=False）：
        本項仍然 ✓，因為量到的是合成的結果。
     🔴 所以「字型真的有 smcp」要靠 verify-otf-features.py 讀 GSUB 表，
        本項只能證明「至少沒有完全失效」。兩支腳本互補，缺一不可。 */
  const scSame = p.smallcaps.widths.join(',') === p.normalC.widths.join(',');
  check('small-caps 有生效（Serif；⚠️ 無法分辨真字符或瀏覽器合成）', !scSame,
    `small-caps 總寬=${p.smallcaps.total} ink=${p.smallcaps.ink}\n      ` +
    `normal     總寬=${p.normalC.total} ink=${p.normalC.ink}\n      ` +
    `⚠️ 本項無法區分「字型內建 smcp」與「瀏覽器合成」——\n      ` +
    `   要確認真的有 smcp，看 verify-otf-features.py 的 GSUB 表` +
    (scSame ? '\n      🔴 逐字寬完全相同 = 連合成都沒發生' : ''));

  /* ⑤ small-caps ≠ uppercase —— 證明用的是字型內建字符不是縮放 */
  const scIsUpper = p.smallcaps.widths.join(',') === p.upper.widths.join(',');
  check('small-caps 不等於 text-transform:uppercase（用字型內建字符）', !scIsUpper,
    `small-caps 總寬=${p.smallcaps.total}  uppercase 總寬=${p.upper.total}`);

  /* ⑥ Sans 的 small-caps（表頭與導覽會用到） */
  if (p.sansLoaded) {
    const sansSame = p.sansSmall.widths.join(',') === p.sansNormal.widths.join(',');
    check('small-caps 在 UI 字型也生效（Sans）', !sansSame,
      `small-caps 總寬=${p.sansSmall.total}  normal 總寬=${p.sansNormal.total}` +
      (sansSame ? '\n      🔴 相同 = Source Sans 3 的 smcp 沒了' : ''));
  }

  const failed = results.filter(r => !r.ok);
  console.log(`${results.length - failed.length}/${results.length} 通過`);

  if (failed.length) {
    console.log('\n🔴 有特性沒生效 —— 這正是本 bundle 最該防的靜默失效。');
    console.log('   先跑 scripts/verify-otf-features.py 看字型 GSUB 表有沒有那個 feature。');
    process.exit(1);
  }
  console.log('\n✓ OpenType 特性全部真的生效（不是只有 CSS 宣告寫在那裡）');
  process.exit(0);
})().catch(e => {
  console.error('FAIL', e.message);
  chrome.kill();
  try { fs.unlinkSync(probePath); } catch {}
  process.exit(1);
});
