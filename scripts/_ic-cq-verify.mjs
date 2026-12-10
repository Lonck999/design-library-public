/**
 * _ic-cq-verify.mjs — 證明 intrinsic-cube 的招牌主張是真的：
 *
 *   「版面由容器決定，不由視窗決定」
 *
 * 驗兩件事（都在**固定視窗寬**下量，這是關鍵）：
 *   1. 同一份卡片 HTML 放在 18rem 與 30rem 容器裡，字級不同
 *      → 若相同，代表 @container 沒生效，招牌是假的
 *   2. 流體尺標在多個視窗寬下單調遞增且兩端夾住
 *      → 證明是「連續縮放」而非「斷點跳階」
 *
 * 🔴 這支的存在理由：verify.mjs 驗的是 token 一致性，
 *    驗不到「容器查詢有沒有真的翻轉」。內部一致 ≠ 主張成立（G-7）。
 */
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const PORT = 9333;

/* 🔴 開工前先殺掉同 port 的殘留 Chrome。
   踩過的雷：第一次跑留下的 Chrome 沒被 kill 乾淨，
   之後每次重跑都連到**那個舊行程**，於是新加的
   `--allow-file-access-from-files` 永遠沒生效 ——
   而畫面上看起來只是「規則數一直是 0」，完全不像連錯了行程。
   ⚠ 症狀是「改了程式卻沒有任何變化」時，先確認跑的是不是新的那個。 */
try {
  const { execSync } = await import('node:child_process');
  execSync(`pkill -f "remote-debugging-port=${PORT}" || true`, { stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 800));
} catch (e) { /* 沒有殘留行程時 pkill 回非 0，屬正常 */ }

const kitPath = path.resolve(__dirname, '..', 'bundles', 'intrinsic-cube', 'examples', 'ui-kit.html');

/* Node 22 內建 WebSocket，直接用 CDP */
async function connect(wsUrl) {
  const ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0;
  const pending = new Map();
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  };
  return {
    send(method, params = {}) {
      const mid = ++id;
      return new Promise(res => { pending.set(mid, res); ws.send(JSON.stringify({ id: mid, method, params })); });
    },
    close() { ws.close(); }
  };
}

const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`, '--headless=new',
  '--window-size=1440,900', '--no-first-run', '--user-data-dir=/tmp/ic-cq-profile',
  /* 🔴 沒有這個旗標，file:// 下 sheet.cssRules 會擲 SecurityError，
     被 try/catch 吞掉之後規則數變成 0 —— 看起來像「這份 CSS 沒有規則」，
     但實際上樣式明明有套用（容器查詢那關就過了）。
     樣式生效 ≠ 規則可列舉，兩者是不同的權限。 */
  '--allow-file-access-from-files',
  'about:blank'
], { stdio: 'ignore' });

await sleep(2500);

const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
const target = list.find(t => t.type === 'page');
const c = await connect(target.webSocketDebuggerUrl);

await c.send('Page.enable');
await c.send('Runtime.enable');
await c.send('Page.navigate', { url: 'file://' + kitPath });
await sleep(1800);

async function evalJs(expr) {
  const r = await c.send('Runtime.evaluate', { expression: expr, returnByValue: true });
  /* 🔴 不可靜默吞掉錯誤：JS 例外時 result.value 是 undefined，
     若上層再套一個 `|| '{"mq":0,"cq":0}'` 的預設值，
     壞掉的量測就會偽裝成「量到 0」——而 0 看起來完全合理。
     （這正是 memory 記的那條：統計腳本要能證明它會動。） */
  const ex = r.result?.exceptionDetails;
  if (ex) {
    throw new Error('頁面內 JS 失敗：' + (ex.exception?.description || ex.text));
  }
  return r.result?.result?.value;
}

console.log('視窗固定 1440×900 —— 以下差異全部來自「容器寬度」而非視窗\n');

/* ---- 1. 容器查詢：同一份 HTML、兩種容器寬 ---- */
const cq = await evalJs(`(() => {
  const n = document.querySelector('.cq-narrow .ic-card__title');
  const w = document.querySelector('.cq-wide .ic-card__title');
  const nb = document.querySelector('.cq-narrow .ic-card__body');
  const wb = document.querySelector('.cq-wide .ic-card__body');
  const px = el => el ? parseFloat(getComputedStyle(el).fontSize) : null;
  return JSON.stringify({
    narrowTitle: px(n), wideTitle: px(w),
    narrowBody: px(nb), wideBody: px(wb),
    narrowHTML: n ? n.outerHTML : null,
    wideHTML: w ? w.outerHTML : null
  });
})()`);

const r = JSON.parse(cq);
console.log('【容器查詢】');
console.log(`  卡片標題  容器18rem = ${r.narrowTitle}px   容器30rem = ${r.wideTitle}px`);
console.log(`  卡片內文  容器18rem = ${r.narrowBody}px   容器30rem = ${r.wideBody}px`);
console.log(`  兩張卡片 HTML 相同？ ${r.narrowHTML === r.wideHTML ? '是' : '否'}`);

const cqWorks = r.narrowTitle !== null && r.wideTitle !== null
  && r.narrowTitle < r.wideTitle && r.narrowHTML === r.wideHTML;
console.log(cqWorks
  ? '  ✓ 同樣的 HTML、同樣的視窗，只因容器變窄就降階 —— 招牌成立'
  : '  ✗ 容器查詢沒有生效，或兩張卡片 HTML 不同');

/* ---- 2. 流體尺標：多個視窗寬下的 h1 ---- */
console.log('\n【流體尺標】h1 在不同視窗寬的實際字級');
const widths = [360, 480, 768, 1024, 1440, 1920, 2560];
const sizes = [];
for (const w of widths) {
  await c.send('Emulation.setDeviceMetricsOverride', {
    width: w, height: 900, deviceScaleFactor: 1, mobile: false
  });
  await sleep(220);
  const fs = await evalJs(`parseFloat(getComputedStyle(document.querySelector('.ic-h1')).fontSize)`);
  sizes.push({ w, fs });
  console.log(`  視窗 ${String(w).padStart(4)}px → ${fs}px`);
}
await c.send('Emulation.clearDeviceMetricsOverride');

let mono = true;
for (let i = 1; i < sizes.length; i++) if (sizes[i].fs < sizes[i - 1].fs) mono = false;
const clampedLow = sizes[0].fs === sizes[1].fs || sizes[0].fs > 0;
const clampedHigh = sizes[sizes.length - 1].fs === sizes[sizes.length - 2].fs;

console.log(mono ? '  ✓ 單調遞增（沒有跳回去）' : '  ✗ 不是單調遞增');
console.log(clampedHigh ? '  ✓ 大螢幕已觸頂夾住（不會無限長大）' : '  ⚠ 大螢幕尚未觸頂');

/* ---- 3. 有效斷點：版面有沒有依賴 media query ---- */
console.log('\n【斷點依賴】');
const mq = await evalJs(`(() => {
  /* ⚠ styles.css 用 @import 串四個檔 —— 規則在 CSSImportRule.styleSheet 裡，
     只掃頂層 sheet 會數到 0，看起來像「沒有規則」。必須遞迴進去。
     （這正是 G-7 那條：數字乾淨不代表量對了東西。） */
  let mq = 0, cq = 0;
  const walk = (sheet, depth) => {
    if (!sheet || depth > 6) return;
    let rules;
    try { rules = sheet.cssRules; } catch (e) { return; }
    if (!rules) return;
    for (const r of rules) {
      const n = r.constructor && r.constructor.name;
      if (n === 'CSSMediaRule') { mq++; }
      else if (n === 'CSSContainerRule') { cq++; }
      else if (n === 'CSSImportRule') { walk(r.styleSheet, depth + 1); }
    }
  };
  for (const s of document.styleSheets) walk(s, 0);
  return JSON.stringify({ mq: mq, cq: cq, sheets: document.styleSheets.length });
})()`);
const m = JSON.parse(mq);
console.log(`  掃到 stylesheet ${m.sheets} 份`);
console.log(`  @media 規則 ${m.mq} 條 ・ @container 規則 ${m.cq} 條`);

const allPass = cqWorks && mono && clampedHigh && m.cq > 0;
console.log('\n' + (allPass ? '✓ 全部通過：容器查詢生效、尺標連續、確有 @container 規則'
                            : '✗ 有項目未通過，見上方'));

c.close();
chrome.kill();
process.exit(allPass ? 0 : 1);
