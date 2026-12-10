/**
 * _kb-contrast-probe.mjs — 獨立驗「audit-render 為什麼漏報 kelly-block 的低對比」
 *
 * 背景（2026-09-10）：kelly-block 的 :root 區塊變數預設值誤設為黑區塊值
 * （--kb-text-color: #E2E2E2），導致所有沒包在 [data-scheme] 裡的元件
 * 在白色頁面底上變成灰白字（對比約 1.28）。截圖一看就知道，
 * 但 audit-render 回報 lowContrast: none。
 *
 * 這支只讀不寫，把每個含文字的節點連同它「落在哪一關」一起印出來。
 */
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = ms => new Promise(r => setTimeout(r, ms));

const file = process.argv[2]
  || path.resolve(__dirname, '..', 'bundles/kelly-block/examples/ui-kit.html');

const EXPR = `
(() => {
  // ⚠ 這段是模板字串，會被序列化後丟進瀏覽器 —— 裡面絕對不要用正則
  //   （反斜線會被 Node 吃掉一層，pitfall #7）。改用字串操作。
  const parseWithAlpha = c => {
    const s = String(c == null ? '' : c).trim();
    if (!s || s === 'none') return null;
    const low = s.toLowerCase();
    if (low === 'transparent') return { rgb: [0,0,0], a: 0 };
    const open = s.indexOf('(');
    const close = s.indexOf(')');
    if (open > 0 && close > open) {
      const nums = s.slice(open + 1, close)
        .split(/[\\s,\\/]+/).filter(Boolean).map(Number);
      if (nums.length >= 3 && nums.slice(0,3).every(v => !Number.isNaN(v)))
        return { rgb: nums.slice(0,3), a: nums.length >= 4 && !Number.isNaN(nums[3]) ? nums[3] : 1 };
    }
    return null;
  };
  const lum = c => {
    const s = c.map(v => { v /= 255; return v <= .03928 ? v/12.92 : Math.pow((v+.055)/1.055, 2.4); });
    return .2126*s[0] + .7152*s[1] + .0722*s[2];
  };
  const blend = (f, b, a) => f.map((v,i) => Math.round(v*a + b[i]*(1-a)));
  const ratio = (a,b) => { const la=lum(a), lb=lum(b); return (Math.max(la,lb)+.05)/(Math.min(la,lb)+.05); };
  const effBg = el => {
    let n = el; const stack = [];
    while (n && n !== document.documentElement) {
      const cs = getComputedStyle(n);
      if (cs.backgroundImage && cs.backgroundImage !== 'none') return null;
      const p = parseWithAlpha(cs.backgroundColor);
      if (p && p.a > 0) {
        if (p.a >= 1) {
          let base = p.rgb;
          for (let i = stack.length-1; i >= 0; i--) base = blend(stack[i].rgb, base, stack[i].a);
          return base;
        }
        stack.push(p);
      }
      n = n.parentElement;
    }
    let base = [255,255,255];
    for (let i = stack.length-1; i >= 0; i--) base = blend(stack[i].rgb, base, stack[i].a);
    return base;
  };

  const gates = { noChildNodes:0, noDirectText:0, tooSmall:0, hidden:0, ariaHidden:0,
                  badFg:0, disabled:0, gradientBg:0, pass:0 };
  const bad = [];

  document.querySelectorAll('body *').forEach(el => {
    if (!el.childNodes.length) { gates.noChildNodes++; return; }
    const hasText = Array.from(el.childNodes).some(n => n.nodeType === 3 && n.textContent.trim());
    if (!hasText) { gates.noDirectText++; return; }
    const r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) { gates.tooSmall++; return; }
    const s = getComputedStyle(el);
    if (s.visibility === 'hidden' || s.opacity === '0') { gates.hidden++; return; }
    if (el.getAttribute('aria-hidden') === 'true' || el.closest('[aria-hidden="true"]')) { gates.ariaHidden++; return; }
    const fgp = parseWithAlpha(s.color);
    if (!fgp) { gates.badFg++; return; }
    const disabled = el.disabled === true || el.getAttribute('disabled') !== null
      || el.getAttribute('aria-disabled') === 'true'
      || el.closest('[disabled],[aria-disabled="true"]') !== null;
    if (disabled) { gates.disabled++; return; }
    const bgc = effBg(el);
    if (!bgc) { gates.gradientBg++; return; }
    gates.pass++;
    const fg = fgp.a < 1 ? blend(fgp.rgb, bgc, fgp.a) : fgp.rgb;
    const c = ratio(fg, bgc);
    const size = parseFloat(s.fontSize);
    const large = size >= 24 || (size >= 18.66 && +s.fontWeight >= 700);
    const need = large ? 3 : 4.5;
    if (c < need) bad.push({ tag: el.tagName + '.' + String(el.className||'').slice(0,30),
      text: (el.innerText||'').trim().slice(0,24), color: s.color,
      bg: 'rgb(' + bgc.join(',') + ')', ratio: +c.toFixed(2), need, size });
  });

  // 額外：直接量幾個代表元件的實際色值（不管有沒有直接文字節點）
  const spot = [];
  ['.kb-btn', '.kb-btn .kb-btn__text', '.kb-tag', '.kb-field__input', '.kb-field__label']
    .forEach(sel => {
      const el = document.querySelector(sel);
      if (!el) { spot.push({ sel, missing: true }); return; }
      const s = getComputedStyle(el);
      const bgc = effBg(el) || [255,255,255];
      const fgp = parseWithAlpha(s.color);
      if (!fgp) { spot.push({ sel, unparsableColor: s.color }); return; }
      const fg = fgp.a < 1 ? blend(fgp.rgb, bgc, fgp.a) : fgp.rgb;
      spot.push({ sel, color: s.color, bg: 'rgb(' + bgc.join(',') + ')',
        ratio: +ratio(fg, bgc).toFixed(2), fontSize: s.fontSize,
        directText: Array.from(el.childNodes).some(n => n.nodeType === 3 && n.textContent.trim()) });
    });

  return JSON.stringify({ gates, badCount: bad.length, bad: bad.slice(0, 20), spot }, null, 1);
})()
`;

const port = 9411 + Math.floor(Math.random() * 80);
const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-sandbox',
  `--remote-debugging-port=${port}`,
  `--user-data-dir=/tmp/kbprobe-${port}`,
  '--no-first-run', '--disable-extensions',
  '--allow-file-access-from-files',
  '--blink-settings=preferredColorScheme=1',
  '--window-size=1280,2000', 'about:blank',
], { stdio: 'ignore' });

await sleep(2500);
const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const target = list.find(t => t.type === 'page');
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise(r => ws.addEventListener('open', r));

let id = 0;
const pending = new Map();
ws.addEventListener('message', ev => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
});
const send = (method, params) => new Promise(res => {
  const i = ++id;
  pending.set(i, res);
  ws.send(JSON.stringify({ id: i, method, params }));
});

await send('Page.enable');
await send('Runtime.enable');
await send('Page.navigate', { url: 'file://' + path.resolve(file) });
await sleep(3500);
const r = await send('Runtime.evaluate', { expression: EXPR, returnByValue: true });
console.log(r.result?.result?.value || JSON.stringify(r));

ws.close();
chrome.kill();
process.exit(0);
