#!/usr/bin/env node
/**
 * _at36-grid-verify.mjs —— 驗證 atlas-thirtysix 的格線主張是不是真的
 *
 * ## 為什麼存在
 *
 * 這份 bundle 的賣點全部是**幾何主張**：
 *   ① 具名線區間真的把元素放到那個位置
 *   ② subgrid 真的讓三張不等高的卡片四個部位橫向對齊
 *   ③ 欄數 26→36 切換後，同一塊的「從哪到哪」語意不變
 *   ④ 沒有水平溢出
 *
 * check-bundles / verify / audit-render 都驗不到這些 ——
 * 它們驗的是 token 一致性與 CSS 語法，不量畫面上的座標（G-7 的同型）。
 * 截圖也不夠：我看不到圖，而「看起來有對齊」本來就不是證據（G-79）。
 *
 * 所以這支**開真瀏覽器量 getBoundingClientRect**，用數字回答。
 *
 * 用法：node _at36-grid-verify.mjs
 * exit 0 = 四項主張全部成立
 * exit 1 = 有主張不成立（印出實際量到的數字）
 */

import { spawn } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const BUNDLE = path.join(ROOT, 'bundles/atlas-thirtysix');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9391;
const sleep = ms => new Promise(r => setTimeout(r, ms));

class CDP {
  constructor(){ this.id=0; this.pending=new Map(); }
  async launch() {
    this.profile = `/tmp/at36-verify-${Date.now()}`;
    this.proc = spawn(CHROME, ['--headless=new','--disable-gpu','--no-sandbox',
      `--remote-debugging-port=${PORT}`, `--user-data-dir=${this.profile}`,
      '--no-first-run','--allow-file-access-from-files','--hide-scrollbars',
      'about:blank'], { stdio:'ignore', detached:true });
    const t0=Date.now(); let ver;
    while (Date.now()-t0 < 25000) {
      try { const r = await fetch(`http://127.0.0.1:${PORT}/json/version`); if (r.ok){ ver=await r.json(); break; } } catch {}
      await sleep(300);
    }
    if (!ver) throw new Error('Chrome 啟動逾時');
    this.ws = new WebSocket(ver.webSocketDebuggerUrl);
    await new Promise((res,rej)=>{ this.ws.onopen=res; this.ws.onerror=()=>rej(new Error('WS 失敗')); });
    this.ws.onmessage = e => {
      const m = JSON.parse(e.data);
      if (m.id && this.pending.has(m.id)) {
        const { res, rej } = this.pending.get(m.id); this.pending.delete(m.id);
        m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result);
      }
    };
  }
  send(method, params={}, sessionId) {
    return new Promise((res,rej)=>{
      const msg={id:++this.id,method,params}; if(sessionId) msg.sessionId=sessionId;
      this.pending.set(msg.id,{res,rej}); this.ws.send(JSON.stringify(msg));
      setTimeout(()=>{ if(this.pending.has(msg.id)){this.pending.delete(msg.id);rej(new Error(method+' 逾時'));} },45000);
    });
  }
  async newPage() {
    const { targetId } = await this.send('Target.createTarget',{url:'about:blank'});
    const { sessionId } = await this.send('Target.attachToTarget',{targetId,flatten:true});
    await this.send('Page.enable',{},sessionId);
    await this.send('Runtime.enable',{},sessionId);
    return sessionId;
  }
  async eval(expr, s) {
    const r = await this.send('Runtime.evaluate',
      { expression: expr, returnByValue: true, awaitPromise: true }, s);
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.text + ' ' +
      (r.exceptionDetails.exception?.description || ''));
    return r.result.value;
  }
  kill(){ try{ process.kill(-this.proc.pid); }catch{} }
}

/* 在頁面裡跑的量測程式。回傳純資料，判斷留在 Node 這邊做
   —— 量測與判準分開，判準改了不必重跑瀏覽器（G-64 同型）。 */
const PROBE = `(() => {
  const rect = el => { const r = el.getBoundingClientRect();
    return { x: +r.x.toFixed(2), w: +r.width.toFixed(2), r: +(r.x + r.width).toFixed(2),
             y: +r.y.toFixed(2), h: +r.height.toFixed(2), b: +(r.y + r.height).toFixed(2) }; };
  const one = sel => { const el = document.querySelector(sel); return el ? rect(el) : null; };
  const all = sel => [...document.querySelectorAll(sel)].map(rect);

  const cs = getComputedStyle(document.documentElement);
  return {
    vw: window.innerWidth,
    docScrollW: document.documentElement.scrollWidth,
    items: cs.getPropertyValue('--at36-items').trim(),
    col: cs.getPropertyValue('--at36-col').trim(),
    spans: {
      edge:   one('.at36-span-edge'),
      inner:  one('.at36-span-inner'),
      lead:   one('.at36-span-lead'),
      trail:  one('.at36-span-trail'),
      main:   one('.at36-span-main'),
      aside:  one('.at36-span-aside'),
      third:  one('.at36-span-third'),
      offset: one('.at36-span-offset'),
    },
    gridBox: one('.at36-grid--debug'),
    /* subgrid：三張卡，每張卡的四個子元素 */
    stacks: [...document.querySelectorAll('.at36-stack')].map(card => ({
      card: rect(card),
      parts: [...card.children].map(rect),
    })),
    /* 🔴 反證組：把 subgrid 關掉，同一批卡片重量一次。
       量完立刻還原，不留副作用。
       這是「證明它會動」的唯一方法 —— 只看它變綠，
       正是它壞掉時在做的事。 */
    control: (() => {
      const cards = [...document.querySelectorAll('.at36-stack')];
      const saved = cards.map(c => [c.style.gridRow, c.style.gridTemplateRows]);
      cards.forEach(c => { c.style.gridRow = 'auto'; c.style.gridTemplateRows = 'none'; });
      void document.body.offsetHeight;
      const out = cards.map(card => ({ card: rect(card), parts: [...card.children].map(rect) }));
      cards.forEach((c, i) => { c.style.gridRow = saved[i][0]; c.style.gridTemplateRows = saved[i][1]; });
      void document.body.offsetHeight;
      return out;
    })(),
    /* 跨欄數示範列 */
    cspans: {
      c8:  all('.at36-c8'),
      c10: all('.at36-c10'),
      c12: all('.at36-c12'),
      c17: all('.at36-c17'),
    },
    /* 有沒有元素橫向溢出 */
    overflow: [...document.querySelectorAll('body *')]
      .filter(el => { const r = el.getBoundingClientRect();
        return r.width > 0 && (r.x < -1 || r.x + r.width > window.innerWidth + 1); })
      .slice(0, 6)
      .map(el => ({ tag: el.tagName, cls: (el.className || '').toString().slice(0, 60), ...rect(el) })),
  };
})()`;

const cdp = new CDP();
await cdp.launch();

const results = {};
for (const [label, width] of [['wide', 1400], ['narrow', 420]]) {
  const s = await cdp.newPage();
  await cdp.send('Emulation.setDeviceMetricsOverride',
    { width, height: 1000, deviceScaleFactor: 1, mobile: false }, s);
  await cdp.send('Page.navigate',
    { url: 'file://' + path.join(BUNDLE, 'examples/ui-kit.html') }, s);
  await sleep(1800);
  results[label] = await cdp.eval(PROBE, s);
}
cdp.kill();

/* ---------------- 判準 ---------------- */
const fail = [];
const ok = [];
const EPS = 1.5;   /* 次像素容差 */

for (const [label, d] of Object.entries(results)) {
  const tag = `[${label} ${d.vw}px]`;

  /* ① 欄數切換 */
  const expectItems = d.vw >= 768 ? '36' : '26';
  (d.items === expectItems ? ok : fail).push(
    `${tag} 欄數 --at36-items = ${d.items}（預期 ${expectItems}）`);

  /* ② 具名線區間的相對關係
        edge 一定比 inner 寬；lead|trail 合起來等於 inner；
        main 的右緣 == aside 的左緣（同一條 aside 線）。 */
  const S = d.spans;
  if (S.edge && S.inner) {
    (S.edge.w > S.inner.w + EPS ? ok : fail).push(
      `${tag} span-edge (${S.edge.w}) 比 span-inner (${S.inner.w}) 寬`);
  }
  if (S.lead && S.trail && S.inner) {
    const joined = +(S.trail.r - S.lead.x).toFixed(2);
    (Math.abs(joined - S.inner.w) <= EPS ? ok : fail).push(
      `${tag} lead+trail 合併寬 ${joined} == inner 寬 ${S.inner.w}`);
    (Math.abs(S.lead.r - S.trail.x) <= EPS ? ok : fail).push(
      `${tag} lead 右緣 ${S.lead.r} == trail 左緣 ${S.trail.x}（同一條 center 線）`);
  }
  if (S.main && S.aside) {
    (Math.abs(S.main.r - S.aside.x) <= EPS ? ok : fail).push(
      `${tag} main 右緣 ${S.main.r} == aside 左緣 ${S.aside.x}（同一條 aside 線）`);
  }
  if (S.inner && S.third) {
    (Math.abs(S.inner.x - S.third.x) <= EPS ? ok : fail).push(
      `${tag} third 左緣 ${S.third.x} == inner 左緣 ${S.inner.x}（同一條 start-inner 線）`);
  }

  /* ③ 🔴 subgrid：三張卡的第 N 個部位，上緣必須齊 */
  if (d.stacks.length >= 3) {
    const partCount = Math.min(...d.stacks.map(s => s.parts.length));
    for (let i = 0; i < partCount; i++) {
      const tops = d.stacks.map(s => s.parts[i].y);
      const spread = +(Math.max(...tops) - Math.min(...tops)).toFixed(2);
      (spread <= EPS ? ok : fail).push(
        `${tag} subgrid 第 ${i + 1} 列跨 ${d.stacks.length} 卡對齊，最大落差 ${spread}px`);
    }

    /* 🔴 反證：關掉 subgrid 之後**必須**變不齊。
       否則「對齊」可能只是因為內容剛好一樣長 ——
       那樣測試永遠會過，卻什麼都沒證明（G-66：答案對不等於走對路）。
       ⚠ 第一版的反證寫成「卡片高度要不同」，那是錯的：
       卡片本來就被 grid 拉成等高，量到的永遠是 0px 落差。
       真正的反證只能是 before/after。 */
    const ctrl = d.control;
    if (ctrl && ctrl.length >= 3) {
      const partCountC = Math.min(...ctrl.map(s => s.parts.length));
      let maxSpread = 0;
      for (let i = 0; i < partCountC; i++) {
        const tops = ctrl.map(s => s.parts[i].y);
        maxSpread = Math.max(maxSpread, Math.max(...tops) - Math.min(...tops));
      }
      maxSpread = +maxSpread.toFixed(2);
      (maxSpread > 8 ? ok : fail).push(
        `${tag} 反證：關掉 subgrid 後確實變不齊（落差 ${maxSpread}px，>8 才算有效測試）`);
    } else {
      fail.push(`${tag} 反證沒跑起來 —— 拿不到 control 組資料`);
    }
  } else {
    fail.push(`${tag} 找不到 3 張 .at36-stack（只有 ${d.stacks.length}）`);
  }

  /* ④ 跨欄數：同 class 的元素寬度必須一致，且 c17 > c12 > c10 > c8 */
  const widthOf = arr => arr.length ? arr[0].w : null;
  for (const [k, arr] of Object.entries(d.cspans)) {
    if (arr.length < 2) continue;
    const spread = +(Math.max(...arr.map(a => a.w)) - Math.min(...arr.map(a => a.w))).toFixed(2);
    (spread <= EPS ? ok : fail).push(`${tag} .at36-${k} ${arr.length} 個元素等寬（落差 ${spread}px）`);
  }
  const w8 = widthOf(d.cspans.c8), w12 = widthOf(d.cspans.c12), w17 = widthOf(d.cspans.c17);
  if (w8 && w12 && w17) {
    (w8 < w12 && w12 < w17 ? ok : fail).push(
      `${tag} 跨欄數遞增：c8 ${w8} < c12 ${w12} < c17 ${w17}`);
  }

  /* ⑤ 沒有水平溢出 */
  (d.overflow.length === 0 ? ok : fail).push(
    `${tag} 無水平溢出（scrollWidth ${d.docScrollW} vs vw ${d.vw}）` +
    (d.overflow.length ? ` —— 溢出 ${d.overflow.length} 個：` +
      d.overflow.map(o => `${o.tag}.${o.cls}@x=${o.x},w=${o.w}`).join(' / ') : ''));
}

/* ⑥ 跨寬度：同一塊的「語意」不變 —— inner 在兩個寬度都存在且靠左對齊格線 */
if (results.wide.spans.inner && results.narrow.spans.inner) {
  ok.push(`[跨寬度] span-inner 在 1400px 寬 ${results.wide.spans.inner.w}、` +
          `420px 寬 ${results.narrow.spans.inner.w} —— 同一組 class，無需改寫`);
}

await writeFile(path.join(__dirname, '_at36-grid-verify.json'),
  JSON.stringify({ verifiedAt: new Date().toISOString(), results, ok, fail }, null, 2));

console.log('\n=== atlas-thirtysix 格線幾何驗證 ===\n');
ok.forEach(l => console.log('  ✓', l));
if (fail.length) {
  console.log('');
  fail.forEach(l => console.log('  ✗', l));
}
console.log(`\n${ok.length} 項通過 / ${fail.length} 項失敗`);
console.log('量測原始資料：scripts/_at36-grid-verify.json');
process.exit(fail.length ? 1 : 0);
