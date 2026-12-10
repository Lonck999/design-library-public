#!/usr/bin/env node
/**
 * audit-render.mjs — 把範例頁真的用瀏覽器開起來，量渲染後的結果
 *
 * 為什麼需要這支（跟 check-bundles 的分工）：
 *
 *   check-bundles  在 Node 沙箱裡呼叫元件函式，檢查「輸出的字串」
 *                  → 抓得到 NaN / undefined / 缺檔案
 *                  → **抓不到任何跟 CSS 有關的東西**，因為它根本沒有 CSSOM
 *
 *   audit-render   用 CDP 開真的瀏覽器，量 computed style
 *                  → 抓得到特異性打架、對比不足、版面貼邊、圓角跑掉
 *
 * 2026-08-27 首次使用就抓到 3 個 check-bundles 全綠但實際壞掉的 bug：
 *   1. 深色模式 primary 按鈕白字對比 3.35（accent 調亮後當底色）
 *   2. .ce-skip 被容器級 a:not() 蓋掉 → 藍底藍字，對比 1
 *   3. 表單錯誤訊息在深色底上對比 3.62
 *
 * ⚠ 第 2 個特別值得記：.ce-skip 平常在畫面外，只有按 Tab 才看得到，
 *   目視截圖永遠發現不了。這類「安靜的失敗」只有逐一量測才抓得到。
 *
 * 檢查五件事（深淺兩套主題各跑一次）：
 *   1. DOM 文字裡有沒有 undefined / NaN / [object Object]
 *   2. 每個可見文字節點的對比（依字級套 AA 門檻 4.5 / 3.0）
 *   3. 容器左右內距是否被歸零（KNOWN-ISSUES #17 的 padding 簡寫）
 *   4. 圓角分布（風格特徵，應該符合該系統的主張）
 *   5. 關鍵樣本值（h1 字重、按鈕 padding / 對齊 / 字距、body 字體）
 *
 * ⚠ 已知的合理例外：disabled 元件的對比。
 *   WCAG 明文豁免停用控制項，Carbon 也是這樣定義的。
 *
 * 用法：node audit-render.mjs <bundle> [--port N]
 *       node audit-render.mjs --all [--port N]
 *
 * ⚠ 目前選擇器寫死 .ce-container / .ce-display / .ce-btn--primary，
 *   換 bundle 要改 SELECTORS。這是刻意的取捨：通用化會讓它抓不準。
 */
import { spawn } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

// KNOWN-ISSUES #1 根因②：原本用 path.resolve('..', ...)，靠 cwd 推算路徑，
// 只有從 scripts/ 底下執行才對。從專案根目錄跑會少一層 → 檔案不存在 →
// Chrome 錯誤頁 → 四項檢查全 none → 看起來像「完美的 bundle」。
// 改成從本檔位置推 ROOT，與 probe-all.mjs / check-bundles.mjs 一致。
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const BUNDLES = path.join(ROOT, 'bundles');

const argv = process.argv.slice(2);
const portArg = argv.indexOf('--port');
// KNOWN-ISSUES #1 附帶問題：port 寫死 9411，前一次沒收乾淨的 Chrome 會被
// 接上，量到上一份的畫面。預設改成隨機高位 port，必要時可用 --port 指定。
const port = portArg >= 0 ? Number(argv[portArg + 1]) : 9400 + Math.floor(Math.random() * 500);
// ⚠ portArg 為 -1（沒給 --port）時，portArg+1 會是 0，若直接拿它排除索引會
// 把「第一個 bundle 名稱」誤刪。只有真的有 --port 時才排除它的值。
const names = argv.filter((a, i) => !a.startsWith('--') && !(portArg >= 0 && i === portArg + 1));

function listBundles() {
  return fs.readdirSync(BUNDLES).filter(d => fs.statSync(path.join(BUNDLES, d)).isDirectory());
}

let targets;
if (argv.includes('--all')) {
  targets = listBundles();
} else if (names.length) {
  targets = names;
} else {
  console.error('用法：node audit-render.mjs <bundle> [--port N] | --all');
  console.error('可用 bundle：' + listBundles().join(', '));
  process.exit(1);
}

// KNOWN-ISSUES #1 根因①：原本只檢查「有沒有給參數」，沒檢查 bundle 是否
// 存在。`--all` 會被當成 bundle 名稱去開 bundles/--all/... → 錯誤頁 → 全綠。
// 現在不存在就直接失敗，並列出可用清單。
const missing = targets.filter(b => !fs.existsSync(path.join(BUNDLES, b)));
if (missing.length) {
  console.error('找不到 bundle：' + missing.join(', '));
  console.error('可用 bundle：' + listBundles().join(', '));
  process.exit(1);
}

// KNOWN-ISSUES #4：頁面清單原本寫死兩頁，但不是每個 bundle 都有 home.html，
// 缺頁時導航到不存在的檔案 → 錯誤頁 → 回報「通過」。改成逐 bundle 掃實際存在
// 的 examples/*.html；一頁都沒有就是硬錯誤，不是「沒問題」。
function pagesFor(bundle) {
  const dir = path.join(BUNDLES, bundle, 'examples');
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter(f => f.endsWith('.html')).sort().map(f => 'examples/' + f);
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
  `--remote-debugging-port=${port}`, `--user-data-dir=/tmp/audit-${Date.now()}`,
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

const AUDIT = `(() => {
  const lum = c => {
    const f = v => { v /= 255; return v <= 0.03928 ? v/12.92 : Math.pow((v+0.055)/1.055, 2.4); };
    return 0.2126*f(c[0]) + 0.7152*f(c[1]) + 0.0722*f(c[2]);
  };
  /* ⚠ 舊的正則 parse() 已於 2026-09-09 移除 —— 它是 oklch/display-p3 誤報的根源。
     全檔一律走 parseWithAlpha（canvas 解色）。若日後看到有人加回正則版，
     那就是這個 bug 要復發了。 */
  /* ⚠ 半透明底色必須跟它下面那層合成，不能直接取 RGB。
     rgba(0,0,0,0.03) 這種「極淡的疊色」拿掉 alpha 後會變成**純黑**，
     於是白底上的深灰字被算成「黑底深灰字」→ 對比 2.03 的假缺陷。
     2026-09-04 doodle-frame 的 --df-tint 就是這樣被誤報 12 個節點。
     這與 KNOWN-ISSUES 的 oklch 誤報是同一個病：
     **顏色解析用正則抓數字，丟掉了 alpha / 色彩空間資訊。**
     修法：alpha < 1 時往上找父層底色，用 alpha 合成後再算。 */
  /* 🔴 色彩解析一律交給瀏覽器，不要自己用正則抓數字。

     正則法對這些寫法全部失效，而且是**靜默**失效：
       oklch(0% 0 0)                 -> 抓到 [0,0,0]，剛好也是黑，看不出錯
       oklch(93.46% .0304 254.32)    -> 抓到 [93.46, .0304, 254.32] 當 RGB，完全錯亂
       color(display-p3 .96 .82 0)   -> 抓到 [0.96,0.82,0] ≈ 純黑（KNOWN-ISSUES 記載）
       lab() / lch() / hwb()         -> 同理

     press-block 全站用 oklch，於是它的 --foreground: oklch(0% 0 0)（純黑字）
     被算成對比 1.00，報出 48 個假缺陷；而 --background 的淡藍紙感底
     被讀成 rgb(93,0,254) 之類的東西 —— 兩邊都錯，錯成什麼樣無法預期。

     做法沿用 scripts/_pic-srgb.mjs 的原型：canvas fillStyle + getImageData，
     讓瀏覽器自己做色彩空間轉換，回傳真實 sRGB 像素。
     ⚠ fillStyle 先設 '#000' 是為了在 css 無效時有已知的落點，
       否則會沿用上一次的值，產生「看起來合理」的錯誤結果。 */
  const _cv = document.createElement('canvas');
  _cv.width = _cv.height = 1;
  const _cx = _cv.getContext('2d', { willReadFrequently: true });
  const parseWithAlpha = s => {
    const css = String(s || '').trim();
    if (!css || css === 'none') return null;
    /* transparent / alpha 0 要保留 alpha 資訊，canvas 會把它畫成黑色 */
    const m = css.match(/^rgba?\\(([^)]+)\\)$/i);
    if (m) {
      const n = m[1].split(/[\\s,\\/]+/).filter(Boolean).map(Number);
      if (n.length >= 3 && n.every(v => !Number.isNaN(v)))
        return { rgb: n.slice(0,3), a: n.length >= 4 ? n[3] : 1 };
    }
    try {
      _cx.clearRect(0,0,1,1);
      _cx.fillStyle = '#000';
      _cx.fillStyle = css;
      _cx.fillRect(0,0,1,1);
      const d = _cx.getImageData(0,0,1,1).data;
      return { rgb: [d[0], d[1], d[2]], a: d[3] / 255 };
    } catch (e) { return null; }
  };
  const blend = (fgc, bgc, a) => fgc.map((v,i) => Math.round(v*a + bgc[i]*(1-a)));
  const ratio = (a,b) => { const la=lum(a), lb=lum(b); return (Math.max(la,lb)+0.05)/(Math.min(la,lb)+0.05); };
  const effBg = el => {
    let n = el;
    const stack = [];              // 由上往下收集半透明疊層
    while (n && n !== document.documentElement) {
      const cs = getComputedStyle(n);
      // ⚠ 元素若有 background-image（漸層／圖片），實際底色由它決定，
      //   不是 backgroundColor。原本只看 backgroundColor 會往上找到繼承的
      //   白底，把「白字畫在紫黑綠漸層上」算成對比 1.0 的假缺陷
      //   （conference-vivid 的 .cv-btn--ticket）。
      //   漸層底無法用單一顏色代表 → 回傳 null，由呼叫端跳過該節點。
      if (cs.backgroundImage && cs.backgroundImage !== 'none') return null;
      const p = parseWithAlpha(cs.backgroundColor);
      if (p && p.a > 0) {
        if (p.a >= 1) {
          // 找到不透明底 → 把沿路的半透明層由下往上合成回來
          let base = p.rgb;
          for (let i = stack.length - 1; i >= 0; i--) base = blend(stack[i].rgb, base, stack[i].a);
          return base;
        }
        stack.push(p);             // 半透明 → 記下來，繼續往上找底
      }
      n = n.parentElement;
    }
    let base = [255,255,255];
    for (let i = stack.length - 1; i >= 0; i--) base = blend(stack[i].rgb, base, stack[i].a);
    return base;
  };

  const out = { dirty: [], lowContrast: [], edgeBleed: [], radii: {}, sample: {} };

  /* 1. DOM 文字裡有沒有 undefined / NaN / [object Object] */
  const txt = document.body.innerText;
  ['undefined','NaN','[object Object]'].forEach(t => {
    if (txt.includes(t)) out.dirty.push(t);
  });

  /* 2. 可見文字的對比 */
  document.querySelectorAll('body *').forEach(el => {
    if (!el.childNodes.length) return;
    const hasText = Array.from(el.childNodes).some(n => n.nodeType === 3 && n.textContent.trim());
    if (!hasText) return;
    const r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) return;
    const s = getComputedStyle(el);
    if (s.visibility === 'hidden' || s.opacity === '0') return;
    /* 🔴 aria-hidden 的內容是純視覺裝飾，WCAG 1.4.3 不適用 ——
       它不承載資訊、螢幕閱讀器也不會念（同 disabled 的豁免邏輯）。
       2026-09-09 加：cli-native 的麵包屑分隔符「/」標了 aria-hidden 仍被計為缺陷，
       於是「已正確處理的裝飾」與「真的看不清的文字」混在同一份報告裡。

       ⚠ 這條豁免只在 aria-hidden 真的標對時成立。
         標它是為了讓輔助技術跳過，不是為了讓稽核閉嘴 ——
         把承載資訊的元素標 aria-hidden 來換綠燈，是把可及性做得更糟。 */
    if (el.getAttribute('aria-hidden') === 'true'
        || el.closest('[aria-hidden="true"]') !== null) return;
    /* 🔴 前景色也必須處理 alpha —— 這是 G-16 沒修完的另一半。
       2026-09-04 修了 effBg（背景），但這一行的 parse 仍然丟掉 alpha，
       於是 rgba(255,255,255,0.3) 被讀成純白 rgb(255,255,255)：
       實際對比 2.46（不合格）被算成 21（完美）。
       方向是「把壞的報成好的」——比誤報更危險，因為沒有任何訊號。
       2026-09-09 omnira-tactical-hud 實測：獨立檢查抓到 33 個，本檔報 0 個。 */
    const fgp = parseWithAlpha(s.color);
    if (!fgp) return;
    // WCAG 1.4.3 明文豁免停用控制項（"Incidental" — inactive user interface
    // components），Carbon / Material 等系統也都這樣定義。
    // ⚠ 這條規則本來只寫在本檔檔頭的註解裡，程式沒實作 —— 於是 2026-08-29
    //   全庫掃描把 carbon-enterprise 與 oat-punk 的 Disabled 按鈕報成缺陷。
    //   「契約寫成註解就不會被執行」，同 foundry-grid 那條教訓。
    const disabled = el.disabled === true
      || el.getAttribute('disabled') !== null
      || el.getAttribute('aria-disabled') === 'true'
      || el.closest('[disabled],[aria-disabled="true"]') !== null;
    if (disabled) return;
    const bgc = effBg(el);
    if (!bgc) return;               // 漸層/圖片底，無法靜態判定 → 跳過
    /* 半透明文字先與它的有效底色合成，再算對比 */
    const fg = fgp.a < 1 ? blend(fgp.rgb, bgc, fgp.a) : fgp.rgb;
    const c = ratio(fg, bgc);
    const size = parseFloat(s.fontSize);
    const large = size >= 24 || (size >= 18.66 && +s.fontWeight >= 700);
    const need = large ? 3 : 4.5;
    if (c < need) {
      out.lowContrast.push({
        tag: el.tagName + '.' + (el.className || '').toString().slice(0,40),
        text: (el.innerText||'').trim().slice(0,30),
        color: s.color, ratio: +c.toFixed(2), need
      });
    }
  });

  /* 3. 貼邊：容器左緣不應該是 0 */
  document.querySelectorAll('.ce-container').forEach(el => {
    const s = getComputedStyle(el);
    const pl = parseFloat(s.paddingLeft), pr = parseFloat(s.paddingRight);
    if (pl < 1 || pr < 1) out.edgeBleed.push({ cls: el.className, paddingLeft: s.paddingLeft, paddingRight: s.paddingRight });
  });

  /* 4. 圓角統計：應該幾乎全 0 */
  document.querySelectorAll('body *').forEach(el => {
    const v = getComputedStyle(el).borderTopLeftRadius;
    out.radii[v] = (out.radii[v] || 0) + 1;
  });

  /* 5. 樣本值 */
  const h1 = document.querySelector('.ce-display');
  const btn = document.querySelector('.ce-btn--primary');
  if (h1) { const s = getComputedStyle(h1); out.sample.h1 = { size: s.fontSize, weight: s.fontWeight }; }
  if (btn) { const s = getComputedStyle(btn); out.sample.btn = { padding: s.padding, radius: s.borderTopLeftRadius, bg: s.backgroundColor, ls: s.letterSpacing, align: s.textAlign }; }
  out.sample.bodyFont = getComputedStyle(document.body).fontFamily;
  out.sample.bodyBg = getComputedStyle(document.body).backgroundColor;
  return JSON.stringify(out);
})()`;

(async () => {
  let wsUrl;
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/json/version`);
      wsUrl = (await r.json()).webSocketDebuggerUrl; break;
    } catch { await sleep(250); }
  }
  ws = new WebSocket(wsUrl);
  await new Promise(r => ws.addEventListener('open', r));
  ws.addEventListener('message', e => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) {
      const { res, rej } = pending.get(m.id); pending.delete(m.id);
      m.error ? rej(new Error(m.error.message)) : res(m.result);
    }
  });

  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  await send('Page.enable', {}, sessionId);
  await send('Runtime.enable', {}, sessionId);

  let failed = 0;

  for (const bundle of targets) {
    const pages = pagesFor(bundle);
    console.log(`\n########## ${bundle} ##########`);
    if (!pages.length) {
      console.log('  ✗ examples/ 底下沒有任何 .html —— 無頁可驗');
      failed++;
      continue;
    }
    for (const page of pages) {
      let lightBg = null;   /* 供 dark 輪比對，判斷主題是否真的切換 */

      /* 🔴 'default' 輪（2026-09-10 新增）—— 稽核「使用者第一次打開頁面」的狀態。
           不設 data-theme、不加任何 class，只留系統偏好為淺色。

         為什麼需要它（kelly-block 實際踩到）：
           該 bundle 的 :root 區塊變數預設值誤抄成黑區塊
           （--kb-text-color: #E2E2E2），於是所有沒包在 [data-scheme] 裡的
           元件在白色頁面底上變成灰白字，對比 1.3 —— 截圖一看就知道壞了。

           但 audit-render 回報 lowContrast: none。原因是下方的 themeProbe
           會掃出 CSS 裡所有含 light/dark 的屬性選擇器，然後對 <html> 設
           data-theme="light" ——**那正好觸發了寫對的那組覆蓋值**，
           於是有 bug 的 :root 預設值從頭到尾沒被執行過。

         也就是說：原本的 light/dark 兩輪都是「主題已被明確指定」的狀態，
         而使用者第一次打開頁面時 localStorage 是空的、什麼都沒指定。
         那個最常見的狀態反而是唯一沒被驗過的。

         ⚠ 這一輪不做主題操作，所以它也是「純 CSS 預設值」的基準線。 */
      for (const scheme of ['default', 'light', 'dark']) {
        const emulate = scheme === 'default' ? 'light' : scheme;
        await send('Emulation.setEmulatedMedia', {
          features: [{ name: 'prefers-color-scheme', value: emulate }]
        }, sessionId);
        const file = path.join(BUNDLES, bundle, page);
        // KNOWN-ISSUES #2/#3：導航到不存在的檔案時 Chrome 回錯誤頁，而錯誤頁
        // 的四項檢查全是 none，跟「完美的 bundle」在輸出上無法區分。
        // 開檔前先確認檔案存在，導航後再驗一次不是錯誤頁 —— 兩道都不通過就
        // 算失敗，絕不讓它靜靜地變成一份全綠報告。
        if (!fs.existsSync(file)) {
          console.log(`\n=== ${page} [${scheme}] ===`);
          console.log('  ✗ 檔案不存在:', file);
          failed++;
          continue;
        }
        await send('Page.navigate', { url: 'file://' + file }, sessionId);
        await sleep(1600);

        /* 🔴 主題切換有三種機制，只模擬 prefers-color-scheme 會漏掉兩種：
             ① media query（本行上方的 setEmulatedMedia 就夠）
             ② [data-theme="dark"] 屬性
             ③ <body class="dark"> class
           press-block / tonal-lift 這類站用 ②③，於是 [dark] 那一輪
           量到的底色跟 [light] 完全相同 —— **把淺色驗了兩次，然後印出綠燈**。
           （KNOWN-ISSUES 記載，G-10 沉默失敗同型）

           ⚠ 方向不是固定的：press-ledger / fluid-measure 照抄原站，
           **深色是 :root 預設、加 class 才變淺色**。所以兩輪都要試著套用
           該輪對應的機制，不能只在 dark 輪動手 —— 否則淺色永遠驗不到。

           做法：每輪都套用該主題的三種寫法，最後比對底色是否真的不同。
           ⚠ class 名不可硬編：press-ledger 用 .pl-theme-light、
             tonal-lift 用 .dark、fluid-measure 用 [data-user-theme]。
             （這裡不可用反引號括起 —— 本段位於模板字串的註解內，
               反引號會提前結束字串，錯誤訊息是莫名其妙的
               「dark is not defined」。G-35 / G-36 同型，2026-09-09 又踩一次）
             改成從 bundle 自己的 CSS 規則裡撈出含 light/dark 字樣的選擇器，
             逐一試套 —— 硬編一組名字等於只支援寫這支腳本時看過的那幾份。 */
        /* 'default' 輪不做任何主題操作 —— 它要驗的正是「什麼都沒設定」的狀態 */
        let tp = { before: null, after: null, tried: { classes: [], attrs: [] } };
        if (scheme !== 'default') {
        const themeProbe = await send('Runtime.evaluate', {
          expression: `(() => {
            const bg = () => getComputedStyle(document.body).backgroundColor;
            const before = bg();
            const on = ${JSON.stringify(scheme)};
            const off = on === 'dark' ? 'light' : 'dark';
            const de = document.documentElement;

            /* 從所有 stylesheet 撈出提到 light/dark 的 class 與屬性選擇器
               🔴 必須遞迴進 @import 與 @media：press-ledger 的 .pl-theme-light
                  定義在 tokens/colors.css，而那是被 styles.css @import 進來的
                  —— 只掃頂層 cssRules 會撈到空陣列，然後靜靜地什麼都沒套。
                  （2026-09-09 實際踩到：手動加 class 有效，掃描卻回 []） */
            const classes = new Set(), attrs = new Set();
            const walk = (rules, depth) => {
              if (!rules || depth > 6) return;
              for (const r of rules) {
                const sel = r.selectorText;
                if (sel) {
                  for (const m of sel.matchAll(/\\.([\\w-]*(?:light|dark)[\\w-]*)/gi)) classes.add(m[1]);
                  for (const m of sel.matchAll(/\\[([\\w-]+)\\s*=\\s*["']?(light|dark)["']?\\]/gi)) attrs.add(m[1]);
                }
                /* CSSImportRule.styleSheet / CSSMediaRule.cssRules 都要往下走 */
                let sub = null;
                try { sub = r.styleSheet ? r.styleSheet.cssRules : r.cssRules; } catch { sub = null; }
                if (sub) walk(sub, depth + 1);
              }
            };
            for (const sheet of document.styleSheets) {
              let rules; try { rules = sheet.cssRules; } catch { continue; }
              walk(rules, 0);
            }
            /* 先清掉相反主題的痕跡，再套用本輪的
               🔴 只動 <html>，不要動 <body>：
                  撈到的 class 未必是「主題切換 class」——
                  quiet-editorial 的 .qe-dark 是**反白區塊元件**
                  （黑底白字的 section），加到 <body> 會把整頁染成
                  區塊色（實測 body 底變 #000000 而非主題的 #16161A），
                  於是量到的是一個現實中不存在的組合。
                  主題切換的慣例位置是 <html>；元件 class 不會掛在那裡，
                  所以只動 <html> 能同時涵蓋真主題、排除元件誤傷。
                  （2026-09-09 實際踩到：89 個低對比修完後，
                    輸出顯示 body 底色 rgb(0,0,0)，才發現是探針自己造成的） */
            for (const c of classes) {
              if (c.toLowerCase().includes(off)) de.classList.remove(c);
            }
            for (const a of attrs) de.setAttribute(a, on);
            for (const c of classes) {
              if (c.toLowerCase().includes(on)) de.classList.add(c);
            }
            return JSON.stringify({
              before, after: bg(),
              tried: { classes: [...classes], attrs: [...attrs] }
            });
          })()`,
          returnByValue: true
        }, sessionId);
        const tpRaw = JSON.parse(themeProbe.result.value);
        tp = tpRaw;
        await sleep(250);
        }
        const darkNote = (!tp.before || tp.before === tp.after) ? '' : ` (套用 ${scheme}: ${tp.before} → ${tp.after})`;

        const guard = await send('Runtime.evaluate', {
          expression: `JSON.stringify({url: location.href, els: document.querySelectorAll('*').length})`,
          returnByValue: true
        }, sessionId);
        const g = JSON.parse(guard.result.value);
        if (g.url.startsWith('chrome-error://') || g.els < 20) {
          console.log(`\n=== ${page} [${scheme}] ===`);
          console.log(`  ✗ 錯誤頁或空白頁（url=${g.url} 元素數=${g.els}）—— 本頁不算驗過`);
          failed++;
          continue;
        }

        const { result } = await send('Runtime.evaluate', { expression: AUDIT, returnByValue: true }, sessionId);
        const a = JSON.parse(result.value);
        console.log(`\n=== ${page} [${scheme}]${darkNote} ===`);
        /* 記錄每輪的底色，供 dark 輪結束後判斷主題是否真的切換過 */
        if (scheme === 'light') lightBg = a.sample && a.sample.bodyBg;
        else if (scheme === 'dark' && a.sample && a.sample.bodyBg === lightBg) {
          /* ⚠ 「底色沒變」有三種成因，不可一律當缺陷：
               ① 本 bundle 只有單一主題（合法，多數情況）
               ② 深色是預設、加 class 才變淺色（press-ledger / fluid-measure
                  照抄原站的方向：`:root` 就是深色）—— 此時 dark 輪本來就無事可做
               ③ 真的有雙主題但機制沒被觸發（clipboard-glass 曾是這種）
             這裡只陳述事實並提示怎麼判別，不要替使用者下「失敗」的結論。 */
          console.log(`  ⓘ 深淺兩輪底色相同（${lightBg}）——`);
          console.log('     單一主題 bundle 屬正常；若 tokens/colors.css 有 [data-theme] /');
          console.log('     .dark 區塊卻仍相同，代表深色沒被套到，以上數字是把淺色驗了兩次。');
        }
        console.log('  dirty:', a.dirty.length ? a.dirty : 'none');
        console.log('  edgeBleed:', a.edgeBleed.length ? a.edgeBleed : 'none');
        console.log('  radii:', JSON.stringify(a.radii));
        console.log('  sample:', JSON.stringify(a.sample));
        if (a.lowContrast.length) {
          console.log('  lowContrast:', a.lowContrast.length);
          a.lowContrast.slice(0, 12).forEach(x => console.log('   ', JSON.stringify(x)));
        } else console.log('  lowContrast: none');
      }
    }
  }
  chrome.kill();
  if (failed) {
    console.error(`\n✗ ${failed} 個頁面沒驗到（檔案不存在 / 錯誤頁）—— 這份報告不完整`);
    process.exit(1);
  }
  console.log('\n✓ 全部頁面都真的載入並驗過了');
  process.exit(0);
})().catch(e => { console.error('FAIL', e.message); chrome.kill(); process.exit(1); });
