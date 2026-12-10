/**
 * _neu-probe.mjs — 量 themesberg-neumorphism 的陰影配方
 *
 * Neumorphism 的識別度不在顏色（整站單一底色 #E6E7EE），
 * 而在**雙向陰影**：亮面往左上、暗面往右下，凸起與凹陷靠
 * inset 切換。這些值 capture 的 colors 統計完全表達不了。
 *
 * ⚠ supaste 的教訓：不要拿統計數字腦補畫面，直接量。
 *
 * 量的是凍結版 page.html。
 */
import { spawn } from 'node:child_process';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const PORT = 9560 + Math.floor(Math.random() * 60);

const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`, '--headless=new', '--disable-gpu',
  '--no-first-run', '--allow-file-access-from-files',
  `--user-data-dir=/tmp/neu-${PORT}`, 'about:blank',
], { stdio: 'ignore' });
await sleep(2000);

const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
const sock = new WebSocket(list.find(t => t.type === 'page').webSocketDebuggerUrl);
await new Promise(r => sock.addEventListener('open', r));
let id = 0; const pending = new Map();
sock.addEventListener('message', e => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
});
const send = (method, params = {}) => new Promise(res => {
  const myId = ++id; pending.set(myId, res);
  sock.send(JSON.stringify({ id: myId, method, params }));
});
const evalJs = async (expr) => {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
  return r.result?.result?.value;
};

await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride',
  { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate',
  { url: 'file://~/AIAgent/design-library/captures/themesberg-neumorphism/page.html' });
await sleep(3000);

/* 🔴 這站的 page.html 用外部 CSS（./css/neumorphism.css），
   但 capture 只存合併後的 styles.css，沒存 css/ 目錄
   → 離線開啟時 <link> 全斷，整頁沒有任何樣式，探針量到全空。
   （supaste 能直接量是因為它有 9 個 inline <style>。）
   所以要手動把 styles.css 注入進去。
   ⚠ 第一版沒注入就跑，三個區段全空 —— 當時先懷疑量測而不是頁面，
      才沒把「這站沒有陰影」寫進 DESIGN.md。 */
const cssText = (await import('node:fs')).readFileSync(
  '~/AIAgent/design-library/captures/themesberg-neumorphism/styles.css', 'utf-8');
await send('Runtime.evaluate', {
  expression: `(() => {
    const st = document.createElement('style');
    st.textContent = ${JSON.stringify(cssText)};
    document.head.appendChild(st);
    return document.styleSheets.length;
  })()`,
  returnByValue: true,
});
await sleep(1500);

const out = await evalJs(`
(() => {
  const shadows = new Map();     // 陰影值 → { count, samples }
  const radii = new Map();
  const byComp = {};             // 元件類型 → 代表陰影

  const kindOf = (el) => {
    const t = el.tagName.toLowerCase();
    const c = String(el.className || '');
    if (t === 'button' || /\\bbtn\\b/.test(c)) return 'button';
    if (/\\bcard\\b/.test(c)) return 'card';
    if (t === 'input' || t === 'textarea' || /form-control/.test(c)) return 'input';
    if (/\\bnav|navbar\\b/.test(c)) return 'nav';
    if (/badge|chip/.test(c)) return 'badge';
    if (/modal|dialog/.test(c)) return 'dialog';
    return null;
  };

  for (const el of document.querySelectorAll('body *')) {
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    if (r.width < 8 || r.height < 8) continue;

    if (s.boxShadow && s.boxShadow !== 'none') {
      const v = s.boxShadow;
      if (!shadows.has(v)) shadows.set(v, { count: 0, inset: v.includes('inset'), sample: '' });
      const rec = shadows.get(v);
      rec.count++;
      if (!rec.sample) rec.sample = el.tagName.toLowerCase() +
        (String(el.className).trim() ? '.' + String(el.className).trim().split(/\\s+/).slice(0,2).join('.') : '');

      const k = kindOf(el);
      if (k && !byComp[k]) byComp[k] = { shadow: v, radius: s.borderRadius,
        bg: s.backgroundColor, color: s.color, padding: s.padding,
        fontSize: s.fontSize, fontWeight: s.fontWeight };
    }
    const br = s.borderRadius;
    if (br && br !== '0px') radii.set(br, (radii.get(br) || 0) + 1);
  }

  return JSON.stringify({
    shadows: [...shadows.entries()].sort((a,b) => b[1].count - a[1].count).slice(0, 8)
      .map(([v, m]) => ({ v, ...m })),
    radii: [...radii.entries()].sort((a,b) => b[1] - a[1]).slice(0, 8),
    byComp,
  });
})()
`);

const d = JSON.parse(out || '{}');
console.log('=== 陰影配方（依出現次數）===');
for (const s of d.shadows || []) {
  console.log(`  ${s.inset ? '[inset]' : '[凸起 ]'} ×${String(s.count).padEnd(4)} ${s.sample}`);
  console.log(`           ${s.v}`);
}
console.log('\n=== 圓角分佈 ===');
for (const [v, n] of d.radii || []) console.log(`  ${v.padEnd(18)} ×${n}`);
console.log('\n=== 各元件代表值 ===');
for (const [k, v] of Object.entries(d.byComp || {})) {
  console.log(`  ${k}`);
  console.log(`    bg=${v.bg}  color=${v.color}  r=${v.radius}  p=${v.padding}  ${v.fontSize}/${v.fontWeight}`);
  console.log(`    shadow: ${v.shadow}`);
}

sock.close(); chrome.kill();
