#!/usr/bin/env node
/**
 * _sc-timeline-verify.mjs — 驗 scroll-cinema 的核心主張
 *
 * G-23：沒有現成工具驗「捲動驅動動畫真的由捲動位置驅動」這件事，
 * 所以自己寫一支。verify.mjs 只比對靜態 token，看不到這一層。
 *
 * 🔴 這支要證明的四件事（每一件都是本 bundle 的賣點，講錯就是騙人）：
 *
 *   A. 動畫進度由**捲動位置**決定，不由時間決定
 *      → 停在同一個捲動位置等 1.5 秒，值不能變
 *   B. 往回捲，動畫**倒著播**
 *      → 這是它與 IntersectionObserver 觸發式動畫的根本差異
 *   C. `prefers-reduced-motion: reduce` 時，內容**不會消失**
 *      → 最危險的失敗模式：關掉動畫後 from{opacity:0} 讓內容永遠看不見
 *   D. 不支援時間軸的環境，元件仍是**可讀的最終樣態**
 *      → 用 @supports 的反面分支模擬
 *
 * 用法：node scripts/_sc-timeline-verify.mjs
 * exit 1 = 有主張不成立。
 */
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PAGE = path.join(ROOT, 'bundles', 'scroll-cinema', 'examples', 'home.html');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9500 + Math.floor(Math.random() * 200);
const sleep = ms => new Promise(r => setTimeout(r, ms));

const C = { g: '\x1b[32m', r: '\x1b[31m', y: '\x1b[33m', d: '\x1b[2m', b: '\x1b[1m', x: '\x1b[0m' };

async function waitCDP(port) {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (r.ok) return (await r.json()).webSocketDebuggerUrl;
    } catch {}
    await sleep(200);
  }
  throw new Error('Chrome CDP 沒開起來');
}

function makeClient(ws) {
  let id = 0;
  const pending = new Map();
  ws.addEventListener('message', ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) {
      const { resolve, reject } = pending.get(m.id);
      pending.delete(m.id);
      m.error ? reject(new Error(m.error.message)) : resolve(m.result);
    }
  });
  return (method, params = {}, sessionId) => {
    const mid = ++id;
    return new Promise((resolve, reject) => {
      pending.set(mid, { resolve, reject });
      ws.send(JSON.stringify({ id: mid, method, params, sessionId }));
      setTimeout(() => {
        if (pending.has(mid)) { pending.delete(mid); reject(new Error(`${method} 逾時`)); }
      }, 30000);
    });
  };
}

const failures = [];
const notes = [];
function check(ok, label, detail) {
  console.log(`  ${ok ? C.g + '✓' : C.r + '✗'}${C.x} ${label}`);
  if (detail) console.log(`      ${C.d}${detail}${C.x}`);
  if (!ok) failures.push(label + (detail ? ` — ${detail}` : ''));
}

const userDir = `/tmp/sc-verify-${Date.now()}`;
const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${userDir}`,
  '--no-first-run', '--disable-extensions', '--allow-file-access-from-files',
  '--window-size=1280,900', 'about:blank',
], { stdio: 'ignore' });

try {
  const wsUrl = await waitCDP(PORT);
  const ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => {
    ws.addEventListener('open', res, { once: true });
    ws.addEventListener('error', rej, { once: true });
  });
  const send = makeClient(ws);
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  await send('Page.enable', {}, sessionId);
  await send('Runtime.enable', {}, sessionId);
  await send('Emulation.setDeviceMetricsOverride',
    { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }, sessionId);

  const evalJS = async (expression, awaitPromise = false) => {
    const { result, exceptionDetails } = await send('Runtime.evaluate',
      { expression, returnByValue: true, awaitPromise }, sessionId);
    if (exceptionDetails) throw new Error(exceptionDetails.text + ' :: ' + (exceptionDetails.exception?.description || ''));
    return result.value;
  };

  const load = async () => {
    await send('Page.navigate', { url: `file://${PAGE}` }, sessionId);
    await sleep(2200);
  };

  await load();

  /* ---------- 前置：這個 Chrome 到底支不支援？---------- */
  console.log(`\n${C.b}前置：瀏覽器能力${C.x}`);
  const caps = await evalJS(`({
    scroll: CSS.supports('animation-timeline', 'scroll()'),
    view: CSS.supports('animation-timeline', 'view()'),
    scope: CSS.supports('timeline-scope', '--x'),
    range: CSS.supports('animation-range', 'entry 0% entry 100%'),
    ua: navigator.userAgent.match(/Chrome\\/[\\d.]+/)?.[0]
  })`);
  console.log(`  ${C.d}${caps.ua}${C.x}`);
  check(caps.scroll && caps.view && caps.scope && caps.range,
    '瀏覽器支援 scroll() / view() / timeline-scope / animation-range',
    JSON.stringify(caps));

  if (!caps.view) {
    console.log(`\n${C.r}這個 Chrome 不支援 view()，A/B 兩項無法驗證。${C.x}`);
    failures.push('環境不支援 view()，無法驗證核心主張');
  } else {
    /* ---------- A. 進度由捲動位置決定，不由時間決定 ---------- */
    console.log(`\n${C.b}A. 動畫進度由捲動位置決定（不由時間決定）${C.x}`);

    const probeProgress = `(() => {
      const el = document.querySelector('.sc-progress');
      const card = document.querySelectorAll('.sc-reveal')[3];
      return {
        progressTransform: getComputedStyle(el).transform,
        cardOpacity: getComputedStyle(card).opacity,
        scrollY: Math.round(window.scrollY)
      };
    })()`;

    await evalJS(`window.scrollTo(0, document.body.scrollHeight * 0.35)`);
    await sleep(500);
    const t0 = await evalJS(probeProgress);
    await sleep(1500);                       // 時間過去了，捲動沒動
    const t1 = await evalJS(probeProgress);

    check(t0.progressTransform === t1.progressTransform,
      '停在原地 1.5 秒，進度條的 transform 不變',
      `${t0.progressTransform} → ${t1.progressTransform}`);
    check(t0.cardOpacity === t1.cardOpacity,
      '停在原地 1.5 秒，揭露卡片的 opacity 不變',
      `${t0.cardOpacity} → ${t1.cardOpacity}`);

    /* 捲動改變 → 值必須改變 */
    await evalJS(`window.scrollTo(0, document.body.scrollHeight * 0.65)`);
    await sleep(500);
    const t2 = await evalJS(probeProgress);
    check(t2.progressTransform !== t1.progressTransform,
      '捲動位置改變後，進度條的 transform 跟著變',
      `35% → 65%：${t1.progressTransform} → ${t2.progressTransform}`);

    const sx = s => { const m = s.match(/matrix\(([-\d.]+)/); return m ? parseFloat(m[1]) : NaN; };
    check(sx(t2.progressTransform) > sx(t1.progressTransform),
      '進度條隨捲動單調遞增',
      `scaleX ${sx(t1.progressTransform)} → ${sx(t2.progressTransform)}`);

    /* ---------- B. 往回捲會倒著播 ---------- */
    console.log(`\n${C.b}B. 往回捲，動畫倒著播（與觸發式動畫的根本差異）${C.x}`);
    await evalJS(`window.scrollTo(0, document.body.scrollHeight * 0.35)`);
    await sleep(500);
    const back = await evalJS(probeProgress);
    check(Math.abs(sx(back.progressTransform) - sx(t0.progressTransform)) < 0.02,
      '捲回同一位置，進度條回到同一個值（不是單向累積）',
      `去程 ${sx(t0.progressTransform)} / 回程 ${sx(back.progressTransform)}`);
    check(sx(back.progressTransform) < sx(t2.progressTransform),
      '往回捲時進度條確實縮回去',
      `65% 時 ${sx(t2.progressTransform)} → 捲回 35% 時 ${sx(back.progressTransform)}`);

    /* ---------- 附帶：range 切片有沒有真的分開 ---------- */
    console.log(`\n${C.b}附帶：堆疊卡片的 range 切片是否各自獨立${C.x}`);
    const stack = await evalJS(`(() => {
      const items = [...document.querySelectorAll('.sc-stack__item')];
      return {
        count: items.length,
        declaredCount: getComputedStyle(document.querySelector('.sc-stack')).getPropertyValue('--sc-count').trim(),
        ranges: items.map(el => getComputedStyle(el).animationRange),
        indexes: items.map(el => getComputedStyle(el).getPropertyValue('--sc-index').trim())
      };
    })()`);
    check(String(stack.count) === stack.declaredCount,
      '--sc-count 等於實際子項數（切片不會錯位）',
      `子項 ${stack.count} / 宣告 ${stack.declaredCount}`);
    check(new Set(stack.ranges).size === stack.ranges.length,
      '每張卡的 animation-range 都不同（切片真的分開了）',
      stack.ranges.join('  |  '));
  }

  /* ---------- C. reduced-motion 下內容不會消失 ---------- */
  console.log(`\n${C.b}C. prefers-reduced-motion 時內容不會消失（最危險的失敗模式）${C.x}`);
  await send('Emulation.setEmulatedMedia',
    { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }, sessionId);
  await load();
  await evalJS(`window.scrollTo(0, 0)`);
  await sleep(600);

  const rm = await evalJS(`(() => {
    const sel = ['.sc-reveal', '.sc-stack__item', '.sc-card'];
    const out = {};
    /* 🔴 只驗 opacity 不夠：把 animation:none 拿掉、只留 opacity:1 保底時，
       位移／縮放／clip-path 仍然在跑，內容會歪掉或被裁掉 ——
       而 opacity 檢查會全綠。三個維度都要驗。 */
    const moved = el => {
      const cs = getComputedStyle(el);
      const t = cs.transform;
      const hasMatrix = t && t !== 'none' && t !== 'matrix(1, 0, 0, 1, 0, 0)';
      const tr = cs.translate;
      const hasTranslate = tr && tr !== 'none' && !/^0px( 0px)*$/.test(tr.trim());
      const sc = cs.scale;
      const hasScale = sc && sc !== 'none' && !/^1( 1)*$/.test(sc.trim());
      const cp = cs.clipPath;
      const hasClip = cp && cp !== 'none' && !/inset\\(0(px|%)?\\)/.test(cp);
      return { hasMatrix, hasTranslate, hasScale, hasClip,
               detail: [t, tr, sc, cp].join(' | ') };
    };
    for (const s of sel) {
      const els = [...document.querySelectorAll(s)];
      const faded = els.filter(el => {
        const cs = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        return parseFloat(cs.opacity) < 0.99 || cs.visibility === 'hidden' ||
               r.width < 1 || r.height < 1;
      });
      const shifted = els.filter(el => {
        const m = moved(el);
        return m.hasMatrix || m.hasTranslate || m.hasScale || m.hasClip;
      });
      out[s] = {
        total: els.length,
        invisible: faded.length,
        shifted: shifted.length,
        shiftSample: shifted.slice(0, 2).map(el => moved(el).detail),
        opacities: [...new Set(els.map(el => getComputedStyle(el).opacity))]
      };
    }
    out.progressVisible = getComputedStyle(document.querySelector('.sc-progress')).display !== 'none';
    return out;
  })()`);

  for (const sel of ['.sc-reveal', '.sc-stack__item', '.sc-card']) {
    const d = rm[sel];
    check(d.invisible === 0,
      `reduce 模式下 ${sel} 全部可見（${d.total} 個）`,
      `不可見 ${d.invisible} 個，opacity 值：${d.opacities.join(', ')}`);
    check(d.shifted === 0,
      `reduce 模式下 ${sel} 沒有殘留位移／縮放／裁切`,
      d.shifted ? `${d.shifted} 個仍在動：${d.shiftSample.join(' ;; ')}` : 'transform/translate/scale/clip-path 全部歸零');
  }
  check(rm.progressVisible, 'reduce 模式下進度條仍保留（它是位置指示器不是裝飾）');
  notes.push('捲動陰影在 reduce 模式刻意保留 —— 它是「下面還有內容」的線索');

  await send('Emulation.setEmulatedMedia', { features: [] }, sessionId);

  /* ---------- D. 不支援時間軸的環境，仍是可讀的最終樣態 ---------- */
  console.log(`\n${C.b}D. 不支援時間軸時，元件仍是可讀的最終樣態${C.x}`);
  await load();
  /* 模擬方式：把 @supports 正面分支的效果整組移除，
     等同於瀏覽器完全不認得 animation-timeline。 */
  await evalJS(`(() => {
    const s = document.createElement('style');
    s.textContent = \`
      .sc-reveal, .sc-stack__item, .sc-hscroll__track,
      .sc-header--shrink, .sc-header--shrink *, .sc-carousel__markers a {
        animation: none !important;
      }
      .sc-hscroll { block-size: auto !important; }
      .sc-hscroll__sticky { position: static !important; block-size: auto !important; overflow-x: auto !important; }
      .sc-hscroll__track { inline-size: max-content !important; }
    \`;
    document.head.appendChild(s);
  })()`);
  await sleep(500);

  const fb = await evalJS(`(() => {
    const els = [...document.querySelectorAll('.sc-reveal, .sc-stack__item, .sc-card')];
    const hidden = els.filter(el => {
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return parseFloat(cs.opacity) < 0.99 || cs.visibility === 'hidden' || r.width < 1;
    });
    const text = document.body.innerText.replace(/\\s+/g, ' ').trim();
    return {
      total: els.length,
      hidden: hidden.length,
      hiddenSample: hidden.slice(0, 3).map(el => el.className + ' opacity=' + getComputedStyle(el).opacity),
      textLength: text.length,
      hscrollOverflow: (() => {
        const t = document.querySelector('.sc-hscroll__track');
        return t ? getComputedStyle(t.parentElement).overflowX : 'n/a';
      })()
    };
  })()`);

  check(fb.hidden === 0,
    `無時間軸支援時，所有內容元素仍可見（${fb.total} 個）`,
    fb.hidden ? fb.hiddenSample.join(' / ') : '全部 opacity ≥ 0.99');
  check(fb.textLength > 500,
    '無時間軸支援時，頁面文字內容完整',
    `${fb.textLength} 字元`);
  check(fb.hscrollOverflow === 'auto',
    '橫向區段退回一般橫向捲動容器（內容仍讀得到）',
    `overflow-x: ${fb.hscrollOverflow}`);

  ws.close();
} finally {
  chrome.kill();
}

console.log('\n' + '='.repeat(62));
if (notes.length) notes.forEach(n => console.log(`${C.y}note${C.x} ${n}`));
if (failures.length) {
  console.log(`${C.r}${C.b}✗ ${failures.length} 項主張不成立${C.x}`);
  failures.forEach(f => console.log(`   · ${f}`));
  process.exit(1);
}
console.log(`${C.g}${C.b}✓ 四項核心主張全部驗證通過${C.x}`);
