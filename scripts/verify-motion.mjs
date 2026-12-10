#!/usr/bin/env node
/**
 * verify-motion.mjs — 驗證 bundle 的動作層
 *
 * 為什麼要這支：
 *   motion 層是「選配」——不載入 motion.css 版面也要正常。
 *   這種「拿掉還是好的」的設計，正好也讓退化沒有任何訊號：
 *   token 打錯、@media 寫壞、class 沒生效，畫面都不會壞掉，
 *   只是不會動而已。**沉默失敗**（G-10 同型）。
 *
 * 這支驗四件事，每一件都在瀏覽器實測，不讀 CSS 檔字面值：
 *   1. token 真的解析得出值（不是空字串）
 *      → G-36：註解裡的「星號斜線」曾把整個 :root 吃掉，而 @media 那段還正常，
 *        症狀是「部分能動」，肉眼極難發現。
 *   2. class 真的產生 transition / animation
 *   3. prefers-reduced-motion 下真的降級
 *      → 且必須是「動畫關掉」而不是「時長變 0.01ms 卻仍在跑」
 *   4. 不載入 motion.css 時，版面關鍵屬性不變
 *      → 這是「選配」承諾的實質內容，沒驗過就只是口號
 *
 * 用法：
 *   node scripts/verify-motion.mjs <bundle> [...]
 *   node scripts/verify-motion.mjs --all      只驗 catalog 有 motion 的
 */
import { spawn } from 'node:child_process';
import { readFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const BUNDLES = path.join(ROOT, 'bundles');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9700 + Math.floor(Math.random() * 250);
const sleep = ms => new Promise(r => setTimeout(r, ms));

const C = { r: '\x1b[31m', g: '\x1b[32m', y: '\x1b[33m', d: '\x1b[2m', b: '\x1b[1m', x: '\x1b[0m' };
const log = (...a) => console.log(...a);
let pass = true;
const ok = m => log(`  ${C.g}✓${C.x} ${m}`);
const warn = m => { log(`  ${C.y}⚠${C.x} ${m}`); };
const bad = m => { log(`  ${C.r}✗${C.x} ${m}`); pass = false; };

/* ── 目標清單 ───────────────────────────────────────────── */
let args = process.argv.slice(2);
if (args.includes('--all')) {
  const cat = JSON.parse(await readFile(path.join(ROOT, 'catalog', 'index.json'), 'utf8'));
  const items = Array.isArray(cat) ? cat : (cat.systems || cat.items || []);
  args = items
    .filter(i => i.deliverables && i.deliverables.motion)
    .map(i => i.slug);
  if (!args.length) {
    log(`${C.y}catalog 裡沒有任何 bundle 帶 motion 層${C.x}`);
    process.exit(0);
  }
}
if (!args.length) {
  log('用法：node scripts/verify-motion.mjs <bundle> [...] | --all');
  process.exit(2);
}

/* ── CDP ────────────────────────────────────────────────── */
const chrome = spawn(CHROME, [
  '--headless=new', `--remote-debugging-port=${PORT}`,
  '--user-data-dir=/tmp/verify-motion', '--allow-file-access-from-files',
  '--disable-gpu', '--no-first-run', 'about:blank'
], { stdio: 'ignore' });

async function wsUrl() {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      return (await r.json()).webSocketDebuggerUrl;
    } catch { await sleep(300); }
  }
  throw new Error('Chrome 起不來');
}

let ws, msgId = 0;
const pending = new Map();
try {
  ws = new WebSocket(await wsUrl());
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  };
  await new Promise(r => { ws.onopen = r; });
} catch (e) {
  console.error(`${C.r}✗ ${e.message}${C.x}`);
  chrome.kill('SIGKILL');
  process.exit(1);
}
const send = (method, params = {}, sessionId) => new Promise(r => {
  const id = ++msgId;
  pending.set(id, m => r(m.result ?? {}));
  ws.send(JSON.stringify({ id, method, params, sessionId }));
});

/* 注入用的量測腳本。
   ⚠ 這整段會被字串化送進瀏覽器 —— 註解裡不可出現反引號或 星號斜線，
     它們會提前結束模板字串，錯誤訊息與真正的原因毫無關聯。
     G-35 / G-36 / 2026-09-09 又踩一次，共三次。 */
const MEASURE = `(() => {
  const cs = getComputedStyle(document.documentElement);
  const tokens = {};
  for (const name of __TOKENS__) tokens[name] = cs.getPropertyValue(name).trim();

  const classes = {};
  for (const cls of __CLASSES__) {
    const el = document.createElement('div');
    el.className = cls.slice(1);
    el.textContent = 'x';
    document.body.appendChild(el);
    const s = getComputedStyle(el);
    classes[cls] = {
      transition: s.transitionDuration + ' / ' + s.transitionProperty,
      animation: s.animationName + ' ' + s.animationDuration,
      opacity: s.opacity,
      transform: s.transform
    };
    el.remove();
  }
  return JSON.stringify({ tokens, classes });
})()`;

/* ── 主流程 ─────────────────────────────────────────────── */
for (const slug of args) {
  log(`\n${C.b}【${slug}】${C.x}`);
  const dir = path.join(BUNDLES, slug);
  const motionDir = path.join(dir, 'motion');
  if (!existsSync(motionDir)) { warn('沒有 motion/ 目錄，略過'); continue; }

  /* 從 CSS 檔撈出實際存在的 token 與 class —— 不硬編清單，
     否則新增一個 class 卻忘了加進這裡，它就永遠不會被驗到。

     🔴 必須「逐檔」切掉 @media 之後再串接，不可先串接再切。
     2026-09-09 實際踩到：readdir 讓 motion.css 排在 motion.tokens.css
     前面，串接後第一個 @media 出現在 motion.css 中段，
     於是 motion.tokens.css 的整個 :root 被當成「@media 之後」切掉。

     🔴 而且不能用 indexOf 找 @media —— 註解裡提到它一樣會命中。
     motion.tokens.css 的檔頭說明就寫了 @media，位置在 412，
     於是「@media 之前」只剩註解，token 全部被切掉，
     報出「找不到任何動作 token」而它們明明存在。
     修法：先移除註解，再找 @media。與 G-36 同型 ——
     **在原始碼裡找關鍵字，一定要先排除註解與字串。** */
  const files = (await readdir(motionDir)).filter(f => f.endsWith('.css'));
  let baseCss = '';
  for (const f of files) {
    const raw = await readFile(path.join(motionDir, f), 'utf8');
    const one = raw.replace(/\/\*[\s\S]*?\*\//g, '');   /* 先去註解 */
    /* 只取第一個 @media 之前的部分當「正常狀態」的宣告來源，
       否則會撈到 reduced-motion 的覆寫值（G-29 同型：catalog 曾讀到 0.01ms）。 */
    const at = one.indexOf('@media');
    baseCss += (at >= 0 ? one.slice(0, at) : one) + '\n';
  }

  const tokens = [...new Set([...baseCss.matchAll(/(--[\w-]*(?:dur|ease|shift|delay)[\w-]*)\s*:/g)].map(m => m[1]))];
  const classes = [...new Set([...baseCss.matchAll(/^\.([\w-]+)/gm)].map(m => '.' + m[1]))];

  if (!tokens.length) { bad('motion CSS 裡找不到任何動作 token'); continue; }
  log(`  ${C.d}token ${tokens.length} 個、class ${classes.length} 個${C.x}`);

  const page = ['examples/ui-kit.html', 'examples/home.html']
    .map(p => path.join(dir, p)).find(existsSync);
  if (!page) { bad('找不到可用的範例頁'); continue; }

  const target = await send('Target.createTarget', { url: 'file://' + page });
  const sessionId = (await send('Target.attachToTarget',
    { targetId: target.targetId, flatten: true })).sessionId;
  await send('Page.enable', {}, sessionId);
  await send('Runtime.enable', {}, sessionId);
  await sleep(1500);

  const expr = MEASURE
    .replace('__TOKENS__', JSON.stringify(tokens))
    .replace('__CLASSES__', JSON.stringify(classes));

  /* --- 1. 正常狀態 -------------------------------------- */
  const r1 = await send('Runtime.evaluate', { expression: expr, returnByValue: true }, sessionId);
  if (!r1.result || r1.result.subtype === 'error') {
    bad(`量測失敗：${r1.result?.description ?? '未知'}`);
    await send('Target.closeTarget', { targetId: target.targetId });
    continue;
  }
  const normal = JSON.parse(r1.result.value);

  const empty = Object.entries(normal.tokens).filter(([, v]) => !v);
  if (empty.length) {
    bad(`${empty.length} 個 token 解析為空：${empty.map(([k]) => k).join(', ')}`);
    log(`      ${C.d}↳ G-36：檢查註解裡有沒有把 :root 提前關掉的字元${C.x}`);
  } else {
    ok(`${tokens.length} 個 token 都有值（例：${tokens[0]}=${normal.tokens[tokens[0]]}）`);
  }

  const dead = Object.entries(normal.classes).filter(([, v]) =>
    v.transition.startsWith('0s') && v.animation.startsWith('none'));
  if (dead.length === classes.length && classes.length) {
    bad('所有 class 都沒有 transition 也沒有 animation —— motion.css 可能沒被載入');
  } else if (dead.length) {
    /* 有些 class 是純狀態容器（例如 .om-stagger 只設子元素的 delay），
       本身沒有動畫是正常的 —— 所以這裡只提示，不判失敗。 */
    warn(`${dead.length}/${classes.length} 個 class 自身沒有動畫：${dead.map(([k]) => k).join(', ')}`);
    log(`      ${C.d}↳ 若它們是「只設定子元素」的容器，屬正常；否則檢查選擇器${C.x}`);
  } else {
    ok(`${classes.length} 個 class 都產生了 transition 或 animation`);
  }

  /* --- 2. prefers-reduced-motion ------------------------- */
  await send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'reduce' }]
  }, sessionId);
  await sleep(400);
  const r2 = await send('Runtime.evaluate', { expression: expr, returnByValue: true }, sessionId);
  const reduced = JSON.parse(r2.result.value);

  const durTokens = tokens.filter(t => t.includes('dur'));
  const notReduced = durTokens.filter(t => {
    const v = parseFloat(reduced.tokens[t]) || 0;
    const unit = /ms/.test(reduced.tokens[t]) ? 1 : 1000;
    return v * unit > 50;   /* 50ms 以下視為已降級 */
  });
  if (!durTokens.length) {
    warn('沒有 duration token，無法驗證 reduced-motion');
  } else if (notReduced.length) {
    bad(`reduced-motion 下仍有 ${notReduced.length} 個時長未降級：${notReduced.map(t => t + '=' + reduced.tokens[t]).join(', ')}`);
  } else {
    ok(`reduced-motion 下 ${durTokens.length} 個時長全部降到 50ms 以下`);
  }

  /* 循環動畫必須是 animation: none，不能只是把時長改成 0.01ms ——
     後者仍在每幀重繪，對前庭敏感的使用者一樣有影響。 */
  const stillLooping = Object.entries(reduced.classes)
    .filter(([, v]) => !v.animation.startsWith('none') && !/0\.0\d*s|^\S+ 0s/.test(v.animation));
  if (stillLooping.length) {
    warn(`reduced-motion 下仍有 animation 在跑：${stillLooping.map(([k]) => k).join(', ')}`);
    log(`      ${C.d}↳ 循環動畫應設 animation: none，不是把時長改成 0.01ms${C.x}`);
  } else {
    ok('reduced-motion 下沒有循環動畫殘留');
  }
  await send('Emulation.setEmulatedMedia', { features: [] }, sessionId);

  /* --- 3. 「選配」承諾：拿掉 motion CSS 後版面不變 -------- */
  const layoutExpr = `(() => {
    const pick = el => {
      const s = getComputedStyle(el);
      return [s.display, s.position, s.width, s.height, s.margin, s.padding,
              s.flexDirection, s.gridTemplateColumns, s.fontSize].join('|');
    };
    return JSON.stringify([...document.querySelectorAll('body *')]
      .slice(0, 400).map(pick));
  })()`;
  const before = JSON.parse((await send('Runtime.evaluate',
    { expression: layoutExpr, returnByValue: true }, sessionId)).result.value);

  const removed = await send('Runtime.evaluate', {
    expression: `(() => {
      let n = 0;
      for (const s of [...document.styleSheets]) {
        const href = s.href || '';
        if (href.includes('/motion/')) { s.disabled = true; n++; }
      }
      const links = [...document.querySelectorAll('link[rel=stylesheet]')];
      for (const l of links) if ((l.href || '').includes('/motion/')) { l.disabled = true; n++; }
      return n;
    })()`,
    returnByValue: true
  }, sessionId);
  await sleep(300);

  if (!removed.result.value) {
    /* motion 是被 styles.css 用 @import 拉進來的話，停用不了單一張表。
       這種情況要老實說「沒驗到」，不能因為前後相同就宣稱通過。 */
    warn('找不到獨立的 motion stylesheet（可能由 @import 併入）—— 選配性未驗證');
    log(`      ${C.d}↳ motion 應以獨立 <link> 提供，才可能「不載入」${C.x}`);
  } else {
    const after = JSON.parse((await send('Runtime.evaluate',
      { expression: layoutExpr, returnByValue: true }, sessionId)).result.value);
    const diff = before.filter((v, i) => v !== after[i]).length;
    if (diff) {
      bad(`停用 motion 後有 ${diff}/${before.length} 個元素的版面屬性改變 —— 它不是真的選配`);
    } else {
      ok(`停用 motion 後 ${before.length} 個元素的版面完全不變（選配性成立）`);
    }
  }

  await send('Target.closeTarget', { targetId: target.targetId });
}

chrome.kill('SIGKILL');
log('');
if (pass) log(`${C.g}${C.b}✓ 動作層驗證通過${C.x}`);
else log(`${C.r}${C.b}✗ 動作層有問題，見上方 ✗ 項${C.x}`);
process.exit(pass ? 0 : 1);
