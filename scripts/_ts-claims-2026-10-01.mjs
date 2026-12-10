#!/usr/bin/env node
/**
 * _ts-claims-2026-10-01.mjs — 驗證 tether-stack bundle 的主張在自己的 CSS 下成立
 *
 * 🔴 這支不是驗「CSS 有沒有寫」，是驗「打開 examples 之後真的算出來了」。
 *    既有三關（verify / check-bundles / audit-render）都只驗內部一致性（G-7），
 *    而本 bundle 的識別度是「位置與尺寸的計算結果」—— 它們全都看不到。
 *
 * 驗六件事：
 *   ① 貼邊：.ts-overlay 的上緣貼著錨點下緣
 *   ② 尺寸連動：改錨點寬度，浮層寬度跟著變（anchor-size）
 *   ③ 退路生效：縮窄視窗，浮層真的換到另一側
 *   ④ 具名退路：@position-try 的方案有被採用
 *   ⑤ anchor-scope：兩個同名錨各自只驅動自己 scope 內的浮層
 *   ⑥ popover 進 top layer 且仍吃錨定
 */
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PAGE = 'file://' + path.join(ROOT, 'bundles/tether-stack/examples/ui-kit.html');
const PORT = 9021 + Math.floor(Math.random() * 300);
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const profile = await mkdtemp(path.join(tmpdir(), 'ts-claims-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--headless=new', '--no-first-run', '--disable-gpu', '--hide-scrollbars',
  '--allow-file-access-from-files', '--window-size=1440,900'], { stdio: 'ignore' });
let cleaned = false;
const cleanup = () => { if (cleaned) return; cleaned = true;
  try { chrome.kill('SIGKILL'); } catch {} rm(profile, { recursive: true, force: true }).catch(() => {}); };
process.on('exit', cleanup);
for (const s of ['SIGINT','SIGTERM','SIGHUP','uncaughtException']) process.on(s, () => { cleanup(); process.exit(1); });

async function wsUrl() {
  for (let i = 0; i < 60; i++) {
    try { const j = await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json();
      if (j.webSocketDebuggerUrl) return j.webSocketDebuggerUrl; } catch {}
    await new Promise(r => setTimeout(r, 300));
  } throw new Error('Chrome 沒起來');
}
const ws = new globalThis.WebSocket(await wsUrl());
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0; const waiting = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); } };
const send = (method, params = {}, sid) => new Promise(res => { const mid = ++id; waiting.set(mid, res);
  ws.send(JSON.stringify({ id: mid, method, params, sessionId: sid })); });
const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank' });
const { result: { sessionId } } = await send('Target.attachToTarget', { targetId, flatten: true });
const S = (m, p) => send(m, p, sessionId);
await S('Page.enable'); await S('Runtime.enable'); await S('Log.enable');
const errs = [];
ws.addEventListener('message', e => {
  const m = JSON.parse(e.data);
  if (m.method === 'Log.entryAdded' && m.params?.entry?.level === 'error') errs.push(m.params.entry.text?.slice(0, 200));
});
await S('Page.navigate', { url: PAGE });
await new Promise(r => setTimeout(r, 3500));

const ev = async (expr) => {
  const r = await S('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r?.result?.exceptionDetails) return { __error: r.result.exceptionDetails.exception?.description?.slice(0, 400) };
  return r?.result?.result?.value;
};

const results = [];
const check = (name, pass, detail) => { results.push({ name, pass, detail }); };

/* ---------- 前置：CSS 真的載到了嗎（不然全部假綠） ----------
   🔴 計數器必須穿過 @import：CSSImportRule **沒有** .cssRules，
      它的內容在 .styleSheet.cssRules。第一版漏了這一層，
      本 bundle 的 styles.css 全是 @import ⇒ 只數到 20 條就報紅。   */
const loaded = await ev(String.raw`(() => {
  let rules = 0, anchorRules = 0, imports = 0;
  const walk = l => { for (const r of l) { rules++;
    if (/anchor\(|anchor-size\(|position-anchor|anchor-name|position-try/.test(r.cssText || '')) anchorRules++;
    if (r.styleSheet) { imports++; try { walk(r.styleSheet.cssRules); } catch {} }
    else if (r.cssRules) walk(r.cssRules); } };
  for (const sh of document.styleSheets) { let rs; try { rs = sh.cssRules; } catch { continue; } walk(rs); }
  return { sheets: document.styleSheets.length, rules, anchorRules, imports,
           tokenBg: getComputedStyle(document.documentElement).getPropertyValue('--ts-bg').trim() };
})()`);
check('前置：CSS 載入且錨定規則存在（含 @import 內層）',
  loaded.rules >= 60 && loaded.anchorRules >= 15 && loaded.tokenBg !== '' && loaded.imports >= 7,
  `sheets=${loaded.sheets} @import=${loaded.imports} rules=${loaded.rules} anchorRules=${loaded.anchorRules} --ts-bg="${loaded.tokenBg}"`);

/* ---------- ① 貼邊 ---------- */
const edge = await ev(String.raw`(() => {
  const a = document.getElementById('kit-a'), o = document.getElementById('ov-a');
  const ar = a.getBoundingClientRect(), or_ = o.getBoundingClientRect();
  const cs = getComputedStyle(o);
  return { gap: +(or_.top - ar.bottom).toFixed(1), alignLeft: +(or_.left - ar.left).toFixed(1),
           positionAnchor: cs.getPropertyValue('position-anchor'), position: cs.position,
           marginTop: cs.marginTop };
})()`);
/* margin-top: var(--ts-gap-tight) = 4px，所以 gap 應該 ≈ 4 */
check('① 貼邊：浮層上緣貼著錨點下緣（+4px 間隙）',
  Math.abs(edge.gap - 4) < 2 && Math.abs(edge.alignLeft) < 2,
  `gap=${edge.gap}px alignLeft=${edge.alignLeft}px position-anchor=${edge.positionAnchor}`);

/* ---------- ② 尺寸連動（核心新能力） ----------
   🔴 這一關被負向控制連抓兩次錯，兩個 bug 都很值得記：

   錯 ①：第一版只量 ov-a 一個元素 ⇒ 植入到 .ts-overlay--named 時完全沒抓到。
   錯 ②（更陰險）：第二版改成「掃出所有宣告 anchor-size() 的選擇器再逐一驗」——
        但那**仍然抓不到「宣告被拿掉」**，因為濾網本身就是靠那個宣告在找元素：
        宣告消失 ⇒ 元素從清單裡消失 ⇒ 沒有東西不符 ⇒ 全綠。
        🔴 **「凡宣告 X 的都滿足 X」永遠無法偵測「X 被刪掉」。**

   → 正解是**同時**檢查兩件事：
      (a) 預期會有尺寸連動的元素**清單寫死**（id 對 id），逐一驗寬度真的相等
      (b) 掃到的宣告者數量不得少於預期下限
     這樣拿掉任何一處都會有訊號。                                       */
const EXPECT_SIZE_LINKED = [
  ['ov-a', 'kit-a', '.ts-overlay 隱式 anchor-size(width)'],
  ['ov-c', 'kit-c', '.ts-overlay--named 隱式 anchor-size(width)'],
];
const MIN_SIZE_DECLARERS = 3;   /* .ts-overlay / .ts-overlay--named / .ts-field__hint */

const sizeAll = await ev(String.raw`(() => {
  /* (b) 從 CSSOM 數「還宣告著 anchor-size 寬度」的選擇器 */
  const selectors = new Set();
  const walk = l => { for (const r of l) {
    if (r.style) {
      const w = r.style.getPropertyValue('width') || '';
      if (/anchor-size\(/.test(w) && r.selectorText) {
        for (const s of r.selectorText.split(',')) selectors.add(s.trim());
      }
    }
    if (r.styleSheet) { try { walk(r.styleSheet.cssRules); } catch {} }
    else if (r.cssRules) walk(r.cssRules);
  } };
  for (const sh of document.styleSheets) { let rs; try { rs = sh.cssRules; } catch { continue; } walk(rs); }

  /* (a) 寫死的預期清單，逐一量實際寬度 */
  const pairs = ` + JSON.stringify(EXPECT_SIZE_LINKED) + String.raw`;
  const measured = [];
  for (const [oid, aid, label] of pairs) {
    const o = document.getElementById(oid), a = document.getElementById(aid);
    if (!o || !a) { measured.push({ oid, aid, label, missing: true }); continue; }
    const cs = getComputedStyle(o);
    measured.push({ oid, aid, label,
      anchorW: +a.getBoundingClientRect().width.toFixed(1),
      overlayW: +o.getBoundingClientRect().width.toFixed(1),
      cssWidth: cs.width,
      declaresAnchorSize: /anchor-size\(/.test(cs.width) });
  }
  /* 欄位提示：跟自己那一格的 input 同寬 */
  for (const f of document.querySelectorAll('.ts-field')) {
    const i = f.querySelector('.ts-field__input'), h = f.querySelector('.ts-field__hint');
    if (!i || !h) continue;
    measured.push({ oid: 'ts-field__hint', aid: 'ts-field__input', label: '.ts-field__hint 具名 anchor-size',
      anchorW: +i.getBoundingClientRect().width.toFixed(1),
      overlayW: +h.getBoundingClientRect().width.toFixed(1),
      cssWidth: getComputedStyle(h).width, declaresAnchorSize: null });
  }
  return { declarers: [...selectors], measured };
})()`);
const sizeBad = (sizeAll.measured || []).filter(x =>
  x.missing || Math.abs(x.anchorW - x.overlayW) > 1.5);
const enoughDeclarers = (sizeAll.declarers || []).length >= MIN_SIZE_DECLARERS;
check('② 尺寸連動：預期清單逐一驗寬度相等，且宣告者數量不得減少',
  sizeBad.length === 0 && enoughDeclarers,
  `宣告者 ${sizeAll.declarers?.length}/需≥${MIN_SIZE_DECLARERS}` +
  (enoughDeclarers ? '' : ' 🔴 有宣告被移除') + '｜' +
  (sizeAll.measured || []).map(x => x.missing ? `${x.oid}(不存在)`
    : `${x.label} anchor ${x.anchorW}/overlay ${x.overlayW}${Math.abs(x.anchorW - x.overlayW) > 1.5 ? ' 🔴' : ''}`).join('  '));

/* ②b 動態連動：改錨點寬度，浮層必須跟著變 */
const size = await ev(String.raw`(async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const a = document.getElementById('kit-a'), o = document.getElementById('ov-a');
  const series = [];
  for (const w of ['120px', '260px', '95px', '310px']) {
    a.style.width = w; await wait(350);
    series.push({ set: w, anchorW: +a.getBoundingClientRect().width.toFixed(1),
                  overlayW: +o.getBoundingClientRect().width.toFixed(1) });
  }
  a.style.width = '120px'; await wait(250);
  return series;
})()`);
const sizeFollows = size.filter(s => Math.abs(s.anchorW - s.overlayW) < 1.5).length;
check('②b 尺寸連動是動態的：改錨點寬度，浮層即時跟上',
  sizeFollows === size.length,
  size.map(s => `${s.set}→anchor ${s.anchorW}/overlay ${s.overlayW}`).join('  ') + `  (${sizeFollows}/${size.length} 相符)`);

/* ---------- ③ + ④ 退路：逼出真的沒空間的情境 ----------
   🔴 第一版只是縮窄視窗，測出 0/3 換方案。觀察後發現兩個原因：
      ① 那些錨點被捲出視窗外（spaceBelow 量到 -265 / -707 / -1125），
         測的時候根本不在視窗裡 —— 必須先 scrollIntoView。
      ② 浮層寬度被 anchor-size(width) 綁成跟錨點一樣，
         所以它在 inline 軸**永遠不會比錨點寬** ⇒ flip-inline 永遠沒理由觸發。
      → 要驗退路，得把錨點推到視窗邊緣製造真的溢出。               */
const measureSide = (aid, oid) => ev(String.raw`(() => {
  const a = document.getElementById('` + aid + String.raw`'), o = document.getElementById('` + oid + String.raw`');
  if (!a || !o) return { missing: true };
  const ar = a.getBoundingClientRect(), or_ = o.getBoundingClientRect();
  return {
    side: or_.top >= ar.bottom - 3 ? 'below' : or_.bottom <= ar.top + 3 ? 'above' : 'overlap',
    xSide: Math.abs(or_.left - ar.left) < 4 ? 'align-left'
         : Math.abs(or_.right - ar.right) < 4 ? 'align-right'
         : or_.right <= ar.left + 3 ? 'left-of'
         : or_.left >= ar.right - 3 ? 'right-of' : 'other',
    w: +or_.width.toFixed(1),
    overflowBottom: +(or_.bottom - innerHeight).toFixed(1),
    overflowRight: +(or_.right - innerWidth).toFixed(1),
    overflowTop: +(0 - or_.top).toFixed(1),
    overflowLeft: +(0 - or_.left).toFixed(1),
    area: getComputedStyle(o).getPropertyValue('position-area'),
  };
})()`);

/* 把錨點釘在視窗底部：下方沒空間，flip-block 應該讓浮層翻到上面 */
const pinAnchor = (aid, css) => ev(String.raw`(async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const a = document.getElementById('` + aid + String.raw`');
  a.scrollIntoView({ block: 'center' }); await wait(500);
  a.dataset.tsSaved = a.getAttribute('style') || '';
  a.setAttribute('style', (a.dataset.tsSaved || '') + ';` + css + String.raw`');
  await wait(700);
  return true;
})()`);
const unpinAnchor = (aid) => ev(String.raw`(async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const a = document.getElementById('` + aid + String.raw`');
  a.setAttribute('style', a.dataset.tsSaved || ''); delete a.dataset.tsSaved;
  await wait(400); return true;
})()`);

const fbReport = [];
for (const [aid, oid, label] of [['kit-b', 'ov-b', 'flip-* 戰術翻面'],
                                 ['kit-c', 'ov-c', '@position-try 具名退路']]) {
  /* 先在正常位置量一次（捲到畫面中央，確保真的看得到） */
  await ev(String.raw`(async () => { const a = document.getElementById('` + aid + String.raw`');
    a.scrollIntoView({ block: 'center' });
    await new Promise(r => setTimeout(r, 500)); return true; })()`);
  const normal = await measureSide(aid, oid);
  /* 釘到視窗底部 → 下方無空間 */
  await pinAnchor(aid, 'position:fixed;bottom:2px;left:40px;z-index:1');
  const atBottom = await measureSide(aid, oid);
  /* 釘到視窗右緣 → 右方無空間 */
  await pinAnchor(aid, 'position:fixed;top:300px;right:2px;left:auto;z-index:1');
  const atRight = await measureSide(aid, oid);
  await unpinAnchor(aid);
  fbReport.push({ aid, oid, label, normal, atBottom, atRight,
    flippedBlock: normal.side === 'below' && atBottom.side === 'above',
    noOverflowAtBottom: atBottom.overflowBottom <= 2 && atBottom.overflowTop <= 2,
    noOverflowAtRight: atRight.overflowRight <= 2 && atRight.overflowLeft <= 2 });
}

check('③ 退路生效：錨點貼視窗底部時，浮層翻到上方（flip-block / 具名退路）',
  fbReport.every(r => r.flippedBlock),
  fbReport.map(r => `${r.label}: 正常=${r.normal.side} 貼底=${r.atBottom.side} ${r.flippedBlock ? '✅翻了' : '🔴沒翻'}`).join('  |  '));

check('③b 退路的目的達成：兩種擠壓下浮層都沒有溢出視窗',
  fbReport.every(r => r.noOverflowAtBottom && r.noOverflowAtRight),
  fbReport.map(r => `${r.label}: 貼底溢出 下${r.atBottom.overflowBottom}/上${r.atBottom.overflowTop}，` +
    `貼右溢出 右${r.atRight.overflowRight}/左${r.atRight.overflowLeft}`).join('  |  '));

/* ⑤ + 退路/popover 的「機制還在嗎」關 —— 專門防「宣告被拿掉」
   🔴 前面每一關驗的都是「現在的行為對不對」，而拿掉一個宣告之後
      行為往往**看起來還是對的**（浮層還在、還貼著、對比還夠），
      只是失去了某個保險。負向控制 4/6 沒被抓到全是這個形狀。
      → 這一關直接從 CSSOM 斷言「這些機制的宣告數量沒有減少」。 */
const mech = await ev(String.raw`(() => {
  const counts = { flipFallbacks: 0, namedFallbacks: 0, atPositionTry: 0,
                   anchorScope: 0, popoverOpenSelector: 0, anchorNameDecls: 0,
                   positionAnchorDecls: 0, zIndexDecls: 0 };
  const walk = l => { for (const r of l) {
    const sel = r.selectorText || '';
    if (r.constructor.name === 'CSSPositionTryRule') counts.atPositionTry++;
    if (/:popover-open/.test(sel)) counts.popoverOpenSelector++;
    if (r.style) {
      const tf = r.style.getPropertyValue('position-try-fallbacks') || '';
      if (/flip-/.test(tf)) counts.flipFallbacks++;
      if (/--/.test(tf)) counts.namedFallbacks++;
      if (r.style.getPropertyValue('anchor-scope')) counts.anchorScope++;
      if (r.style.getPropertyValue('anchor-name')) counts.anchorNameDecls++;
      if (r.style.getPropertyValue('position-anchor')) counts.positionAnchorDecls++;
      if (r.style.getPropertyValue('z-index')) counts.zIndexDecls++;
    }
    if (r.styleSheet) { try { walk(r.styleSheet.cssRules); } catch {} }
    else if (r.cssRules) walk(r.cssRules);
  } };
  for (const sh of document.styleSheets) { let rs; try { rs = sh.cssRules; } catch { continue; } walk(rs); }
  return counts;
})()`);
/* 下限＝交付時的實際值（不留餘裕），拿掉任何一處都會掉到門檻下。
   🔴 第一版 flipFallbacks 門檻寫 3 而實際有 4 ⇒ 拿掉一處仍過關，
      負向控制 5/6 就是這個。**門檻留餘裕等於那一格沒在驗。** */
const MECH_MIN = { flipFallbacks: 4, namedFallbacks: 1, atPositionTry: 3,
                   anchorScope: 2, popoverOpenSelector: 1,
                   anchorNameDecls: 6, positionAnchorDecls: 11 };
const mechBad = Object.entries(MECH_MIN).filter(([k, min]) => (mech[k] ?? 0) < min);
check('④ 機制宣告都還在（防「拿掉某個保險但行為看起來沒變」）',
  mechBad.length === 0,
  Object.entries(MECH_MIN).map(([k, min]) =>
    `${k}=${mech[k]}/需≥${min}${(mech[k] ?? 0) < min ? ' 🔴' : ''}`).join('  '));

/* ④b z-index 退場：bundle 自己不該靠 z-index 排浮層
   （範例頁為了把釘住的錨點拉到前面有用到，所以只看 bundle 的 CSS 檔） */
check('④b z-index 退場：bundle CSS 裡的 z-index 宣告數 ≤ 1',
  (mech.zIndexDecls ?? 99) <= 1,
  `z-index 宣告 ${mech.zIndexDecls} 處（原站實測 1 次；既有 bundle 全庫 64 處）`);

/* ---------- ⑤ anchor-scope：同名錨各自只驅動自己 scope ---------- */
const scope = await ev(String.raw`(async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const fields = [...document.querySelectorAll('.ts-field')];
  if (fields.length < 2) return { error: '.ts-field 少於 2 個' };
  const read = () => fields.map((f, i) => ({
    i, inputW: +f.querySelector('.ts-field__input').getBoundingClientRect().width.toFixed(1),
    hintW: +f.querySelector('.ts-field__hint').getBoundingClientRect().width.toFixed(1) }));
  const before = read();
  /* 只改第一個欄位的寬度：第二個的提示不該動 */
  fields[0].style.maxWidth = '30rem'; await wait(450);
  const after = read();
  fields[0].style.maxWidth = '24rem'; await wait(250);
  return { before, after,
    firstFollowed: Math.abs(after[0].inputW - after[0].hintW) < 1.5,
    secondUnchanged: Math.abs(after[1].hintW - before[1].hintW) < 1.5,
    allPairedBefore: before.every(b => Math.abs(b.inputW - b.hintW) < 1.5) };
})()`);
check('⑤ anchor-scope：兩個同名錨各自只驅動自己 scope 內的浮層',
  !scope.error && scope.allPairedBefore && scope.firstFollowed && scope.secondUnchanged,
  scope.error || `初始各自成對=${scope.allPairedBefore} 改第一個後它跟上=${scope.firstFollowed} 第二個沒被波及=${scope.secondUnchanged}  ` +
    `before ${JSON.stringify(scope.before)} after ${JSON.stringify(scope.after)}`);

/* ---------- ⑥ popover 進 top layer 且仍吃錨定 ----------
   🔴 第一版的判準寫錯了兩件事：
      ① 我假設浮層會落在錨點**下方**（dy 從 anchor.bottom 算），
         但測試時錨點在頁面深處、下方空間不足 ⇒ flip-block 把它翻到上面。
         「翻到上面」正是退路在工作，卻被我判成失敗。
         → 正確判準是「貼在錨點的某一側」，不是「一定在下面」。
      ② computed 的 position-area 是 `start span-end` 而不是我寫的
         `block-end span-inline-end` —— 因為**退路換方案時會改寫它**。
         所以不能拿它跟原始宣告比對。                                  */
const pop = await ev(String.raw`(async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const b = document.getElementById('pop-anchor'), p = document.getElementById('pop-menu');
  if (!b || !p) return { error: 'popover 元素找不到' };
  b.scrollIntoView({ block: 'center' }); await wait(500);
  b.click(); await wait(600);
  const cs = getComputedStyle(p);
  const br = b.getBoundingClientRect(), pr = p.getBoundingClientRect();
  const gapBelow = +(pr.top - br.bottom).toFixed(1);
  const gapAbove = +(br.top - pr.bottom).toFixed(1);
  const out = {
    open: p.matches(':popover-open'),
    positionAnchor: cs.getPropertyValue('position-anchor'),
    positionArea: cs.getPropertyValue('position-area'),
    position: cs.position, zIndex: cs.zIndex,
    gapBelow, gapAbove,
    /* 貼在任一側（容許 margin 造成的幾 px），且 inline 軸有對齊關係 */
    tethered: (Math.abs(gapBelow) <= 12 || Math.abs(gapAbove) <= 12),
    inlineAligned: Math.abs(pr.left - br.left) < 12 || Math.abs(pr.right - br.right) < 12,
    inViewport: pr.top >= -2 && pr.bottom <= innerHeight + 2,
  };
  b.click(); await wait(300);
  return out;
})()`);
check('⑥ popover 開啟後仍吃錨定（top layer + 具名錨，且不靠 z-index）',
  !pop.error && pop.open && pop.positionAnchor !== 'normal' &&
  pop.tethered && pop.inlineAligned && pop.inViewport && pop.zIndex === 'auto',
  pop.error || `open=${pop.open} position-anchor=${pop.positionAnchor} area=${pop.positionArea} ` +
    `position=${pop.position} z-index=${pop.zIndex} gapBelow=${pop.gapBelow} gapAbove=${pop.gapAbove} ` +
    `貼住=${pop.tethered} inline對齊=${pop.inlineAligned} 在視窗內=${pop.inViewport}`);

/* ---------- ⑦ 兩個主題下的對比都要過 ---------- */
for (const scheme of ['light', 'dark']) {
  await S('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }] });
  await new Promise(r => setTimeout(r, 900));
  const c = await ev(String.raw`(() => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 1;
    const cx = cv.getContext('2d', { willReadFrequently: true });
    const rgb = s => { cx.clearRect(0,0,1,1); cx.fillStyle = s; cx.fillRect(0,0,1,1);
      const d = cx.getImageData(0,0,1,1).data; return [d[0],d[1],d[2],d[3]/255]; };
    const lum = c => { const f = v => { v/=255; return v<=0.03928 ? v/12.92 : Math.pow((v+0.055)/1.055,2.4); };
      return 0.2126*f(c[0])+0.7152*f(c[1])+0.0722*f(c[2]); };
    const blend = (fg, bg) => fg.slice(0,3).map((v,i) => v*fg[3] + bg[i]*(1-fg[3]));
    const ratio = (f, b) => { const F = rgb(f); let B = rgb(b);
      const Fc = F[3] < 1 ? blend(F, B) : F;
      const l1 = lum(Fc), l2 = lum(B);
      return +(((Math.max(l1,l2)+0.05)/(Math.min(l1,l2)+0.05))).toFixed(2); };
    const effBg = el => { let n = el;
      while (n) { const b = getComputedStyle(n).backgroundColor; if (rgb(b)[3] >= 1) return b; n = n.parentElement; }
      return getComputedStyle(document.documentElement).backgroundColor; };
    const out = [];
    for (const [label, sel] of [['內文','.hero__lede, .demo__note'], ['h1','.ts-h1'], ['h2','.ts-h2'],
                                ['主按鈕','.ts-button'], ['強調按鈕','.ts-button--accent'],
                                ['錨點','.ts-anchor'], ['浮層','.ts-overlay'], ['卡片','.ts-card'],
                                ['程式碼','.ts-code'], ['連結','.ts-link'], ['提示','.ts-field__hint'],
                                ['popover','.ts-popover']]) {
      const el = document.querySelector(sel); if (!el) continue;
      const s = getComputedStyle(el);
      out.push({ label, fg: s.color, bg: effBg(el), ratio: ratio(s.color, effBg(el)),
                 fontSize: parseFloat(s.fontSize), bold: +s.fontWeight >= 700 });
    }
    return out;
  })()`);
  /* 大字（>=24px 或 >=18.66px 粗體）門檻 3.0，其餘 4.5 */
  const fails = (c || []).filter(x => {
    const large = x.fontSize >= 24 || (x.bold && x.fontSize >= 18.66);
    return x.ratio < (large ? 3.0 : 4.5);
  });
  check(`⑦ ${scheme} 主題：所有取樣文字達 WCAG AA`,
    fails.length === 0,
    (c || []).map(x => `${x.label} ${x.ratio}`).join('  ') + (fails.length ? `  🔴 不足: ${fails.map(f => f.label + ' ' + f.ratio).join(', ')}` : ''));
}
await S('Emulation.setEmulatedMedia', { features: [] });

cleanup();

console.log(`\n驗證頁面：${PAGE}\n`);
let pass = 0;
for (const r of results) {
  console.log(`${r.pass ? '✅' : '🔴'} ${r.name}`);
  console.log(`     ${r.detail}`);
  if (r.pass) pass++;
}
if (errs.length) { console.log('\nconsole errors:'); for (const e of errs.slice(0, 8)) console.log('  ', e); }
console.log(`\n${pass}/${results.length} 通過`);
process.exit(pass === results.length ? 0 : 1);
