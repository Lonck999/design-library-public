#!/usr/bin/env node
/**
 * _lc-render-check.mjs — 在真實瀏覽器裡驗證 layer-cascade 的核心主張
 *
 * 🔴 為什麼不能只看 CSS 檔案就宣告完成（AGENTS.md「驗到能用」）：
 *   這個 bundle 的賣點是「層序決定覆蓋權」。
 *   那是一個**行為**，不是一個值 —— 檔案裡寫了 @layer 不代表它真的生效。
 *   必須實際渲染，量 computed style，才知道對不對。
 *
 * 驗六件事（每件都有明確的預期值，不是「看起來正常」）：
 *   1. @layer 真的被瀏覽器解析（CSSLayerStatementRule 存在）
 *   2. 工具類（0-1-0）真的蓋掉元件層的巢狀選擇器（0-2-0）
 *   3. 狀態層真的贏過變體層
 *   4. --depth 旋鈕真的讓陰影歸零
 *   5. 雙主題切換真的改變 token 值
 *   6. Outfit 字型真的從本地載入（不是無聲 fallback）
 *   7. 對比：每個語意按鈕都達 WCAG AA 4.5:1
 */

import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9700 + Math.floor(Math.random() * 200);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const C = { g: '\x1b[32m', r: '\x1b[31m', y: '\x1b[33m', d: '\x1b[2m', x: '\x1b[0m' };

let pass = 0, fail = 0;
function check(name, got, want, note = '') {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  ok ? pass++ : fail++;
  console.log(`  ${ok ? C.g + '✓' : C.r + '✗'}${C.x} ${name}`);
  if (!ok) console.log(`      預期 ${JSON.stringify(want)}，實得 ${JSON.stringify(got)}`);
  else if (note) console.log(`      ${C.d}${note}${C.x}`);
}
function checkTrue(name, cond, note = '') {
  cond ? pass++ : fail++;
  console.log(`  ${cond ? C.g + '✓' : C.r + '✗'}${C.x} ${name}`);
  if (cond && note) console.log(`      ${C.d}${note}${C.x}`);
}

/* 🔴 要連「頁面 target」的 ws，不是 /json/version 的瀏覽器端點 ——
   瀏覽器端點沒有 Page / Runtime domain，症狀是
   `'Page.enable' wasn't found`（2026-09-18 實際踩到）。 */
async function cdp() {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      if (r.ok) {
        const targets = await r.json();
        const page = targets.find(t => t.type === 'page' && t.webSocketDebuggerUrl);
        if (page) return page.webSocketDebuggerUrl;
      }
    } catch {}
    await sleep(200);
  }
  throw new Error('Chrome CDP 未開啟（找不到 page target）');
}

const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`,
  '--headless=new', '--disable-gpu', '--no-first-run',
  '--user-data-dir=/tmp/lc-render-check-profile',
  '--window-size=1440,900',
  '--allow-file-access-from-files',
  'about:blank',
], { stdio: 'ignore' });

let wsUrl;
try {
  wsUrl = await cdp();
} catch (e) {
  chrome.kill('SIGKILL');
  console.error('無法啟動 Chrome:', e.message);
  process.exit(1);
}

const ws = new WebSocket(wsUrl);
await new Promise(r => ws.addEventListener('open', r, { once: true }));
let id = 0;
const pending = new Map();
ws.addEventListener('message', ev => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) {
    const { res, rej } = pending.get(m.id);
    pending.delete(m.id);
    m.error ? rej(new Error(m.error.message)) : res(m.result);
  }
});
const send = (method, params = {}) => new Promise((res, rej) => {
  const mid = ++id;
  pending.set(mid, { res, rej });
  ws.send(JSON.stringify({ id: mid, method, params }));
  setTimeout(() => { if (pending.has(mid)) { pending.delete(mid); rej(new Error(method + ' 逾時')); } }, 30000);
});
const evaluate = async expr => {
  const r = await send('Runtime.evaluate', {
    expression: expr, returnByValue: true, awaitPromise: true,
  });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.text + ' :: ' + (r.exceptionDetails.exception?.description || ''));
  return r.result.value;
};

try {
  await send('Page.enable');
  await send('Runtime.enable');

  const url = 'file://' + path.join(ROOT, 'bundles/layer-cascade/examples/ui-kit.html');
  await send('Page.navigate', { url });
  await sleep(2500);
  await evaluate('document.fonts.ready.then(()=>1)');

  console.log(`\n${C.d}頁面：${url}${C.x}\n`);

  /* ---- 1. @layer 真的被解析 ---- */
  const layerInfo = await evaluate(`(() => {
    let stmt = null, blocks = 0;
    for (const sheet of document.styleSheets) {
      let rules; try { rules = sheet.cssRules } catch { continue }
      for (const r of rules) {
        if (r.constructor.name === 'CSSLayerStatementRule') stmt = [...r.nameList];
        if (r.constructor.name === 'CSSLayerBlockRule') blocks++;
        if (r.constructor.name === 'CSSImportRule' && r.styleSheet) {
          for (const r2 of r.styleSheet.cssRules) {
            if (r2.constructor.name === 'CSSLayerStatementRule') stmt = [...r2.nameList];
            if (r2.constructor.name === 'CSSLayerBlockRule') blocks++;
          }
        }
      }
    }
    return { stmt, blocks };
  })()`);
  console.log('【1】@layer 是否真的生效');
  check('層序宣告被解析成 CSSLayerStatementRule', layerInfo.stmt, [
    'lc.reset', 'lc.tokens', 'lc.base', 'lc.layout',
    'lc.components', 'lc.variants', 'lc.states', 'lc.utilities',
  ]);
  checkTrue('CSSLayerBlockRule 數量 > 0', layerInfo.blocks > 0, `${layerInfo.blocks} 個層區塊`);

  /* ---- 2. 工具類（0-1-0）蓋掉元件層 ---- */
  console.log('\n【2】工具類特異性較低，但因在最後一層而贏');
  const util = await evaluate(`(() => {
    const el = document.querySelector('.lc-card-title.lc-u-mono');
    const mono = getComputedStyle(document.documentElement).getPropertyValue('--lc-font-mono').trim();
    const got = getComputedStyle(el).fontFamily;
    // 比較第一個字族即可
    const first = s => s.split(',')[0].replace(/["']/g,'').trim();
    return { same: first(got) === first(mono), got: first(got), want: first(mono) };
  })()`);
  check('.lc-u-mono 蓋掉 .lc-card-title 的 display 字體', util.same, true,
    `實得 ${util.got}（等於 --lc-font-mono 的首選 ${util.want}）`);

  /* ---- 3. 狀態層贏過變體層 ---- */
  console.log('\n【3】狀態層在變體層之後 → hover 永遠贏');
  const stateWins = await evaluate(`(() => {
    // 直接比對兩條規則各自所屬的層順序：找出 .lc-btn:hover 與 .lc-btn-primary 的層
    const order = ['lc.reset','lc.tokens','lc.base','lc.layout','lc.components','lc.variants','lc.states','lc.utilities'];
    const found = {};
    const walk = (rules, layerName) => {
      for (const r of rules) {
        const n = r.constructor.name;
        if (n === 'CSSLayerBlockRule') walk(r.cssRules, r.name || layerName);
        else if (n === 'CSSImportRule' && r.styleSheet) walk(r.styleSheet.cssRules, layerName);
        else if (n === 'CSSMediaRule' || n === 'CSSSupportsRule') walk(r.cssRules, layerName);
        else if (r.selectorText) {
          if (r.selectorText.includes('.lc-btn-primary') && !found.variant) found.variant = layerName;
          if (r.selectorText.includes('.lc-btn:hover') && !found.state) found.state = layerName;
        }
      }
    };
    for (const sheet of document.styleSheets) {
      let rules; try { rules = sheet.cssRules } catch { continue }
      walk(rules, null);
    }
    return { ...found, stateAfterVariant: order.indexOf(found.state) > order.indexOf(found.variant) };
  })()`);
  check('.lc-btn-primary 在 lc.variants', stateWins.variant, 'lc.variants');
  check('.lc-btn:hover 在 lc.states', stateWins.state, 'lc.states');
  checkTrue('states 層序在 variants 之後', stateWins.stateAfterVariant);

  /* ---- 4. --depth 旋鈕 ---- */
  console.log('\n【4】--depth 是數字旋鈕，改它就讓陰影歸零');
  const depth = await evaluate(`(() => {
    const raised = document.querySelector('[data-depth="raised"] .lc-btn-primary');
    const flat = document.querySelector('[data-depth="flat"] .lc-btn-primary');
    const gs = e => getComputedStyle(e);
    const isTransparent = s => /rgba\\(0, 0, 0, 0\\)|oklab\\(0 0 0 \\/ 0\\)|oklch\\([^)]*\\/ 0\\)/.test(s);
    return {
      raisedDepth: gs(raised.closest('[data-depth]')).getPropertyValue('--lc-depth').trim(),
      flatDepth: gs(flat.closest('[data-depth]')).getPropertyValue('--lc-depth').trim(),
      raisedShadow: gs(raised).boxShadow.slice(0, 60),
      flatShadow: gs(flat).boxShadow.slice(0, 60),
      flatAllTransparent: gs(flat).boxShadow.split('), ').every(p => isTransparent(p + ')')),
    };
  })()`);
  check('raised 區塊 --lc-depth = 1', depth.raisedDepth, '1');
  check('flat 區塊 --lc-depth = 0', depth.flatDepth, '0');
  checkTrue('depth:0 時陰影色全透明（等於視覺上消失）', depth.flatAllTransparent,
    `flat: ${depth.flatShadow}…`);
  checkTrue('depth:1 與 depth:0 的陰影字串不同', depth.raisedShadow !== depth.flatShadow);

  /* ---- 5. 雙主題 ---- */
  console.log('\n【5】主題切換（JS-free，靠 :has() + radio）');
  /* 🔴 用 data-theme 屬性測，不靠「預設狀態」——
     headless Chrome 的 prefers-color-scheme 預設是 dark，
     所以「不指定就是淺色」的假設在這裡不成立（2026-09-18 實測）。
     兩個方向都明確指定才測得準。 */
  const theme = await evaluate(`(() => {
    const root = document.documentElement;
    const read = () => {
      const cs = getComputedStyle(root);
      return {
        base100: cs.getPropertyValue('--lc-base-100').trim(),
        scheme: cs.colorScheme,
      };
    };
    const prev = root.getAttribute('data-theme');
    root.setAttribute('data-theme', 'light');
    const light = read();
    root.setAttribute('data-theme', 'dark');
    const dark = read();
    // 再測 JS-free 的 radio 路徑
    root.removeAttribute('data-theme');
    const cb = document.querySelector('.lc-theme-controller');
    cb.value = 'light'; cb.checked = true;
    const radioLight = read();
    cb.value = 'dark';
    const radioDark = read();
    cb.checked = false; cb.value = 'dark';
    if (prev !== null) root.setAttribute('data-theme', prev);
    return { light, dark, radioLight, radioDark };
  })()`);
  checkTrue('[data-theme=light] 與 [data-theme=dark] 的 --lc-base-100 不同',
    theme.light.base100 !== theme.dark.base100,
    `${theme.light.base100} vs ${theme.dark.base100}`);
  check('[data-theme=light] → color-scheme: light', theme.light.scheme, 'light');
  check('[data-theme=dark] → color-scheme: dark', theme.dark.scheme, 'dark');
  checkTrue('JS-free radio 路徑（value=light）也生效',
    theme.radioLight.scheme === 'light',
    `radio light → ${theme.radioLight.base100}`);
  checkTrue('JS-free radio 路徑（value=dark）也生效',
    theme.radioDark.scheme === 'dark',
    `radio dark → ${theme.radioDark.base100}`);

  /* ---- 6. 字型真的從本地載入 ---- */
  console.log('\n【6】Outfit 從本地載入（不是無聲 fallback）');
  const fonts = await evaluate(`(() => {
    const loaded = [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family);
    const h1 = document.querySelector('h1');
    return {
      outfitLoaded: loaded.includes('Outfit'),
      loaded: [...new Set(loaded)],
      h1First: getComputedStyle(h1).fontFamily.split(',')[0].replace(/["']/g,'').trim(),
    };
  })()`);
  checkTrue('document.fonts 有 Outfit 且狀態為 loaded', fonts.outfitLoaded,
    `已載入：${fonts.loaded.join(', ') || '(無)'}`);
  check('h1 首選字族是 Outfit', fonts.h1First, 'Outfit');

  /* ---- 7. 對比 ---- */
  console.log('\n【7】語意按鈕對比達 WCAG AA 4.5:1（兩個主題都測）');
  /* 🔴 三個量測陷阱，全部實際踩過（2026-09-18）：
     ① **不要自己解析 computed style 字串**：顏色是 oklch()，
        getComputedStyle 回傳 `oklch(0.45 0.24 277)`。用 match 抓數字
        會把 L/C/H 當成 R/G/B，每顆算出 1.0x ——
        失敗訊息長得像「bundle 對比全不合格」。
     ② **不要在同一個頁面實例上切主題後立刻量**：
        頁面是在 OS 偏好深色下載入的（headless Chrome 預設），
        `:root` 已套用 prefers-color-scheme 那組值。
        事後 setAttribute 之後讀到的仍是深色的 primary（#605DFF），
        於是 light 那輪被誤判成不合格。
     ③ 🔴 **最終真相是「渲染出來的畫素」，不是 computed style。**
        實測渲染畫素 #422AD5（對比 6.75 通過），而同一時刻
        computed 讀回深色值 —— 兩者不一致時以畫素為準。

     正解：**每個主題各自重新載入頁面**（用 data-theme 寫進 URL 的
     hash 由頁面自己套用不可靠，所以改成導覽後立刻注入屬性再等兩拍），
     並且**從截圖取樣真實畫素**來算對比。 */
  const contrast = {};
  for (const mode of ['light', 'dark']) {
    /* 重新載入，確保沒有前一輪的殘留狀態 */
    await send('Page.navigate', { url });
    await sleep(1800);
    await evaluate(`document.documentElement.setAttribute('data-theme','${mode}')`);
    await evaluate('document.fonts.ready.then(()=>1)');
    /* 等兩個 frame 讓屬性生效 */
    await evaluate(`new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))`);

    /* 🔴 不要在迴圈裡 scrollIntoView 再統一截圖 ——
       每次捲動都會讓**先前量到的座標全部失效**，
       於是取樣點落在別的按鈕上（primary 取到 #08D493，那是 success 的綠）。
       ⚠ 這個錯誤會產出「看起來像真的對比值」的數字，最難察覺。
       正解：捲到頂、用 captureBeyondViewport 拍整頁，
       座標一律用「文件座標」（getBoundingClientRect + scrollY）。 */
    const boxes = await evaluate(`(async () => {
      window.scrollTo(0, 0);
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const roles = ['primary','secondary','accent','neutral','info','success','warning','error'];
      const out = [];
      for (const role of roles) {
        const el = document.querySelector('.lc-btn-' + role);
        if (!el) continue;
        const b = el.getBoundingClientRect();
        out.push({ role,
                   x: Math.round(b.x + window.scrollX),
                   y: Math.round(b.y + window.scrollY),
                   w: Math.round(b.width), h: Math.round(b.height),
                   fg: getComputedStyle(el).color });
      }
      return out;
    })()`);

    /* 🔴 整頁截圖，座標才對得上文件座標 */
    const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
    const sampled = await evaluate(`(async () => {
      const res = await fetch('data:image/png;base64,${shot.data}');
      const bmp = await createImageBitmap(await res.blob());
      const cv = document.createElement('canvas');
      cv.width = bmp.width; cv.height = bmp.height;
      const ctx = cv.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(bmp, 0, 0);
      const boxes = ${JSON.stringify(boxes)};
      const hex = d => '#' + [d[0],d[1],d[2]].map(v=>v.toString(16).padStart(2,'0')).join('').toUpperCase();
      const toRgb = css => {
        const c2 = document.createElement('canvas'); c2.width = c2.height = 1;
        const cx = c2.getContext('2d', { willReadFrequently: true });
        cx.fillStyle = '#000'; cx.fillStyle = css; cx.fillRect(0,0,1,1);
        const d = cx.getImageData(0,0,1,1).data; return [d[0],d[1],d[2]];
      };
      const srgb = c => { c/=255; return c <= 0.03928 ? c/12.92 : Math.pow((c+0.055)/1.055, 2.4); };
      const lum = ([r,g,b]) => 0.2126*srgb(r)+0.7152*srgb(g)+0.0722*srgb(b);
      const ratio = (a,b) => { const l1=lum(a), l2=lum(b); return (Math.max(l1,l2)+0.05)/(Math.min(l1,l2)+0.05); };
      const out = [];
      for (const b of boxes) {
        if (b.y < 0 || b.y >= bmp.height || b.x < 0) { out.push({ role: b.role, skipped: true }); continue; }
        // 取按鈕左緣內側 6px、垂直中央（避開文字）
        const sx = Math.min(bmp.width - 1, b.x + 6);
        const sy = Math.min(bmp.height - 1, Math.round(b.y + b.h / 2));
        const d = ctx.getImageData(sx, sy, 1, 1).data;
        const bgPx = [d[0], d[1], d[2]];
        const fgPx = toRgb(b.fg);
        /* 🔴 取樣自檢：畫素必須等於該元素 computed 的 background-color。
           不等於就代表座標對錯了元素（我實際踩過：primary 取到 success 的綠）。
           ⚠ 沒有這個斷言，錯誤的取樣會產出「看起來合理的對比值」。 */
        const el = document.querySelector('.lc-btn-' + b.role);
        const want = toRgb(getComputedStyle(el).backgroundColor);
        const drift = Math.max(...[0,1,2].map(i => Math.abs(want[i] - bgPx[i])));
        out.push({
          role: b.role,
          ratio: +ratio(fgPx, bgPx).toFixed(2),
          bg: hex(d), fg: hex(fgPx),
          sampleOk: drift <= 2,
          wantBg: hex(want), drift,
        });
      }
      return out;
    })()`);
    contrast[mode] = sampled;
  }
  for (const mode of ['light', 'dark']) {
    console.log(`  ${C.d}[${mode}] （底色取自真實渲染畫素）${C.x}`);
    for (const r of contrast[mode]) {
      if (r.skipped) { console.log(`  ${C.y}—${C.x}   ${r.role} 不在視窗內，跳過`); continue; }
      /* 🔴 先驗「取樣對不對」再驗「對比夠不夠」——
         取樣錯的話對比值毫無意義，不可拿來判定通過或失敗。 */
      checkTrue(`  ${r.role.padEnd(10)} 取樣命中（畫素 ${r.bg} = computed ${r.wantBg}）`,
        r.sampleOk, r.sampleOk ? '' : `偏差 ${r.drift}`);
      if (!r.sampleOk) continue;
      checkTrue(`  ${r.role.padEnd(10)} 對比 ${String(r.ratio).padEnd(6)} ${r.fg} on ${r.bg}`,
        r.ratio >= 4.5);
    }
  }

  /* ---- 截圖 ---- */
  console.log('\n【截圖】');
  /* 🔴 明確指定 data-theme="light" 再拍 ——
     headless Chrome 的 prefers-color-scheme 預設是 dark，
     不指定的話預覽圖會是深色，而這個系統的預設主題是淺色。 */
  for (const [page, file, mode] of [
    ['ui-kit', 'preview-ui-kit.png', 'light'],
    ['home', 'preview-home.png', 'light'],
  ]) {
    await send('Page.navigate', { url: 'file://' + path.join(ROOT, `bundles/layer-cascade/examples/${page}.html`) });
    await sleep(2200);
    await evaluate(`document.documentElement.setAttribute('data-theme','${mode}')`);
    await evaluate('document.fonts.ready.then(()=>1)');
    await sleep(400);
    const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
    const fs = await import('node:fs/promises');
    const out = path.join(ROOT, 'bundles/layer-cascade/assets', file);
    await fs.writeFile(out, Buffer.from(shot.data, 'base64'));
    const st = await fs.stat(out);
    console.log(`  ${C.g}✓${C.x} ${file} (${(st.size / 1024).toFixed(0)} KB, ${mode})`);
  }

} catch (e) {
  console.error(`\n${C.r}執行失敗：${e.message}${C.x}`);
  fail++;
} finally {
  try { ws.close() } catch {}
  chrome.kill('SIGKILL');
}

console.log(`\n${'='.repeat(50)}`);
console.log(`${pass} 通過 / ${fail} 失敗`);
process.exit(fail ? 1 : 0);
