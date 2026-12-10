#!/usr/bin/env node
/**
 * _cy-verify.mjs — 驗 contrast-yield 的核心主張
 *
 * 🔴 判準不是「CSS 裡有沒有 forced-colors」（那只證明我寫了那幾個字），
 *    而是 **開真瀏覽器、強制模擬每一種偏好、量 computed，
 *    確認「意思」在顏色被拿走之後還在**。
 *
 * 「意思還在」怎麼量？四個角色（info/success/warning/error）
 * 在 forced-colors 下顏色會刻意塌成同一個 —— 那是設計，不是 bug。
 * 所以要量的是：塌掉之後，**還有幾個非顏色的維度能區分它們**。
 *
 * ⚠ 顏色一律走 canvas 正規化（KNOWN-ISSUES 2026-09-25 第二條）。
 * ⚠ Chrome 有 exit handler，不留永生瀏覽器（scripts/LESSONS.md §十三）。
 *
 * 用法：node scripts/_cy-verify.mjs
 */
import { spawn } from 'node:child_process';
import { writeFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = path.join(ROOT, 'bundles/contrast-yield');
const PAGES = ['ui-kit.html', 'article.html', 'dashboard.html'];
const PORT = 9650 + Math.floor(Math.random() * 300);
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const profile = await mkdtemp(path.join(tmpdir(), 'cy-verify-'));
const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--headless=new', '--no-first-run', '--disable-gpu', '--hide-scrollbars',
  '--allow-file-access-from-files', '--window-size=1440,1000',
], { stdio: 'ignore' });

let cleaned = false;
const cleanup = () => {
  if (cleaned) return; cleaned = true;
  try { chrome.kill('SIGKILL'); } catch {}
  rm(profile, { recursive: true, force: true }).catch(() => {});
};
process.on('exit', cleanup);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { cleanup(); process.exit(1); });
process.on('uncaughtException', e => { cleanup(); console.error(e); process.exit(1); });

async function wsUrl() {
  for (let i = 0; i < 60; i++) {
    try {
      const j = await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json();
      if (j.webSocketDebuggerUrl) return j.webSocketDebuggerUrl;
    } catch {}
    await new Promise(r => setTimeout(r, 300));
  }
  throw new Error('Chrome 沒起來');
}
const ws = new globalThis.WebSocket(await wsUrl());
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0; const waiting = new Map();
const consoleErrors = [];
ws.onmessage = e => {
  const m = JSON.parse(e.data);
  if (m.id && waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); }
  if (m.method === 'Log.entryAdded' && m.params?.entry?.level === 'error') consoleErrors.push(m.params.entry.text);
  if (m.method === 'Runtime.exceptionThrown') consoleErrors.push(m.params?.exceptionDetails?.text + ' ' + (m.params?.exceptionDetails?.exception?.description || ''));
};
const send = (method, params = {}, sessionId) => {
  const mid = ++id;
  return new Promise(res => { waiting.set(mid, res); ws.send(JSON.stringify({ id: mid, method, params, sessionId })); });
};
const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank' });
const { result: { sessionId } } = await send('Target.attachToTarget', { targetId, flatten: true });
const S = (m, p) => send(m, p, sessionId);
await S('Page.enable'); await S('Runtime.enable'); await S('Log.enable');

async function evalJs(expr) {
  const r = await S('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  const ex = r.result?.exceptionDetails;
  if (ex) throw new Error(ex.exception?.description || ex.text);
  return r.result?.result?.value;
}
async function goto(url) { await S('Page.navigate', { url }); await new Promise(r => setTimeout(r, 1500)); }
async function media(features) { await S('Emulation.setEmulatedMedia', { features }); }

/* 取樣：四個 alert 角色的完整樣貌（顏色 + 非顏色維度） */
const SAMPLE = `(() => {
  const cx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const norm = s => { if (!s) return null;
    cx.fillStyle = '#000'; cx.fillStyle = s; cx.fillRect(0,0,1,1);
    const d = cx.getImageData(0,0,1,1).data;
    return d[0]+','+d[1]+','+d[2]+','+(d[3]/255).toFixed(2); };
  const roles = ['info','success','warning','error'];
  const alerts = {};
  for (const r of roles) {
    const el = document.querySelector('.cy-alert--' + r);
    if (!el) continue;
    const cs = getComputedStyle(el), be = getComputedStyle(el, '::before');
    alerts[r] = {
      bg: norm(cs.backgroundColor),
      flagColor: norm(cs.borderInlineStartColor),
      flagWidth: parseFloat(cs.borderInlineStartWidth),
      weight: cs.fontWeight,
      glyph: be.content,
      borderStyle: cs.borderTopStyle,
      borderWidth: parseFloat(cs.borderTopWidth),
    };
  }
  const tags = {};
  for (const r of roles) {
    const el = document.querySelector('.cy-tag--' + r);
    if (!el) continue;
    const cs = getComputedStyle(el);
    tags[r] = { color: norm(cs.color), bg: norm(cs.backgroundColor),
                style: cs.borderTopStyle, width: parseFloat(cs.borderTopWidth) };
  }
  const btn = document.querySelector('.cy-btn:not(.cy-btn--outline):not(:disabled)');
  const btnOut = document.querySelector('.cy-btn--outline');
  const btnDis = document.querySelector('.cy-btn:disabled');
  const box = el => { if (!el) return null; const r = el.getBoundingClientRect();
    return { w: Math.round(r.width), h: Math.round(r.height) }; };
  const st = el => { if (!el) return null; const cs = getComputedStyle(el);
    return { bg: norm(cs.backgroundColor), color: norm(cs.color),
             shadow: cs.boxShadow, borderStyle: cs.borderTopStyle,
             borderWidth: parseFloat(cs.borderTopWidth), box: box(el) }; };
  // 焦點環：實際 focus 一個連結再量
  const link = document.querySelector('main a[href]');
  let focus = null;
  if (link) { link.focus();
    const cs = getComputedStyle(link);
    focus = { outlineStyle: cs.outlineStyle, outlineWidth: parseFloat(cs.outlineWidth),
              outlineColor: norm(cs.outlineColor), shadow: cs.boxShadow };
    link.blur(); }
  const body = getComputedStyle(document.body);
  return {
    title: document.title,
    mq: {
      forced: matchMedia('(forced-colors: active)').matches,
      more: matchMedia('(prefers-contrast: more)').matches,
      less: matchMedia('(prefers-contrast: less)').matches,
      motion: matchMedia('(prefers-reduced-motion: reduce)').matches,
    },
    bodyBg: norm(body.backgroundColor), bodyColor: norm(body.color),
    alerts, tags, focus,
    btn: st(btn), btnOut: st(btnOut), btnDis: st(btnDis),
    // 連結底線：forced-colors 下顏色可能與周圍同色，底線是唯一訊號
    linkDecoration: link ? getComputedStyle(link).textDecorationLine : null,
    // 卡片邊框（底色塌了之後唯一的界線）
    card: (() => { const c = document.querySelector('.cy-card'); if (!c) return null;
      const cs = getComputedStyle(c);
      return { bg: norm(cs.backgroundColor), borderColor: norm(cs.borderTopColor),
               borderWidth: parseFloat(cs.borderTopWidth) }; })(),
    band: (() => { const b = document.querySelector('.cy-band'); if (!b) return null;
      const cs = getComputedStyle(b);
      return { bg: norm(cs.backgroundColor), borderColor: norm(cs.borderBlockStartColor),
               borderWidth: parseFloat(cs.borderBlockStartWidth) }; })(),
  };
})()`;

const data = {};
const MODES = [
  ['normal', []],
  ['forced', [{ name: 'forced-colors', value: 'active' }]],
  ['more', [{ name: 'prefers-contrast', value: 'more' }]],
  ['less', [{ name: 'prefers-contrast', value: 'less' }]],
  ['motion', [{ name: 'prefers-reduced-motion', value: 'reduce' }]],
];

for (const page of PAGES) {
  data[page] = {};
  for (const [mode, features] of MODES) {
    await media(features);
    await goto(pathToFileURL(path.join(DIR, 'examples', page)).href);
    data[page][mode] = await evalJs(SAMPLE);
  }
}
cleanup();

/* ════════════════ 斷言 ════════════════ */
let pass = 0, fail = 0;
const chk = (label, cond, detail = '') => {
  if (cond) { pass++; console.log(`  ✅ ${label}${detail ? '  ' + detail : ''}`); }
  else { fail++; console.log(`  🔴 ${label}${detail ? '  ' + detail : ''}`); }
};

const K = data['ui-kit.html'];
const ROLES = ['info', 'success', 'warning', 'error'];

console.log('\n① 模擬真的生效（不驗這個，後面全部沒意義）');
chk('normal 模式沒有任何偏好為真', !K.normal.mq.forced && !K.normal.mq.more && !K.normal.mq.less);
chk('forced-colors 模擬生效', K.forced.mq.forced);
chk('prefers-contrast: more 模擬生效', K.more.mq.more);
chk('prefers-contrast: less 模擬生效', K.less.mq.less);
chk('prefers-reduced-motion 模擬生效', K.motion.mq.motion);

console.log('\n② 一般模式：四個角色靠顏色區分（先證明有東西可以失去）');
{
  const bgs = new Set(ROLES.map(r => K.normal.alerts[r]?.bg));
  chk('四個 alert 底色互不相同', bgs.size === 4, `${bgs.size}/4`);
  const flags = new Set(ROLES.map(r => K.normal.alerts[r]?.flagColor));
  chk('四個旗標顏色互不相同', flags.size === 4, `${flags.size}/4`);
}

console.log('\n③ forced-colors：顏色確實被拿走（這是前提，不是失敗）');
{
  const bgs = new Set(ROLES.map(r => K.forced.alerts[r]?.bg));
  chk('四個 alert 底色塌成同一個（設計如此）', bgs.size === 1, `${bgs.size} 種`);
  chk('body 底色被系統接管', K.normal.bodyBg !== K.forced.bodyBg,
      `${K.normal.bodyBg} → ${K.forced.bodyBg}`);
}

console.log('\n④ 🔴 核心：顏色沒了之後，意思還在嗎');
{
  const glyphs = new Set(ROLES.map(r => K.forced.alerts[r]?.glyph));
  chk('四個角色的圖示字形仍互不相同', glyphs.size === 4,
      [...glyphs].join(' '));

  const errW = K.forced.alerts.error?.flagWidth;
  const otherW = ROLES.filter(r => r !== 'error').map(r => K.forced.alerts[r]?.flagWidth);
  chk('error 的旗標比其他角色厚', otherW.every(w => errW > w),
      `error ${errW}px vs ${otherW.join('/')}px`);

  chk('error 的字重比其他角色重',
      ROLES.filter(r => r !== 'error').every(r =>
        Number(K.forced.alerts.error?.weight) > Number(K.forced.alerts[r]?.weight)),
      `error ${K.forced.alerts.error?.weight}`);

  chk('alert 四邊都畫出邊框（底色塌了之後的界線）',
      K.forced.alerts.info?.borderWidth > 0,
      `${K.forced.alerts.info?.borderWidth}px`);

  const styles = new Set(ROLES.map(r => K.forced.tags[r]?.style));
  chk('四個標籤用邊框線型區分', styles.size === 4, [...styles].join(' '));
}

console.log('\n⑤ 按鈕：陰影沒了，框還在，尺寸不變');
{
  chk('一般模式 outline 按鈕用 inset 陰影',
      /inset/.test(K.normal.btnOut?.shadow || ''), K.normal.btnOut?.shadow?.slice(0, 40));
  chk('forced-colors 下陰影被移除',
      !/inset/.test(K.forced.btnOut?.shadow || '') || K.forced.btnOut?.shadow === 'none',
      K.forced.btnOut?.shadow);
  chk('forced-colors 下改用 border 補回',
      K.forced.btnOut?.borderWidth > 0, `${K.forced.btnOut?.borderWidth}px`);
  const dn = K.normal.btn?.box, df = K.forced.btn?.box;
  chk('主按鈕尺寸在兩種模式下一致（padding 有補償）',
      dn && df && Math.abs(dn.w - df.w) <= 1 && Math.abs(dn.h - df.h) <= 1,
      `${dn?.w}×${dn?.h} vs ${df?.w}×${df?.h}`);
  chk('實心與外框按鈕用線型區分（solid vs dashed）',
      K.forced.btn?.borderStyle !== K.forced.btnOut?.borderStyle,
      `${K.forced.btn?.borderStyle} vs ${K.forced.btnOut?.borderStyle}`);
  chk('停用按鈕在 forced-colors 下用 GrayText（非作者色）',
      K.forced.btnDis?.color !== K.normal.btnDis?.color,
      `${K.normal.btnDis?.color} → ${K.forced.btnDis?.color}`);
}

console.log('\n⑥ 焦點環：用 outline 不用 box-shadow');
{
  chk('一般模式焦點環是 outline 且有寬度',
      K.normal.focus?.outlineStyle === 'solid' && K.normal.focus?.outlineWidth >= 3,
      `${K.normal.focus?.outlineStyle} ${K.normal.focus?.outlineWidth}px`);
  chk('焦點環不依賴 box-shadow',
      !/rgb/.test(K.normal.focus?.shadow || 'none') || K.normal.focus?.shadow === 'none',
      K.normal.focus?.shadow);
  chk('forced-colors 下焦點環仍存在且加粗',
      K.forced.focus?.outlineWidth >= K.normal.focus?.outlineWidth,
      `${K.normal.focus?.outlineWidth} → ${K.forced.focus?.outlineWidth}px`);
  chk('連結有底線（顏色失效時唯一的連結訊號）',
      /underline/.test(K.forced.linkDecoration || ''), K.forced.linkDecoration);
}

console.log('\n⑦ 深色帶與卡片：底色塌了之後界線還在');
{
  chk('深色帶在一般模式邊框與底色同色（看不見）',
      K.normal.band?.bg === K.normal.band?.borderColor,
      `${K.normal.band?.bg}`);
  chk('深色帶在 forced-colors 下邊框與底色不同色（看得見）',
      K.forced.band?.bg !== K.forced.band?.borderColor,
      `${K.forced.band?.bg} / ${K.forced.band?.borderColor}`);
  chk('卡片邊框在 forced-colors 下仍有寬度',
      K.forced.card?.borderWidth > 0, `${K.forced.card?.borderWidth}px`);
}

console.log('\n⑧ prefers-contrast: more 真的改變了畫面（不是只寫了規則）');
{
  chk('more 模式 body 文字色與一般模式不同',
      K.normal.bodyColor !== K.more.bodyColor,
      `${K.normal.bodyColor} → ${K.more.bodyColor}`);
  chk('more 模式 alert 底色變白（改靠邊框區分）',
      new Set(ROLES.map(r => K.more.alerts[r]?.bg)).size === 1,
      K.more.alerts.info?.bg);
  chk('more 模式旗標顏色仍互不相同（顏色還在，只是更深）',
      new Set(ROLES.map(r => K.more.alerts[r]?.flagColor)).size === 4);
}

console.log('\n⑨ prefers-contrast: less 只放鬆分隔線，不動文字');
{
  chk('less 模式卡片邊框顏色變柔',
      K.less.card?.borderColor !== K.normal.card?.borderColor,
      `${K.normal.card?.borderColor} → ${K.less.card?.borderColor}`);
  /* 🔴 初版這裡寫的是 `K.less.bodyColor !== null` —— 那是**永遠為真的空斷言**，
     它讓這一項在任何情況下都綠，包括我真的把文字改成灰色的時候。
     改成實算對比：less 模式的文字對紙面必須仍達 AA 4.5:1。 */
  const lin = c => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const lum = s => { const [r, g, b] = s.split(',').map(Number);
                     return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b); };
  const cr = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
                         return (x + 0.05) / (y + 0.05); };
  const lessRatio = cr(K.less.bodyColor, K.less.bodyBg);
  chk('less 模式文字對紙面仍達 AA（只放鬆分隔線，不動文字）',
      lessRatio >= 4.5, `${lessRatio.toFixed(2)}:1`);
  const normRatio = cr(K.normal.bodyColor, K.normal.bodyBg);
  chk('less 模式的分隔線確實比文字先變柔',
      cr(K.less.card.borderColor, K.less.bodyBg) < cr(K.normal.card.borderColor, K.normal.bodyBg)
      && lessRatio >= normRatio * 0.6,
      `文字 ${normRatio.toFixed(2)} → ${lessRatio.toFixed(2)}`);
}

console.log('\n⑩ 三個頁面都成立（不是只有 ui-kit 對）');
for (const page of PAGES) {
  const d = data[page];
  const hasAlert = d.forced.alerts && Object.keys(d.forced.alerts).length > 0;
  if (hasAlert) {
    const gs = new Set(Object.values(d.forced.alerts).map(a => a.glyph));
    chk(`${page}：forced-colors 下圖示字形各不相同`,
        gs.size === Object.keys(d.forced.alerts).length, `${gs.size} 種`);
  }
  chk(`${page}：forced-colors 下 body 色被接管`,
      d.normal.bodyBg !== d.forced.bodyBg);
}

console.log('\n⑪ JS 紅線：頁面載入時沒有拋出行內顏色錯誤');
chk('三頁的 console 都沒有 ContrastYield 紅線錯誤',
    !consoleErrors.some(t => /ContrastYield/.test(t)),
    consoleErrors.filter(t => /ContrastYield/.test(t))[0] || '');
chk('三頁的 console 沒有其他 JS 例外',
    consoleErrors.length === 0, consoleErrors.slice(0, 2).join(' | '));

await writeFile(path.join(ROOT, 'scripts/_cy-verify.json'),
  JSON.stringify({ at: new Date().toISOString(), data, consoleErrors }, null, 2));

console.log(`\n${fail === 0 ? '✅' : '🔴'} ${pass}/${pass + fail} 項通過`);
console.log('→ scripts/_cy-verify.json');
process.exit(fail === 0 ? 0 : 1);
