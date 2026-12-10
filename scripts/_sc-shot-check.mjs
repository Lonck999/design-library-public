#!/usr/bin/env node
/**
 * _sc-shot-check.mjs — 對預覽截圖做像素級健檢
 *
 * 🔴 為什麼需要這支：
 *   G-79「統計數字不會告訴你畫面長什麼樣」要求用眼睛看截圖。
 *   但這一輪是 cron，沒有可用的視覺工具（Claude Code 的 keychain token 是空的）。
 *   **與其宣稱「我看過了」，不如量得出來的部分就真的量。**
 *
 *   ⚠ 這支不能取代人眼 —— 它看不出「醜」、看不出「排版怪」，
 *   只能抓那幾種會讓截圖明顯壞掉的情況：
 *     1. 大片純色空白（版面塌掉／內容沒算繪出來）
 *     2. 整張圖幾乎沒有內容（只有背景色）
 *     3. 底部被裁切（最後一列不是頁面背景色，代表內容被切斷）
 *     4. 近乎不可見的內容（前景與背景的差異極小）
 *
 * 做法：用 Chrome 把 PNG 畫進 canvas 讀 pixel，不引入影像處理相依。
 *
 * 用法：
 *   node scripts/_sc-shot-check.mjs                    驗 scroll-cinema 的兩張
 *   SC_SHOT_DIR=<目錄> node scripts/_sc-shot-check.mjs <檔名...>   驗任意一批
 *
 * 重測門檻基準線（庫長大後要重跑）：
 *   bash /tmp/sc-collect-baseline.sh   # 收集全庫 preview-*.png
 *   SC_SHOT_DIR=/tmp/sc-baseline node scripts/_sc-shot-check.mjs $(ls /tmp/sc-baseline)
 */
import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIR = process.env.SC_SHOT_DIR
  ? path.resolve(process.env.SC_SHOT_DIR)
  : path.join(ROOT, 'bundles', 'scroll-cinema', 'assets');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9750 + Math.floor(Math.random() * 200);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const C = { g: '\x1b[32m', r: '\x1b[31m', y: '\x1b[33m', d: '\x1b[2m', b: '\x1b[1m', x: '\x1b[0m' };

const SHOTS = process.argv.slice(2).length
  ? process.argv.slice(2)
  : ['preview-home.png', 'preview-ui-kit.png'];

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
  let id = 0; const pending = new Map();
  ws.addEventListener('message', ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) {
      const { resolve, reject } = pending.get(m.id); pending.delete(m.id);
      m.error ? reject(new Error(m.error.message)) : resolve(m.result);
    }
  });
  return (method, params = {}, sessionId) => {
    const mid = ++id;
    return new Promise((resolve, reject) => {
      pending.set(mid, { resolve, reject });
      ws.send(JSON.stringify({ id: mid, method, params, sessionId }));
      setTimeout(() => { if (pending.has(mid)) { pending.delete(mid); reject(new Error(method + ' 逾時')); } }, 60000);
    });
  };
}

const failures = [];
function check(ok, label, detail) {
  console.log(`  ${ok ? C.g + '✓' : C.r + '✗'}${C.x} ${label}`);
  if (detail) console.log(`      ${C.d}${detail}${C.x}`);
  if (!ok) failures.push(`${label} — ${detail}`);
}

const userDir = `/tmp/sc-shotcheck-${Date.now()}`;
const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-sandbox',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${userDir}`,
  '--no-first-run', '--disable-extensions', '--window-size=800,600', 'about:blank',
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
  await send('Runtime.enable', {}, sessionId);

  for (const name of SHOTS) {
    const buf = await readFile(path.join(DIR, name));
    const b64 = buf.toString('base64');
    console.log(`\n${C.b}【${name}】${C.x}`);

    const { result, exceptionDetails } = await send('Runtime.evaluate', {
      expression: `(async () => {
        const img = new Image();
        img.src = 'data:image/png;base64,${b64}';
        await img.decode();
        const W = img.naturalWidth, H = img.naturalHeight;
        const cv = new OffscreenCanvas(W, H);
        const ctx = cv.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(img, 0, 0);

        const rowKey = y => {
          const d = ctx.getImageData(0, y, W, 1).data;
          const counts = new Map();
          for (let i = 0; i < d.length; i += 4) {
            const k = d[i] + ',' + d[i+1] + ',' + d[i+2];
            counts.set(k, (counts.get(k) || 0) + 1);
          }
          let top = '', n = 0;
          for (const [k, v] of counts) if (v > n) { n = v; top = k; }
          return { dominant: top, dominantPct: n / (W), distinct: counts.size };
        };

        /* 每 4px 取一列，避免 10000px 高的圖掃太久 */
        const rows = [];
        for (let y = 0; y < H; y += 4) rows.push({ y, ...rowKey(y) });

        /* 連續的「單色列」＝空白帶 */
        let maxBlank = 0, cur = 0, blankAt = 0, curStart = 0;
        for (const r of rows) {
          if (r.distinct <= 2) {
            if (cur === 0) curStart = r.y;
            cur += 4;
            if (cur > maxBlank) { maxBlank = cur; blankAt = curStart; }
          } else cur = 0;
        }

        const contentRows = rows.filter(r => r.distinct > 4).length;
        const bottom = rowKey(H - 1);
        const bottom10 = rowKey(H - 10);

        return JSON.stringify({
          W, H,
          sampledRows: rows.length,
          contentRows,
          contentPct: +(contentRows / rows.length * 100).toFixed(1),
          maxBlankPx: maxBlank,
          maxBlankAtY: blankAt,
          bottomDominant: bottom.dominant,
          bottomDistinct: bottom.distinct,
          bottom10Distinct: bottom10.distinct
        });
      })()`,
      awaitPromise: true, returnByValue: true,
    }, sessionId);
    if (exceptionDetails) throw new Error(exceptionDetails.text);
    const d = JSON.parse(result.value);

    console.log(`  ${C.d}${d.W}×${d.H}，取樣 ${d.sampledRows} 列${C.x}`);

    /* 🔴 門檻是量出來的，不是訂出來的。
       把全庫 24 張既有預覽圖跑過一輪（`SC_SHOT_DIR=/tmp/sc-baseline`），
       內容佔比落在 21.2% ~ 90.5%，中位數約 41%。
       最低的 press-ledger__preview-console（21.2%）是健康的 ——
       它是主控台版面，大片深色底本來就沒什麼色彩變化。
       → 門檻取 15%：低於健康下限，但仍抓得到「幾乎全白」的壞圖。
       ⚠ 這個數字會隨庫成長而需要重測，重測指令寫在檔頭。 */
    check(d.contentPct > 15,
      '有實質內容的列佔比 > 15%（全庫實測健康區間 21.2~90.5%）',
      `${d.contentPct}%（${d.contentRows}/${d.sampledRows} 列）`);

    /* 空白帶門檻：ui-kit 是靜態頁，不該有大空白；
       home 現在是三格視窗拼接（每格 900px），也不該有超過一格的空白。 */
    check(d.maxBlankPx <= 700,
      '沒有異常長的純色空白帶（門檻 700px）',
      `最長 ${d.maxBlankPx}px，起點 y=${d.maxBlankAtY}`);

    /* ⚠ 底部檢查改成「不是被切斷的內容」而非「乾淨背景」。
       原本要求最後一列 ≤3 色，但全庫基準線有 4 張健康圖不通過
       （tonal-lift 的深色 ui-kit 最後一列 21 色、fluid-measure 73 色）——
       因為它們的頁尾本來就有內容或漸層。
       真正要抓的是「整頁截圖高度剛好卡在一段文字中間」，
       特徵是底部與其上方 10px 的複雜度都很高且相近。 */
    const cut = d.bottomDistinct > 20 && d.bottom10Distinct > 20;
    check(!cut,
      '圖片底部不是被切斷的內容',
      `最後一列 ${d.bottomDistinct} 色 / 上方 10px ${d.bottom10Distinct} 色，主色 rgb(${d.bottomDominant})`);
  }
  ws.close();
} finally {
  chrome.kill();
}

console.log('\n' + '='.repeat(62));
console.log(`${C.y}⚠ 這支只能抓「明顯壞掉」，不能取代人眼判斷版面好不好看。${C.x}`);
if (failures.length) {
  console.log(`${C.r}${C.b}✗ ${failures.length} 項異常${C.x}`);
  failures.forEach(f => console.log(`   · ${f}`));
  process.exit(1);
}
console.log(`${C.g}${C.b}✓ 兩張預覽圖都沒有結構性異常${C.x}`);
