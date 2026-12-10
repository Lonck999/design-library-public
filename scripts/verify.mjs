#!/usr/bin/env node
/**
 * verify.mjs — Design Library 驗證器（agent 3）
 *
 * 目的：回答「這份 DESIGN.md 還原得出原本的樣子嗎？」
 *
 * 做法：
 *   1. 讀 systems/<slug>/DESIGN.md 的 YAML token
 *   2. 用這些 token 生一頁標準探針頁（probe.html）——固定版面，只有樣式來自 token
 *   3. 用 CDP 量測探針頁的實際 computed style
 *   4. 跟原始 captures/<slug>/computed.json 做「數字差異報告」
 *   5. 輸出 report.json + report.md，並截圖 probe.png 供目視對照
 *
 * 比對項目與容差：
 *   色彩   — CIEDE2000 色差（ΔE < 2 視為肉眼難辨、< 5 可接受）
 *   字級   — 百分比差異
 *   行高   — 比值差異
 *   間距   — 是否落在原尺標內
 *   圓角   — 完全比對（圓角是風格特徵，差一點就變味）
 *
 * 用法：
 *   node verify.mjs <slug>
 *   node verify.mjs --all
 */

import { spawn } from 'node:child_process';
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { parseColor as parseColorShared } from './_color.mjs';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CAPTURES = path.join(ROOT, 'captures');
const SYSTEMS = path.join(ROOT, 'systems');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9800 + Math.floor(Math.random() * 300);
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* ============================================================
   極簡 YAML front matter 解析（只需處理 DESIGN.md 的子集）
   ============================================================ */
function parseFrontMatter(md) {
  const m = md.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) throw new Error('找不到 YAML front matter');
  const lines = m[1].split(/\r?\n/);
  const root = {};
  const stack = [{ indent: -1, node: root }];

  for (const raw of lines) {
    if (!raw.trim() || /^\s*#/.test(raw)) continue;
    const indent = raw.match(/^\s*/)[0].length;
    const line = raw.trim();
    const kv = line.match(/^([\w.-]+):\s*(.*)$/);
    if (!kv) continue;
    const [, key, rawVal] = kv;

    while (stack.length > 1 && indent <= stack[stack.length - 1].indent) stack.pop();
    const parent = stack[stack.length - 1].node;

    if (rawVal === '') {
      const child = {};
      parent[key] = child;
      stack.push({ indent, node: child });
    } else {
      let v = rawVal.trim();
      /* 🔴 YAML 行內流式寫法 `key: { a: "1", b: 2 }`（2026-09-09）。

         舊版把整段 `{...}` 當成**字串值**存起來，於是下游的
         `typeof t !== 'object'` 檢查會把它整個跳過 ——
         探針頁一個 [data-typo] 都不產生，排版檢查跑 0 項，
         而報告只印「排版：n/a」，看起來像「這站沒有排版可驗」。

         🔴 實測受害：codedex / innocent-drinks / kinfolk / longreads /
            oatly 五站各 7 行，**35 個排版階層從來沒被驗證過**，
            而且每次跑都印綠燈。

         ⚠ 這是「把壞的報成好的」最徹底的一種：不是算錯數字，
           是整個檢查沒有執行，卻沒有任何訊號。 */
      if (v.startsWith('{') && v.endsWith('}')) {
        const inner = v.slice(1, -1);
        const obj = {};
        /* 不能直接 split(',') —— 值裡可能有逗號（如 font stack
           "Inter, system-ui"）。只在「不在引號內」時切。 */
        const parts = [];
        let buf = '', quote = null;
        for (const ch of inner) {
          if (quote) {
            if (ch === quote) quote = null;
            buf += ch;
          } else if (ch === '"' || ch === "'") {
            quote = ch; buf += ch;
          } else if (ch === ',') {
            parts.push(buf); buf = '';
          } else buf += ch;
        }
        if (buf.trim()) parts.push(buf);

        let ok = parts.length > 0;
        for (const part of parts) {
          const p = part.trim();
          const ci = p.indexOf(':');
          if (ci < 1) { ok = false; break; }
          const ik = p.slice(0, ci).trim();
          let iv = p.slice(ci + 1).trim();
          if ((iv.startsWith('"') && iv.endsWith('"')) ||
              (iv.startsWith("'") && iv.endsWith("'"))) iv = iv.slice(1, -1);
          if (!/^[\w.-]+$/.test(ik)) { ok = false; break; }
          obj[ik] = iv;
        }
        /* 解析不出合法的 key: value 就退回原字串 ——
           寧可維持舊行為，也不要生出一個半殘的物件。 */
        parent[key] = ok ? obj : v;
        continue;
      }
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
        v = v.slice(1, -1);
      }
      parent[key] = v;
    }
  }
  return root;
}

/* 解析 {colors.primary} 這種 token 參照 */
function resolveRefs(obj, root, depth = 0) {
  if (depth > 8) return obj;
  if (typeof obj === 'string') {
    const m = obj.match(/^\{([\w.-]+)\}$/);
    if (!m) return obj;
    const val = m[1].split('.').reduce((o, k) => (o == null ? o : o[k]), root);
    return val === undefined ? obj : resolveRefs(val, root, depth + 1);
  }
  if (obj && typeof obj === 'object') {
    const out = Array.isArray(obj) ? [] : {};
    for (const [k, v] of Object.entries(obj)) out[k] = resolveRefs(v, root, depth + 1);
    return out;
  }
  return obj;
}

/* ============================================================
   色彩：hex → Lab → CIEDE2000
   ============================================================ */
function hexToRgb(hex) {
  if (!hex || typeof hex !== 'string') return null;
  let h = hex.trim().replace(/^#/, '');
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  if (!/^[0-9a-f]{6}$/i.test(h)) return null;
  return { r: parseInt(h.slice(0,2),16), g: parseInt(h.slice(2,4),16), b: parseInt(h.slice(4,6),16) };
}
/* 🔴 色彩解析改用共用模組（2026-09-09）。

   原本這裡是自己寫的一份，只支援 rgb() 與 hex，於是
   neobrutalism / supabase 的 oklch()、piccalilli 的 color(display-p3 …)
   全部解析失敗 → 色彩檢查回報 grade: n/a、ΔE: null，
   而 extract.mjs 對同樣的值解得出來 —— **同一個站在兩支工具裡結果不同**。

   ⚠ 這是 G-33 的形狀：同一件事有兩個入口，改了一個忘了另一個。
     今天在 extract.mjs 補 display-p3 時就該一起處理，當時沒查 verify 有沒有同款。
   色彩語法只會越來越多（CSS Color 4/5），改成單一入口 scripts/_color.mjs。 */
function parseCssColor(str) {
  return parseColorShared(str);
}
function rgbToLab({ r, g, b }) {
  const f = v => { v/=255; return v <= 0.04045 ? v/12.92 : Math.pow((v+0.055)/1.055, 2.4); };
  const R=f(r), G=f(g), B=f(b);
  const X = (0.4124*R + 0.3576*G + 0.1805*B) / 0.95047;
  const Y = (0.2126*R + 0.7152*G + 0.0722*B) / 1.0;
  const Z = (0.0193*R + 0.1192*G + 0.9505*B) / 1.08883;
  const t = v => v > 0.008856 ? Math.cbrt(v) : (7.787*v + 16/116);
  const fx=t(X), fy=t(Y), fz=t(Z);
  return { L: 116*fy - 16, a: 500*(fx-fy), b: 200*(fy-fz) };
}
/* CIEDE2000 —— 比單純的歐氏距離更貼近人眼感知 */
function deltaE(c1, c2) {
  if (!c1 || !c2) return null;
  const l1 = rgbToLab(c1), l2 = rgbToLab(c2);
  const kL=1, kC=1, kH=1;
  const C1 = Math.hypot(l1.a, l1.b), C2 = Math.hypot(l2.a, l2.b);
  const Cb = (C1 + C2) / 2;
  const G = 0.5 * (1 - Math.sqrt(Math.pow(Cb,7) / (Math.pow(Cb,7) + Math.pow(25,7))));
  const a1p = (1+G)*l1.a, a2p = (1+G)*l2.a;
  const C1p = Math.hypot(a1p, l1.b), C2p = Math.hypot(a2p, l2.b);
  const h1p = (Math.atan2(l1.b, a1p) * 180/Math.PI + 360) % 360;
  const h2p = (Math.atan2(l2.b, a2p) * 180/Math.PI + 360) % 360;
  const dLp = l2.L - l1.L, dCp = C2p - C1p;
  let dhp = 0;
  if (C1p*C2p !== 0) {
    dhp = h2p - h1p;
    if (dhp > 180) dhp -= 360; else if (dhp < -180) dhp += 360;
  }
  const dHp = 2 * Math.sqrt(C1p*C2p) * Math.sin(dhp*Math.PI/360);
  const Lbp = (l1.L + l2.L)/2, Cbp = (C1p + C2p)/2;
  let hbp = h1p + h2p;
  if (C1p*C2p !== 0) {
    if (Math.abs(h1p-h2p) > 180) hbp += (hbp < 360 ? 360 : -360);
    hbp /= 2;
  }
  const T = 1 - 0.17*Math.cos((hbp-30)*Math.PI/180) + 0.24*Math.cos(2*hbp*Math.PI/180)
              + 0.32*Math.cos((3*hbp+6)*Math.PI/180) - 0.20*Math.cos((4*hbp-63)*Math.PI/180);
  const dTh = 30 * Math.exp(-Math.pow((hbp-275)/25, 2));
  const Rc = 2 * Math.sqrt(Math.pow(Cbp,7)/(Math.pow(Cbp,7)+Math.pow(25,7)));
  const Sl = 1 + (0.015*Math.pow(Lbp-50,2))/Math.sqrt(20+Math.pow(Lbp-50,2));
  const Sc = 1 + 0.045*Cbp, Sh = 1 + 0.015*Cbp*T;
  const Rt = -Math.sin(2*dTh*Math.PI/180) * Rc;
  return +Math.sqrt(
    Math.pow(dLp/(kL*Sl),2) + Math.pow(dCp/(kC*Sc),2) + Math.pow(dHp/(kH*Sh),2)
    + Rt*(dCp/(kC*Sc))*(dHp/(kH*Sh))
  ).toFixed(2);
}

/* ============================================================
   探針頁：固定版面，樣式全部來自 token
   若 token 完整，這頁應該長得像原站的「零件展示板」
   ============================================================ */
function buildProbe(fm, signatureCss = '') {
  const r = k => resolveRefs(fm[k] || {}, fm);
  const colors = r('colors');
  const rawTypo = r('typography');
  const rounded = r('rounded'), spacing = r('spacing'), comps = r('components');

  /* ⚠ typography 有兩種結構：
       扁平  typography: { body: {size, lineHeight}, h1: {...} }
       巢狀  typography: { fontFamilies: {...}, scale: { body: {...}, h1: {...} } }
     只讀第一層的話，巢狀寫法的字級全部讀不到，探針頁會用瀏覽器預設 16px，
     於是每個字級都報「差 6.7%」—— kinfolk 就是這樣被誤判的。
     把 scale 的內容攤平上來，並補上 fontFamilies 的對應。 */
  const typo = { ...rawTypo };
  if (rawTypo.scale && typeof rawTypo.scale === 'object') {
    for (const [name, t] of Object.entries(rawTypo.scale)) {
      if (t && typeof t === 'object') typo[name] = { ...t };
    }
    delete typo.scale;
  }
  const fams = rawTypo.fontFamilies;
  if (fams && typeof fams === 'object') {
    /* 依語意把字族塞進對應的字級：標題用 display，內文用 body */
    for (const [name, t] of Object.entries(typo)) {
      if (!t || typeof t !== 'object' || t.fontFamily) continue;
      if (/^(display|h[1-4]|title|heading)$/i.test(name) && fams.display) t.fontFamily = fams.display;
      else if (/^(mono|code)$/i.test(name) && fams.mono) t.fontFamily = fams.mono;
      else if (fams.body) t.fontFamily = fams.body;
    }
    delete typo.fontFamilies;
  }
  /* size → fontSize 別名（DESIGN.md schema 用 size） */
  for (const t of Object.values(typo)) {
    if (t && typeof t === 'object') {
      if (t.size && !t.fontSize) t.fontSize = t.size;
      if (t.weight && !t.fontWeight) t.fontWeight = t.weight;
    }
  }

  const cssVars = [
    ...Object.entries(colors).map(([k,v]) => `  --color-${k}: ${v};`),
    ...Object.entries(rounded).map(([k,v]) => `  --rounded-${k}: ${v};`),
    ...Object.entries(spacing).map(([k,v]) => `  --space-${k}: ${v};`)
  ].join('\n');

  const typoCss = Object.entries(typo).map(([name, t]) => {
    if (!t || typeof t !== 'object') return '';
    const d = [];
    if (t.fontFamily) d.push(`font-family: "${t.fontFamily}", system-ui, sans-serif`);
    if (t.fontSize) d.push(`font-size: ${t.fontSize}`);
    if (t.fontWeight) d.push(`font-weight: ${t.fontWeight}`);
    if (t.lineHeight) d.push(`line-height: ${t.lineHeight}`);
    if (t.letterSpacing) d.push(`letter-spacing: ${t.letterSpacing}`);
    return `[data-typo="${name}"] { ${d.join('; ')}; }`;
  }).join('\n');

  const compCss = Object.entries(comps).map(([name, c]) => {
    if (!c || typeof c !== 'object') return '';
    const d = [];
    if (c.backgroundColor) d.push(`background-color: ${c.backgroundColor}`);
    if (c.textColor) d.push(`color: ${c.textColor}`);
    if (c.rounded) d.push(`border-radius: ${c.rounded}`);
    if (c.padding) d.push(`padding: ${c.padding}`);
    if (c.height) d.push(`height: ${c.height}`);
    if (c.width) d.push(`width: ${c.width}`);
    if (c.typography && typeof c.typography === 'object') {
      if (c.typography.fontSize) d.push(`font-size: ${c.typography.fontSize}`);
      if (c.typography.fontFamily) d.push(`font-family: "${c.typography.fontFamily}", system-ui, sans-serif`);
      if (c.typography.fontWeight) d.push(`font-weight: ${c.typography.fontWeight}`);
    }
    return `[data-comp="${name}"] { ${d.join('; ')}; }`;
  }).join('\n');

  const pageBg = colors.background || colors.neutral || colors.surface || '#ffffff';
  /* ⚠ 文字色的 key 有三種寫法：DESIGN.md 標準 schema 用 `text`，
     早期幾份手寫成 `ink`，另有一份用 CSS 慣例的 `foreground`。
     漏掉任何一種都會 fallback 到 primary（主色），
     於是「頁面文字色」永遠報 ΔE 爆表 —— longreads 曾被判成 #CC0000，
     monkeytype 曾被判成 #E2B714（2026-09-09，它用的是 foreground）。

     🔴 fallback 到 primary 本身就是錯的設計：拿**強調色**當**內文色**
     在任何設計系統裡都不成立。但直接拿掉會讓缺 key 的站變成黑字白底，
     同樣是編造。所以改成：仍然 fallback，但**留下明確訊號**，
     讓報告看得出「這個數字不可信」而不是「這個 bundle 做錯了」。 */
  const inkKey = ['text', 'ink', 'foreground', 'textMuted']
    .find(k => colors[k]);
  const pageInk = inkKey ? colors[inkKey] : (colors.primary || '#000000');
  const inkFellBack = !inkKey;
  const bodyTypo = typo['body-md'] || typo.body || {};

  const typoRows = Object.keys(typo).map(n =>
    `<div class="row"><span class="label">${n}</span><span data-typo="${n}">The quick brown fox 中文範例 123</span></div>`
  ).join('\n');
  const compRows = Object.keys(comps).map(n =>
    `<div class="row"><span class="label">${n}</span><span data-comp="${n}" class="chip">${n}</span></div>`
  ).join('\n');
  const swatches = Object.entries(colors).map(([k,v]) =>
    `<div class="sw"><i style="background:${v}"></i><b>${k}</b><code>${v}</code></div>`
  ).join('\n');

  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>probe</title>
<meta name="probe-ink-fellback" content="${inkFellBack ? '1' : '0'}">
<meta name="probe-ink-key" content="${inkKey || 'primary(fallback)'}"><style>
:root {
${cssVars}
}
* { box-sizing: border-box; }
body {
  margin: 0; padding: 32px;
  background: ${pageBg};
  color: ${pageInk};
  font-family: "${bodyTypo.fontFamily || 'system-ui'}", system-ui, sans-serif;
  font-size: ${bodyTypo.fontSize || '16px'};
  line-height: ${bodyTypo.lineHeight || 1.5};
}
h2 { font-size: 13px; text-transform: uppercase; opacity: .55; margin: 28px 0 10px; letter-spacing: .08em; }
.row { display: flex; align-items: center; gap: 14px; margin-bottom: 10px; }
.label { width: 130px; font-size: 11px; opacity: .5; flex: none; font-family: ui-monospace, monospace; }
.chip { display: inline-flex; align-items: center; justify-content: center; min-width: 116px; min-height: 34px; }
.sw { display: inline-flex; flex-direction: column; gap: 4px; margin: 0 14px 14px 0; font-size: 10px; }
.sw i { width: 76px; height: 46px; display: block; border: 1px solid rgba(128,128,128,.45); }
.sw code { opacity: .6; }
#swatches { display: flex; flex-wrap: wrap; }
${typoCss}
${compCss}

/* ===== 特徵 CSS（由 DESIGN.md body 的 css 區塊注入） =====
   這是雙層寫法的重點：token 只給顏色尺寸，風格識別度在這裡。
   選擇器對應：.panel→[data-comp=panel]、.btn→[data-comp=button] 等

   🔴 signature 區塊的固定槽位（G-83）：
     panel / btn / btn-primary / card / figure / input / dialogue / link

   'link' 這個槽位是 2026-09-12 補的，理由是**工具限制擋住了驗證路徑**（G-68）：
   atlas-thirtysix（retool）的漸層只用在連結底線
   （用 background-image 畫線，因為 background-size 可動畫、text-decoration 不行），
   而探針頁沒有連結槽位 → verify 永遠報「漸層有寫但沒生效」。

   ⚠ 當時有兩條路：把漸層硬塞進 .card 讓它變綠
   （＝為了通過測試而扭曲設計，G-67「讓工具給我想要的答案」），
   或補上缺的槽位。選後者。

   ⚠ 補之前查過：既有 35 個 bundle 沒有任何一份對 .link / [data-comp="link"]
   寫過 box-shadow / gradient / border，所以新槽位**不會把任何既有的紅燈變綠**
   （G-75：防護放錯順序會用錯的理由通過測試）。 */
${signatureCss}
</style></head><body>
<h2>Colors</h2><div id="swatches">${swatches}</div>
<h2>Typography</h2>${typoRows}
<h2>Components</h2>${compRows}
<h2>Signature（套用特徵 CSS）</h2>
<div class="row"><span class="label">panel</span><span class="panel chip" data-sig="panel" data-comp="panel">panel</span></div>
<div class="row"><span class="label">button</span><span class="btn chip" data-sig="btn" data-comp="button">button</span></div>
<div class="row"><span class="label">button-primary</span><span class="gds-button chip" data-sig="btn-primary" data-comp="button-primary">primary</span></div>
<div class="row"><span class="label">card</span><span class="card chip" data-sig="card" data-comp="card">card</span></div>
<div class="row"><span class="label">figure</span><span class="figure chip" data-sig="figure" data-comp="figure">figure</span></div>
<div class="row"><span class="label">input</span><span class="input chip" data-sig="input" data-comp="input">input</span></div>
<div class="row"><span class="label">dialogue</span><span class="dialogue chip" data-sig="dialogue" data-comp="dialogue">dialogue</span></div>
<div class="row"><span class="label">link</span><span class="link" data-sig="link" data-comp="link">link</span></div>
</body></html>`;
}

/* ============================================================
   CDP
   ============================================================ */
class CDP {
  constructor(){ this.id=0; this.pending=new Map(); }
  async launch() {
    this.profile = `/tmp/dl-verify-${Date.now()}`;
    this.proc = spawn(CHROME, [
      '--headless=new','--disable-gpu','--no-sandbox',
      `--remote-debugging-port=${PORT}`, `--user-data-dir=${this.profile}`,
      '--no-first-run','--disable-extensions','--disable-sync','--hide-scrollbars',
      '--allow-file-access-from-files','--window-size=1280,900','about:blank'
    ], { stdio:'ignore', detached:true });
    const t0 = Date.now(); let ver;
    while (Date.now()-t0 < 25000) {
      try { const r = await fetch(`http://127.0.0.1:${PORT}/json/version`); if (r.ok) { ver = await r.json(); break; } } catch {}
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
      const msg = { id: ++this.id, method, params };
      if (sessionId) msg.sessionId = sessionId;
      this.pending.set(msg.id, { res, rej });
      this.ws.send(JSON.stringify(msg));
      setTimeout(()=>{ if(this.pending.has(msg.id)){ this.pending.delete(msg.id); rej(new Error(method+' 逾時')); } }, 45000);
    });
  }
  async newPage() {
    const { targetId } = await this.send('Target.createTarget', { url:'about:blank' });
    const { sessionId } = await this.send('Target.attachToTarget', { targetId, flatten:true });
    await this.send('Page.enable', {}, sessionId);
    await this.send('Runtime.enable', {}, sessionId);
    return sessionId;
  }
  async eval(sid, expr) {
    const r = await this.send('Runtime.evaluate', { expression: expr, returnByValue:true, awaitPromise:true }, sid);
    if (r.exceptionDetails) throw new Error(String(r.exceptionDetails.exception?.description || '').slice(0,200));
    return r.result.value;
  }
  close(){ try{this.ws?.close();}catch{} try{process.kill(-this.proc.pid,'SIGKILL');}catch{ try{this.proc?.kill('SIGKILL');}catch{} } }
}

/* ============================================================
   比對
   ============================================================ */
function gradeDeltaE(dE) {
  if (dE == null) return { grade: 'n/a', ok: null };
  if (dE < 1)  return { grade: '完全一致', ok: true };
  if (dE < 2)  return { grade: '肉眼難辨', ok: true };
  if (dE < 5)  return { grade: '可接受', ok: true };
  if (dE < 10) return { grade: '明顯偏移', ok: false };
  return { grade: '完全不同', ok: false };
}

async function verify(cdp, slug) {
  const sysDir = path.join(SYSTEMS, slug);
  const designPath = path.join(sysDir, 'DESIGN.md');
  if (!existsSync(designPath)) throw new Error('沒有 DESIGN.md，請先由 agent 產出');

  const md = await readFile(designPath, 'utf8');
  const fm = parseFrontMatter(md);
  const orig = JSON.parse(await readFile(path.join(CAPTURES, slug, 'computed.json'), 'utf8'));

  /* 🔴 收藏策略 B（2026-09-09）：比對基準是**凍結的那份 capture**，
     不是原站現況。

     verify 的問句因此改變了：
       舊：「這份 bundle 符合現在的 xxx.com 嗎？」
       新：「這份 bundle 符合它自己那份 capture 嗎？」

     ⚠ 報告必須寫出基準日期，否則看的人會以為紅字代表「bundle 做錯了」，
       實際可能是原站在那之後改版（vercel 11 天就從淺色改成深色）。
     ⚠ 未凍結的 capture 要標出來 —— 它隨時可能被重抓覆蓋，
       比對結果的可重現性沒有保障。 */
  let baseline = { frozen: null, capturedAt: null, ageDays: null };
  try {
    const cm = JSON.parse(await readFile(path.join(CAPTURES, slug, 'meta.json'), 'utf8'));
    baseline.frozen = cm.frozen === true;
    baseline.capturedAt = cm.capturedAt || null;
    baseline.updateCount = (cm.updateLog || []).length;
    if (cm.capturedAt) {
      baseline.ageDays = Math.floor((Date.now() - Date.parse(cm.capturedAt)) / 86400000);
    }
  } catch { /* 沒有 meta.json：舊資料，留 null 讓報告顯示「未知」 */ }

  // 先抽出特徵 CSS，注入探針頁（過濾掉「不要做的事」示範區塊）
  const bodySection = md.split(/^---\s*$/m).slice(2).join('---');
  const allBlocks = [...bodySection.matchAll(/```css\n([\s\S]*?)```/g)].map(m => m[1]);
  const cssBlocks = allBlocks.filter(b => !/✗|不要做的事|會立刻讓它不像/.test(b));
  const allCss = allBlocks.join('\n');            // 覆蓋率檢查用全部
  const injectCss = cssBlocks.join('\n\n');       // 注入只用正面示範

  // 產生探針頁並量測
  const probeHtml = buildProbe(fm, injectCss);
  const probePath = path.join(sysDir, 'probe.html');
  await writeFile(probePath, probeHtml);

  const sid = await cdp.newPage();
  await cdp.send('Emulation.setDeviceMetricsOverride', { width:1280, height:900, deviceScaleFactor:1, mobile:false }, sid);
  await cdp.send('Page.navigate', { url: 'file://' + probePath }, sid);
  await sleep(1800);
  try { await cdp.eval(sid, 'document.fonts ? document.fonts.ready.then(()=>1) : 1'); } catch {}

  const measured = await cdp.eval(sid, `(() => {
    const out = { typo: {}, comps: {}, body: {} };
    /* 探針頁自報：文字色是不是 fallback 來的（見 buildProbe 的說明）。
       是的話下方的「頁面文字色」比對數字沒有意義。 */
    const mf = document.querySelector('meta[name="probe-ink-fellback"]');
    const mk = document.querySelector('meta[name="probe-ink-key"]');
    out.inkFellBack = mf ? mf.content === '1' : false;
    out.inkKey = mk ? mk.content : null;
    const b = getComputedStyle(document.body);
    out.body = { backgroundColor: b.backgroundColor, backgroundImage: b.backgroundImage, color: b.color, fontFamily: b.fontFamily, fontSize: b.fontSize };
    document.querySelectorAll('[data-typo]').forEach(el => {
      const s = getComputedStyle(el);
      out.typo[el.dataset.typo] = {
        fontSize: s.fontSize, fontWeight: s.fontWeight, lineHeight: s.lineHeight,
        fontFamily: s.fontFamily, letterSpacing: s.letterSpacing
      };
    });
    document.querySelectorAll('[data-comp]').forEach(el => {
      const s = getComputedStyle(el);
      out.comps[el.dataset.comp] = {
        backgroundColor: s.backgroundColor, color: s.color,
        borderRadius: s.borderTopLeftRadius,
        padding: s.paddingTop + ' ' + s.paddingRight + ' ' + s.paddingBottom + ' ' + s.paddingLeft
      };
    });
    document.querySelectorAll('[data-sig]').forEach(el => {
      const s = getComputedStyle(el);
      out.sig = out.sig || {};
      out.sig[el.dataset.sig] = {
        boxShadow: s.boxShadow, backgroundImage: s.backgroundImage.slice(0,200),
        border: s.borderTopWidth + ' ' + s.borderTopStyle + ' ' + s.borderTopColor,
        borderRadius: s.borderTopLeftRadius, transition: s.transition.slice(0,120)
      };
    });
    return out;
  })()`);

  const png = await cdp.send('Page.captureScreenshot', { format:'png', captureBeyondViewport:true,
    clip:{ x:0, y:0, width:1280, height: Math.min((await cdp.send('Page.getLayoutMetrics',{},sid)).cssContentSize.height, 4000), scale:1 } }, sid);
  await writeFile(path.join(sysDir, 'probe.png'), Buffer.from(png.data, 'base64'));

  /* ---------- 色彩比對 ---------- */
  const colorChecks = [];
  /* 底色要用 effectiveBackground —— body 可能是透明或被子層蓋住。
     glassmorphism 的 body 是白色，但整片漸層畫在第 4 層 div 上，
     拿 bodyBackground 比對會得到 ΔE=45 的假錯。
     漸層沒有單一色值，取各停駐點平均當代表色（與 extract.mjs 同一套邏輯）。 */
  /* 🔴 停駐點的 alpha 不能丟（2026-09-09）。

     oatly 的探針頁 body 疊了一層格線：
       linear-gradient(#00000012 1px, transparent 1px)
     `#00000012` 是 **7% 不透明度的黑**（alpha 0x12/255 ≈ 0.07），
     用來畫淡淡的格線。舊版只取 r/g/b、丟掉 a，於是它被當成**純黑**，
     整個頁面底色算成 #000000 → 對白底原站報 ΔE=100「完全不同」。

     ⚠ 這與五天前修好的「前景 alpha 沒合成」是**同一個形狀**，
       只是換到漸層停駐點上 —— 當時只修了文字色那條路徑。

     正確做法：把停駐點依 alpha 合成到底色上。
     底色未知時（base 為 null），略過低 alpha 的停駐點 ——
     一層 7% 的黑不足以代表「這個頁面的底色」。 */
  const gradientAvgRgb = (img, base = null) => {
    if (!img || img === 'none') return null;
    const stops = (img.match(/(rgba?\([^)]*\)|#[0-9a-f]{3,8})/gi) || [])
      .map(parseCssColor).filter(Boolean);
    if (!stops.length) return null;

    /* 有底色 → 逐點合成；沒底色 → 只採用夠不透明的停駐點 */
    const usable = base
      ? stops.map(p => {
          const a = p.a == null ? 1 : p.a;
          return {
            r: p.r * a + base.r * (1 - a),
            g: p.g * a + base.g * (1 - a),
            b: p.b * a + base.b * (1 - a)
          };
        })
      : stops.filter(p => (p.a == null ? 1 : p.a) >= 0.5);

    if (!usable.length) return base || null;
    const n = usable.length;
    return {
      r: Math.round(usable.reduce((s,p)=>s+p.r,0)/n),
      g: Math.round(usable.reduce((s,p)=>s+p.g,0)/n),
      b: Math.round(usable.reduce((s,p)=>s+p.b,0)/n)
    };
  };
  /* ⚠ 漸層只在「沒有實色底色」時才拿來當代表色。
     SNES 那份是深紫底 #16102B + 極淡的白色格線漸層疊加，
     若把格線漸層平均進去會算出 #5E5C66 這種灰色假值。
     有實色底就以實色為準，漸層視為裝飾圖層。 */
  /* 底色判定：實色與漸層誰說了算？
       - SNES：深紫實色 #16102B + 極淡格線漸層疊加 → 以實色為準
       - css.glass：body 白色，但整片彩色漸層畫在上層 div → 以漸層為準
     分辨方式看 effectiveBackground 的來源：
     若底色來自 body/html（沒有更上層的背景元素），漸層是自己身上的裝飾疊加；
     若來自某個子層元素（from 是 div.xxx），那層就是使用者實際看到的底。 */
  const solidOrNull = (raw) => {
    if (!raw) return null;
    const s = String(raw).trim();
    if (s === 'transparent') return null;
    if (s.slice(0, 5).toLowerCase() === 'rgba(') {
      const parts = s.slice(5, s.indexOf(')')).split(',');
      if (parts.length >= 4 && parseFloat(parts[3]) < 0.05) return null;
    }
    return parseCssColor(s);
  };
  const effBg = orig.colors.effectiveBackground || null;

  /* 🔴 capture 標了 ambiguous 就不該報 FAIL（2026-09-09）。

     neobrutalism 每個 section 換一次底色，capture 的三層規則
     產出白色但同時標記 ambiguous: true + colorTotals
     （白 2 次、#DCEBFE 2 次，同票）。

     這種站沒有單一頁面底色 —— 拿「規則挑到的那個」去比對 bundle
     必然報 ΔE 差異，但那不是重現失誤，是**原站本來就沒有標準答案**。

     ⚠ 判準是 capture 自己標出來的事實（同票），不是我這邊猜的，
       所以不需要像 themeReinterpretation 那樣要求人工聲明。 */
  const bgAmbiguous = !!(effBg && effBg.ambiguous);
  const fromChildLayer = !!(effBg && effBg.from && !/^(body|html)/.test(effBg.from));
  /* 🔴 子層若沒有可用的底色，要退回 body（2026-09-09）。

     oatly 的 effectiveBackground 是 div.Brow（depth 4），但它
     `color: null`、`image: url(…grid.svg)` —— 一張裝飾用的格線 SVG，
     不是漸層。於是 gradientAvgRgb(url) 回 null、solidOrNull(null) 也回 null，
     **底色整個變成 null**，而真正的底（body 白）就在旁邊沒被用到，
     報告只印 `頁面底色 grade: n/a` 不說為什麼。

     ⚠ url() 圖片本來就取不出代表色（要真的去下載解碼），
       取不出時「沒有底色」是錯的結論 —— 它只是**這一層沒有**。 */
  const origBg = (function () {
    /* 🔴 底色人工聲明 bgOverride（2026-09-11）

       `set-studio` 的 effectiveBackground 是 `footer.footer` 的紅色
       #E01616，persistence 7/7 —— 看起來證據非常強。
       但那個 footer 是 `position: sticky; bottom: 0` 的「揭露式頁尾」：
       它整趟捲動都釘在視窗底部，所以 7 個取樣點**每一點都掃到它**。

       釘住 ≠ 主導底色。原站 body 明寫
       `background: var(--color-global-bg)` → `--color-light` → #F8F3EC，
       probe-theme.mjs 也獨立判定 `bg #F8F3EC, isDark false`。

       ⚠ 這與 inkOverride 同型（G-87）：量測技術再精準也逼近不了，
         因為「哪一層是頁面底色」在 sticky 佈局下不是可觀測性質。
       ⚠ 判準用聲明不用推斷，與 themeReinterpretation / builderChrome 同型。
         DESIGN.md 寫：
           bgOverride: "#F8F3EC"
           bgOverrideWhy: "為什麼"        ← 必填，否則不生效
       🔴 強制附理由，是為了擋住「拿它當萬用消音器」——
          沒有理由的聲明跟靜默跳過沒有差別。 */
    const bgOverrideRaw = String(fm.bgOverride || '').trim();
    const bgOverrideWhy = String(fm.bgOverrideWhy || '').trim();
    if (bgOverrideRaw && bgOverrideWhy) {
      const c = parseCssColor(bgOverrideRaw);
      if (c) return c;
    }
    return (fromChildLayer
      ? (gradientAvgRgb(effBg.image) || solidOrNull(effBg.color))
      : (solidOrNull((effBg && effBg.color) || orig.colors.bodyBackground)
         || gradientAvgRgb(effBg && effBg.image)))
      || solidOrNull(orig.colors.bodyBackground);
  })();
  /* 🔴 內文色人工聲明 inkOverride（2026-09-10）

     `innocent-drinks` 的內文色判定，四個判準全部否決：
       ① body 繼承值   ② 面積權重   ③ CSS 出現次數   ④ 實際渲染取樣
     每個都能修好幾站、弄壞另幾站，而且弄壞的組合每次都不同。

     根因不在量測技術，在問題本身：**「哪一段是內文」是編輯決策，
     不是視覺屬性。** 頁面上不存在一個叫「內文」的可觀測性質，
     所以再精確的取樣也逼近不了（G-87）。

     ⚠ 判準用聲明不用推斷，與 themeReinterpretation / builderChrome /
       lifecycle 同型（G-76）。DESIGN.md 寫：
         inkOverride: "#212721"        ← 值本身
         inkOverrideWhy: "為什麼"       ← 必填，否則不生效
     🔴 強制附理由，是為了擋住「拿它當萬用消音器」——
        沒有理由的聲明跟靜默跳過沒有差別。 */
  const inkOverrideRaw = String(fm.inkOverride || '').trim();
  const inkOverrideWhy = String(fm.inkOverrideWhy || '').trim();
  const inkOverride = (inkOverrideRaw && inkOverrideWhy)
    ? parseCssColor(inkOverrideRaw) : null;

  const origInk = inkOverride || (function () {
    /* ⚠ body 的 color 可能是沒被用到的繼承值（terminal.shop 黑字黑底，
       實際文字畫在子元素上）。判斷標準是**對比度**不是 RGB 距離 ——
       codedex 的 #212529 vs #020617 差 31/31/18 躲過了距離檢查，
       但對比只有 1.31，深底配深字根本讀不到。

       ⚠⚠ 這段邏輯在 extract.mjs 也有一份，兩邊必須同步。 */
    const chan = v => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    const lum = c => 0.2126 * chan(c.r) + 0.7152 * chan(c.g) + 0.0722 * chan(c.b);
    const ratio = (a, b) => {
      const la = lum(a), lb = lum(b);
      return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
    };

    var ink = parseCssColor(orig.colors.bodyColor);

    /* 🔴 對比夠高，不代表這個顏色真的被用到（2026-09-09）。

       原本只擋「對比 < 3」——那擋的是「深底配深字，不可能讀得到」。
       但還有另一種假值：**對比很好，卻沒有任何元素在用它**。

       cloudscape 實測：body.color = 純黑，白底上對比 20.48（遠高於門檻），
       但 h1 / h2 / li 全部是 rgb(15,20,26)，沒有一個元素是純黑。
       那個黑是 UA 預設的繼承值，從來沒被畫在畫面上。
       於是 verify 拿它當「原站文字色」，報 DESIGN.md 的 #0F141A 錯 ——
       而 #0F141A 在原站 CSS 出現 212 次。

       判準：body 的 color 若不等於任何實際文字元素的顏色，
       它就是繼承預設值，改用面積權重最高、且對比足夠的實際文字色。

       ⚠ 全庫掃過，符合「未被使用」的有 5 站，其中 3 站原本就會被
         對比 < 3 那條擋下；新規則實際只多影響 cloudscape 一站
         （gumroad 沒有 DESIGN.md，不在 verify 範圍）。 */
    var els = (orig.typography && orig.typography.elements) || {};
    var usedByAny = false;
    for (var k in els) {
      if (k === 'body') continue;
      if (els[k] && els[k].color === orig.colors.bodyColor) { usedByAny = true; break; }
    }
    var suspect = ink && origBg && (ratio(origBg, ink) < 3 || !usedByAny);
    if (suspect) {
      for (var i = 0; i < (orig.colors.texts || []).length; i++) {
        var cand = parseCssColor(orig.colors.texts[i].value);
        if (cand && ratio(origBg, cand) >= 3) return cand;
      }
    }
    return ink;
  })();
  /* 探針頁比照原站的判定方式：原站底色若來自漸層，探針頁也取漸層平均 */
  const probeBg = fromChildLayer
    ? (gradientAvgRgb(measured.body.backgroundImage, solidOrNull(measured.body.backgroundColor)) || solidOrNull(measured.body.backgroundColor))
    : (solidOrNull(measured.body.backgroundColor) || gradientAvgRgb(measured.body.backgroundImage));
  const probeInk = parseCssColor(measured.body.color);

  const push = (name, a, b, note) => {
    const dE = deltaE(a, b);
    colorChecks.push({ item: name, original: a ? rgbHex(a) : null, reproduced: b ? rgbHex(b) : null, deltaE: dE, ...gradeDeltaE(dE), note });
  };
  /* 🔴 主題重新詮釋（2026-09-09）

     有些 bundle 是**刻意**把原站換成另一個主題方向 ——
     `emerald-terminal` 拆解自淺色的 supabase.com，但本身是深色系統。
     這時拿原站底色（#FDFDFD 白）去比對 bundle（#131413 近黑）
     必然得到 ΔE=91「完全不同」，而那不是缺陷，是設計意圖。

     ⚠ 判準用**聲明**不用推斷：DESIGN.md 要寫 `themeReinterpretation: true`。
       自動推斷「明暗方向相反就放行」會把真做錯的情況一起藏起來
       （bundle 該做淺色卻做成深色，同樣是方向相反）。
       散文寫在正文裡不算 —— supabase 的 DESIGN.md 第 125 行
       就寫著「原站是淺色站，深色模式是補的」，但機器讀不到。 */
  /* ⚠ parseFrontMatter 是手寫的簡化 YAML 解析器，**所有值都存成字串** ——
       `themeReinterpretation: true` 讀回來是 "true" 不是布林 true。
       所以不能寫 `=== true`（永遠不成立）。
     🔴 也不能寫 `if (fm.themeReinterpretation)` —— 字串 "false" 是 truthy，
       寫 false 的人反而會被放行，方向剛好相反。
       明確比對字串內容是唯一安全的寫法。 */
  const themeReinterp = String(fm.themeReinterpretation).trim().toLowerCase() === 'true';

  /* 兩條「基準不成立」的路徑共用同一種產出（ok:null + 說明），
     但來源不同：themeReinterpretation 是人工聲明的設計意圖，
     bgAmbiguous 是 capture 量到的事實（同票）。理由要分開寫，
     否則看報告的人無法分辨是誰決定了這件事。 */
  if (themeReinterp || bgAmbiguous) {
    const why = themeReinterp
      ? 'DESIGN.md 聲明 themeReinterpretation: true —— 本 bundle 刻意採用與原站不同的主題方向，頁面底色/文字色的比對基準不成立。色票、排版、元件等其他檢查不受影響。'
      : `capture 判定原站沒有單一主導底色（滿版層同票：${JSON.stringify(effBg && effBg.colorTotals || {})}）——這種每段換底色的設計沒有標準答案，比對基準不成立。`;
    for (const [nm, a, b] of [['頁面底色', origBg, probeBg], ['頁面文字色', origInk, probeInk]]) {
      colorChecks.push({
        item: nm,
        original: a ? rgbHex(a) : null,
        reproduced: b ? rgbHex(b) : null,
        deltaE: deltaE(a, b),
        grade: '不適用',
        ok: null,
        note: why
      });
    }
  } else {
  push('頁面底色', origBg, probeBg);
  /* 🔴 文字色若是 fallback 來的（DESIGN.md 沒寫 text/ink/foreground），
     探針頁用的是 primary（強調色），這個比對就沒有意義 ——
     報 ok:false 會讓人以為 bundle 做錯了，實際是 DESIGN.md 缺 key。
     改成 ok:null（無從驗證）並寫明該補什麼。 */
  if (measured.inkFellBack) {
    const dE = deltaE(origInk, probeInk);
    colorChecks.push({
      item: '頁面文字色',
      original: origInk ? rgbHex(origInk) : null,
      reproduced: probeInk ? rgbHex(probeInk) : null,
      deltaE: dE,
      grade: '無從驗證',
      ok: null,
      note: `DESIGN.md 的 colors 沒有 text / ink / foreground，探針頁 fallback 到 ${measured.inkKey}（強調色）——這個數字不代表 bundle 有問題，請在 DESIGN.md 補上文字色 key`
    });
  } else if (inkOverride) {
    /* 🔴 聲明生效要留訊號，不能靜默通過（G-85 當天才踩過）。
       仍然真的比對、真的算 ΔE —— override 換掉的是「原站基準」，
       不是「跳過檢查」。bundle 若沒照著做，這裡照樣報 false。 */
    const dE = deltaE(origInk, probeInk);
    colorChecks.push({
      item: '頁面文字色',
      original: rgbHex(origInk),
      reproduced: probeInk ? rgbHex(probeInk) : null,
      deltaE: dE,
      ...gradeDeltaE(dE),
      inkOverride: inkOverrideRaw,
      note: `原站基準由 DESIGN.md 的 inkOverride 指定為 ${inkOverrideRaw}（自動判定在這站無解，四個判準全否決 —— 見 KNOWN-ISSUES）。理由：${inkOverrideWhy}`,
    });
  } else {
    push('頁面文字色', origInk, probeInk);
  }
  }

  // 原站主要色 vs token 色票：找每個原站色最接近的 token 色
  const fmColors = resolveRefs(fm.colors || {}, fm);
  const tokenRgbs = Object.entries(fmColors).map(([k,v]) => ({ name:k, rgb: parseCssColor(v) })).filter(x=>x.rgb);
  /* 🔴 半透明色有「兩種都合法」的 token 表達方式（2026-09-10）

     `rgba(255,255,255,0.2)` 這種值，設計系統可以用兩種方式記：
       ① 底色 ＋ 不透明度  → token = white，實作時加 opacity
       ② 合成後的表面色    → token = 那個實際看到的顏色

     兩種都是真的，所以 coverage **兩個都比，任一命中就算覆蓋**，
     並在報告寫明是哪一種命中的。

     ⚠ 這不違反 G-53（不可為了讓數字好看而擴大候選集）：
       擴的不是「候選 token」，而是「同一個原始值的兩種合法解讀」，
       而且兩者都要真的算出來、報告要寫明命中哪一種。

     🔴 只在底色是**純色**時才合成。底色是漸層時（css-glass 的
        linear-gradient 320deg）各處顏色都不同，任何單一合成值
        都是任意的 —— 那不是量測，是編造。
        第一版沒擋這個，css-glass 從 5/5 掉到 2/5，
        三個玻璃面板被算成粉紅色。 */
  const bgIsSolid = !!(origBg && !(orig.colors.effectiveBackground || {}).image);
  const compositeOnBg = (c) => {
    if (!c || c.a == null || c.a >= 0.999) return null;
    if (!bgIsSolid) return null;
    return {
      r: Math.round(c.r * c.a + origBg.r * (1 - c.a)),
      g: Math.round(c.g * c.a + origBg.g * (1 - c.a)),
      b: Math.round(c.b * c.a + origBg.b * (1 - c.a)),
    };
  };
  const nearestToken = (rgb) => {
    let best = null;
    for (const t of tokenRgbs) {
      const dE = deltaE(rgb, t.rgb);
      if (dE != null && (!best || dE < best.deltaE)) best = { token: t.name, deltaE: dE };
    }
    return best;
  };
  /* 🔴 第三方 chrome 的顏色不是這個設計的一部分（2026-09-10）

     今天第三次遇到同一類東西：
       omnira-home  Framer 推廣徽章       → 整頁唯一的 box-shadow
       monocle      cookie 同意橫幅        → 唯一的大投影
       cloudscape   AWS 同意橫幅           → #0F1B2A，CSS 裡 0 次

     cloudscape 實測：#0F1B2A 的所有者是 `button.awsccc-u-btn`，
     文字「Customize」——`#awsccc-sb-ux-c` 是 AWS Cookie Consent
     Shortbread（page.html 裡 489 處）。真正的設計色是 #161D26
     （頂部導覽 1440x57，已 ΔE=3.28 通過）。

     ⚠ 這些顏色**在 CSS 統計裡查不到**（0 次），因為它們來自
       inline <style>，不是設計系統的 token。

     判準用聲明不用推斷（G-76）：DESIGN.md 寫
       excludeColors: "#0F1B2A"          ← 逗號分隔多個
       excludeColorsWhy: "為什麼"         ← 必填，否則不生效 */
  const excludeRaw = String(fm.excludeColors || '').trim();
  const excludeWhy = String(fm.excludeColorsWhy || '').trim();
  const excludeSet = (excludeRaw && excludeWhy)
    ? excludeRaw.split(',').map(x => parseCssColor(x.trim())).filter(Boolean)
    : [];
  const isExcluded = (rgb) => excludeSet.some(e =>
    e.r === rgb.r && e.g === rgb.g && e.b === rgb.b);

  const coverage = (orig.colors.backgrounds || []).slice(0,5).map(entry => {
    const parsed = parseCssColor(entry.value);
    if (!parsed) return null;

    /* 排除要留訊號，不能靜默丟掉（G-85）：仍然列在報告上、
       標明理由，只是不計入分母。 */
    if (isExcluded(parsed)) {
      return {
        originalColor: rgbHex(parsed),
        nearestToken: null, deltaE: null,
        grade: '不適用', ok: null,
        excluded: true,
        note: `DESIGN.md 聲明 excludeColors —— ${excludeWhy}`,
      };
    }
    const raw = { r: parsed.r, g: parsed.g, b: parsed.b };
    const composited = compositeOnBg(parsed);

    const rawBest = nearestToken(raw);
    const compBest = composited ? nearestToken(composited) : null;
    /* 取兩者中較接近的那個 —— 因為兩種表達方式都成立 */
    const use = (compBest && (!rawBest || compBest.deltaE < rawBest.deltaE))
      ? { best: compBest, rgb: composited, via: 'composited' }
      : { best: rawBest, rgb: raw, via: 'raw' };

    return {
      originalColor: rgbHex(use.rgb),
      ...(use.via === 'composited'
        ? { rawValue: entry.value, matchedVia: 'composited',
            note: `原值 ${entry.value}，與頁面底色 ${rgbHex(origBg)} 合成後比對` }
        : (parsed.a != null && parsed.a < 0.999
            ? { rawValue: entry.value, matchedVia: 'raw',
                note: `原值 ${entry.value}，以底色本身（不含 alpha）比對` }
            : {})),
      nearestToken: use.best?.token ?? null,
      deltaE: use.best?.deltaE ?? null,
      ...gradeDeltaE(use.best?.deltaE),
    };
  }).filter(Boolean);

  /* ---------- 排版比對 ----------
     token 名稱和原站 HTML 標籤不是一對一：
     - 原站可能有多個 h2（側欄小標 22px vs 文章大標 26px），擷取時只留一個代表
     - 介面用字（ui-label）在原站可能對應 button 或 a
     所以：找不到精確對應時，改用「字級最接近」的原站元素做比對，
     並在報告裡標明是模糊比對，避免報出假的偏差 */
  const typoChecks = [];
  const origEls = orig.typography.elements || {};
  const MAP = {
    h1:'h1', h2:'h2', h3:'h3', h4:'h4',
    'body-md':'p', 'body-sm':'p', 'body-lg':'p', body:'body',
    'ui-label':'button', 'ui-small':'small', code:'code', link:'a'
  };
  /* 內文類 token 一律只跟原站的內文元素比，不做模糊比對 —— 否則
     body-lg(17px) 會被配到 h4(16px)，報出毫無意義的偏差 */
  const NO_FUZZY = new Set(['body-md','body-sm','body-lg','body']);

  /* 🔴 語意族（2026-09-09 加）。
     模糊比對原本只被當成「要放寬多少容差」的修飾詞，
     沒有被當成「這個比對的基準是不是同一種東西」的判斷依據。

     實際踩到（KNOWN-ISSUES / umbra-ladder）：
     原站 material.angular.dev 的 page.html 裡 h3~h6 **各出現 0 次**，
     擷取器只留了 h1/h2/p/a/button/li/body。
     驗 h6 時找「字級最接近」→ 配到 p（16px），
     於是拿**內文段落**當**標題**的基準，報出「行高差 -0.25」。

     ⚠ 方向是「把對的報成錯的」：該 bundle 的 h6 用 M3 規範的
     title-medium（500 / 1rem / 1.5），是正確值。照著它「修」成 p 的
     400 / 1.75，反而會讓列表與卡片標題糊進內文 —— 而且帳面會變綠燈。

     **判準：跨語意族的模糊比對，不管數字差多少都沒有意義。**
     不是「差很多才無法驗證」，是「基準根本不對」。 */
  const familyOf = (key) => {
    if (/^h[1-6]$/.test(key)) return 'heading';
    if (/^(p|body|blockquote|li|dd|dt)$/.test(key)) return 'body';
    if (/^(button|a|input|select|label|summary)$/.test(key)) return 'interactive';
    if (/^(code|pre|kbd|samp)$/.test(key)) return 'mono';
    if (/^(small|figcaption|caption|cite)$/.test(key)) return 'caption';
    return 'other';
  };
  /* token 名稱也要能歸族 —— 它跟原站標籤名不一定同形
   *
   * 🔴 2026-10-08 補第三層漏洞（前兩層見 KNOWN-ISSUES 的
   *    「verify.mjs：模糊比對到原站根本沒有的標籤」條目）：
   *    DESIGN.md 的 typography 鍵**常常就是 HTML 標籤名**
   *    （`li` / `blockquote` / `small` / `pre` / `dd` / `dt` …），
   *    而原本的 familyOfToken 認不出它們 ⇒ 回 'other'
   *    ⇒ `tFam === 'other'` 時 familyPool 是**全域**（下方第 ~1091 行）
   *    ⇒ `li` 被配到 `h4`，而且 crossFamily 的判定
   *       因為「token 族是 other」而**整條被跳過** ⇒ 誤報成真差異。
   *
   *    實測：radix-input 的原站 `li` 樣本是 null（首頁沒有清單元素），
   *    verify 報「排版『li』字級差 0%、行高差 0.23」——
   *    而那 0.23 是「我寫的 li 1.6」對「原站 h4 1.38」的差，
   *    🔴 **兩個不同語意的東西相減，數字本身沒有意義**。
   *
   *    ⚠️ 這個誤報的方向是「把對的報成錯的」（同 G-16）：
   *       照它「修」會讓 li 變成 700 粗體的 1.38 行高，列表糊進標題。
   *
   *    ✅ 修法：讓 familyOfToken 先套用 familyOf 的標籤規則，
   *       只有真的認不出來才回 'other'。
   */
  const familyOfToken = (name) => {
    if (/^(display|title|headline|h[1-6])/.test(name)) return 'heading';
    if (/^body/.test(name) || name === 'body') return 'body';
    if (/^(ui-label|button|link)/.test(name)) return 'interactive';
    if (/^code/.test(name)) return 'mono';
    if (/^(ui-small|caption|overline)/.test(name)) return 'caption';
    /* 🔴 最後才退回標籤規則 —— 放在前面會讓 `title` 這類
          語意 token 被 familyOf 的 'other' 搶走。 */
    const byTag = familyOf(name);
    if (byTag !== 'other') return byTag;
    return 'other';
  };
  const origList = Object.entries(origEls)
    .map(([k,v]) => ({ key:k, size: parseFloat(v.fontSize), el:v }))
    .filter(x => !isNaN(x.size));

  /* 🔴 互動元素的「單一代表值」不等於原站只有一種按鈕（2026-09-09）。

     typography.elements.button 是擷取器挑的**一個代表實例**，
     但 computed.json 的 `buttons` 陣列裡有全部實例。實測全庫
     **19/28 站的按鈕有兩種以上字級**：

       aeon      代表 16px  實際 12 / 14 / 16px（12px 那顆用 monoFont）
       supabase  代表 16px  實際 12 / 14 / 16px
       linear    代表 16px  實際 12 / 13 / 16px

     於是 aeon 的 `ui-label`（Courier New 12px，DESIGN.md 寫得沒錯，
     原站真的有這顆）被拿去比 16px 的代表值，報出 -25% 假差異。

     ⚠ 這與 G-53「模糊比對挑出讓數字好看的對象」看似相同，**但分界不同**：
       - G-53 是**跨種類**取樣（拿 code 14px 當 ui-label 的基準）
         → 基準本身就不是同一種東西，必須擋掉
       - 這裡是**同一種東西的其他真實實例**（都是按鈕）
         → 原站確實存在這個尺寸，拿它比對才是對的

     🔴 但仍要防「候選太多等於取消檢查」：
       候選集只擴充到**同類元素的實測實例**，不跨類；
       容差不放寬（仍是 8%）；
       且報告要標明比對的是哪一顆（含按鈕文字）與原站共有幾種字級，
       讓「基準很寬鬆」這件事可見，而不是靜默通過。 */
  const interactiveSamples = (() => {
    const seen = new Map();
    for (const b of (orig.buttons || [])) {
      const size = parseFloat(b.fontSize);
      if (!isFinite(size)) continue;
      if (!seen.has(size)) {
        seen.set(size, {
          key: 'button', size, fuzzySample: true,
          label: (b.text || '').trim().slice(0, 24),
          el: {
            fontSize: b.fontSize,
            fontWeight: b.fontWeight,
            /* ⚠ buttons 陣列沒有 lineHeight（擷取時沒收）。
               留 null 讓下游的 lhDiff 自動變成 null —— 不可捏造，
               否則會憑空生出一個「行高一致」的假結論。 */
            lineHeight: b.lineHeight ?? null,
            fontFamily: b.fontFamily,
          },
        });
      }
    }
    return [...seen.values()].sort((a, b) => a.size - b.size);
  })();
  /* 原站擷取每個標籤只留一個代表，所以同一個標籤若在原站有多種用途
     （側欄 h2 22px vs 文章 h2 26px），資料裡只會有一筆 —— 這種情況
     字級對不上不代表拆解錯，而是無從驗證 */
  const origSameTagCount = (key) => /^h[1-6]$/.test(key) ? 1 : 0;

  for (const [tokenName, m] of Object.entries(measured.typo)) {
    const pFs = parseFloat(m.fontSize);
    let origKey = MAP[tokenName] || tokenName;
    let o = origEls[origKey];
    let fuzzy = false;
    let matchedSample = null;   // 命中的是 buttons 陣列的實測實例時，記下是哪一顆
    let bodyTierNote = null;    // body token 改比對 p/li 等同族元素時，記下理由

    const exactDiff = o ? Math.abs(parseFloat(o.fontSize) - pFs) : Infinity;

    /* 🔴 `body` token 的比對對象不只 <body> 元素（2026-09-09）。

       `<body>` 的 font-size 常常只是「大家繼承的根值」，
       真正的段落字級在 <p>。哪一個代表「內文」**因站而異**：

         linear      body 16 / p 24   ← p 是導言大字，body 才對
         supabase    body 16 / p 15
         monocle     body 16 / p 18   ← 編輯型網站，文章內文 18px
         kinfolk     body 20 / p 15   ← 反過來
         oatly       body 16 / 無 p

       只比 <body> 會讓 monocle 報 -12.5%、kinfolk 報 -25%，
       但兩份 DESIGN.md 記的都是原站真實存在的段落字級。

       ⚠ 與 G-60（按鈕）同型：同一語意族的多個真實實測值，
         擷取器每個標籤只留一個代表，不代表原站只有那一種。

       🔴 防線同樣三道：只在 body 族內找（p/li/blockquote 等，
         由 familyOf 界定）、容差不放寬、報告寫明比對了哪一個。
         且只放行 `body` 這一個 token —— `body-sm`/`body-lg` 維持
         NO_FUZZY，因為原站對「次級內文」本來就只擷一種代表值。 */
    if (tokenName === 'body' && o) {
      const bodyFamily = origList.filter(x => familyOf(x.key) === 'body');
      if (bodyFamily.length > 1) {
        const nearest = bodyFamily.reduce((a, b) =>
          Math.abs(b.size - pFs) < Math.abs(a.size - pFs) ? b : a);
        if (Math.abs(nearest.size - pFs) < exactDiff) {
          o = nearest.el; origKey = nearest.key;
          bodyTierNote = `原站 body 族有 ${bodyFamily.map(x => x.key + ' ' + x.el.fontSize).join(' / ')}，取最接近的 ${nearest.key}`;
        }
      }
    }

    if (!NO_FUZZY.has(tokenName) && (!o || exactDiff > pFs * 0.10) && origList.length) {
      /* 🔴 模糊比對只在同語意族內找（2026-09-09）。

         原本是「全域找字級最接近的」，於是：
           linear 的 ui-label（13px）本該比 button（16px，差 3px）,
           卻因超過 10% 門檻而被 code（14px，差 1px）搶走
           —— 拿**程式碼字**當**介面標籤**的基準。
         ⚠ 更糟的是它掩蓋了一個真差異：ui-label 13px vs 原站 button 16px
           是 -18.75%，卻變成對 code 的 -7.1%。
           ⚠ 當日稍後查證：那個 -18.75% **也是假的**（原站真的有 13px
             的「Sign up」按鈕，見下方 interactiveSamples 的說明）。
             但「只在同族內找」這條規則本身仍然必要 ——
             拿 code 當 ui-label 的基準無論如何都不成立。

         正確順序：
           ① 同族內找最接近的 → 這是有意義的模糊比對
           ② 同族內沒有候選，但 MAP 指定的元素存在 → 用它做精確比對，
              把真差異報出來（不要為了找「數字接近」而換基準）
           ③ 兩者皆無 → 下方 crossFamily 會判為無法驗證 */
      const tFam = familyOfToken(tokenName);
      /* interactive 族：把同類元素的實測實例併入候選（見上方說明）。
         其他族維持原本的「同族內找」。 */
      const familyPool = tFam === 'other'
        ? origList
        : origList.filter(x => familyOf(x.key) === tFam);
      const sameFamily = tFam === 'interactive'
        ? [...familyPool, ...interactiveSamples]
        : familyPool;
      const pool = sameFamily.length ? sameFamily : (o ? [] : origList);
      if (pool.length) {
        const nearest = pool.reduce((a,b) =>
          Math.abs(b.size - pFs) < Math.abs(a.size - pFs) ? b : a);
        if (!o || Math.abs(nearest.size - pFs) < exactDiff) {
          o = nearest.el; origKey = nearest.key; fuzzy = true;
          matchedSample = nearest.fuzzySample ? nearest : null;
        }
      }
    }
    if (!o) { typoChecks.push({ item: tokenName, status: '原站無對應元素，略過' }); continue; }

    const oFs = parseFloat(o.fontSize);
    const oLh = parseFloat(o.lineHeight) / (oFs || 1), pLh = parseFloat(m.lineHeight) / (pFs || 1);
    const sizeDiff = (oFs && pFs) ? +(((pFs - oFs) / oFs) * 100).toFixed(1) : null;
    const lhDiff = (isFinite(oLh) && isFinite(pLh)) ? +(pLh - oLh).toFixed(2) : null;

    /* 無法可靠驗證的情況（擷取器每個標籤只留一個代表實例）：
       1. 模糊比對且字級差距大 → 原站根本沒有這個階層的樣本
       2. 精確比對但行高差距大且字級一致 → 同標籤有多種用途（如側欄 h2 vs 文章 h2）
       這些標為 unverifiable，交給 agent 目視判斷，不算失敗 */
    /* 🔴 跨語意族的模糊比對直接判定無法驗證，不進數字比對。
       這條要放在 sizeMismatch 之前 —— 因為問題不在「差多少」，
       而在「基準是不是同一種東西」。umbra-ladder 的 h6 配到 p 時
       字級差正好 0%、行高差正好 -0.25，兩個既有條件都差一點不成立，
       於是落到一般判定被報成失敗。 */
    const crossFamily = fuzzy &&
      familyOfToken(tokenName) !== 'other' &&
      familyOf(origKey) !== 'other' &&
      familyOfToken(tokenName) !== familyOf(origKey);

    const sizeMismatch = sizeDiff != null && Math.abs(sizeDiff) > 8;
    /* ⚠ 這裡維持 `> 0.25`，不要改成 `>=`。
       KNOWN-ISSUES 曾建議改成 `>=`（「邊界值落在錯誤側是 off-by-one」），
       2026-09-09 實測後**否決**：monkeytype 有 4 項的行高差正好 0.25
       （原站 1.25 vs bundle 1.5），那是**真差異**——
       改成 `>=` 會把它們從「失敗」變成「無法驗證」，等於把真缺陷藏起來。

       兩者的分界不在數字，在**基準是否成立**：
         基準不成立（跨語意族、原站無此階層）→ 無法驗證，由 crossFamily 判
         基準成立、值真的不同                → 失敗，不管差多少
       行高差 0.25 若發生在同語意族的精確比對上，它就是一個該修的差異。 */
    const lhOnlyMismatch = sizeDiff != null && Math.abs(sizeDiff) <= 5
                            && lhDiff != null && Math.abs(lhDiff) > 0.25;
    /* 內文分級（body-sm/md/lg）在原站只會擷到一種尺寸做代表，
       所以非主要那級對不上是必然的，不是拆解錯誤 */
    const isSecondaryBodyTier = /^body-(sm|lg)$/.test(tokenName);
    const unverifiable = crossFamily || (fuzzy && sizeMismatch) || lhOnlyMismatch
                          || (isSecondaryBodyTier && sizeMismatch)
                          || (!fuzzy && sizeMismatch && origSameTagCount(origKey) > 0);

    typoChecks.push({
      item: tokenName,
      matchedAgainst: origKey,
      fuzzyMatch: fuzzy,
      /* 🔴 命中的若是 buttons 陣列的實測實例（不是 typography.elements
         的單一代表值），必須寫進報告 —— 否則「候選集被擴大了」這件事
         是靜默的，看報告的人會以為它比的是那個唯一代表值。
         附上按鈕文字與原站共有幾種字級，讓基準的寬鬆程度可見。 */
      matchedSample: matchedSample ? {
        from: 'buttons[]（原站實測實例，非單一代表值）',
        text: matchedSample.label || null,
        fontSize: matchedSample.el.fontSize,
        origButtonSizes: interactiveSamples.map(s => s.el.fontSize),
      } : null,
      /* body token 改比對同族其他元素時，寫明比對了哪一個與族內全貌 */
      bodyTierNote,
      unverifiable,
      /* 標明無法驗證的原因，否則報告只有一個 null，
         看的人無從分辨「真的無從驗證」與「工具放棄了」。 */
      unverifiableReason: !unverifiable ? null
        : crossFamily ? `模糊比對跨語意族（${familyOfToken(tokenName)} → ${familyOf(origKey)}）：原站沒有這個階層的樣本，比對基準不成立`
        : (fuzzy && sizeMismatch) ? '模糊比對且字級差距大：原站沒有這個階層的樣本'
        : lhOnlyMismatch ? '字級一致但行高差距大：同一標籤在原站有多種用途，擷取時只留一個代表'
        : isSecondaryBodyTier ? '內文次級（body-sm/lg）在原站只擷到一種尺寸做代表'
        : '同標籤多用途，無法確定該比對哪一個',
      original: { fontSize: o.fontSize, fontWeight: o.fontWeight, lineHeight: isFinite(oLh)? +oLh.toFixed(2):null },
      reproduced: { fontSize: m.fontSize, fontWeight: m.fontWeight, lineHeight: isFinite(pLh)? +pLh.toFixed(2):null },
      fontSizeDiffPct: sizeDiff,
      lineHeightDiff: lhDiff,
      weightMatch: String(o.fontWeight) === String(m.fontWeight),
      ok: unverifiable ? null
        : ((sizeDiff == null || Math.abs(sizeDiff) <= 5) && (lhDiff == null || Math.abs(lhDiff) <= 0.15))
    });
  }

  /* ---------- 圓角比對（風格特徵，嚴格） ---------- */
  const origRadii = (orig.radii || []).map(r => r.value);
  const origAllZero = origRadii.length > 0 && origRadii.every(v => parseFloat(v) === 0);
  const probeRadii = [...new Set(Object.values(measured.comps).map(c => c.borderRadius))];
  const probeAllZero = probeRadii.every(v => parseFloat(v) === 0);

  /* 🔴 SVG 造型的圓弧不會出現在 radii 裡（2026-09-10，innocent-drinks）

     capture 對「輪廓由 SVG 路徑畫出來」的元件，borderRadius 記成
     字串 `'svg-shape'`，而 orig.radii 的統計只收 px 值 ——
     於是 innocent-drinks 的 radii 只剩 `{0px, count:370}`，
     `origAllZero` 判成 true，報「原站全硬邊但重現有圓角」。

     **但那站的按鈕全是手繪波浪邊**，圓弧是真的存在，
     只是用 SVG 而不是 border-radius 畫的。
     bundle 用不規則 border-radius（34px 22px / 22px 34px）模擬它，
     那是零相依承諾下的正確做法，不是缺陷。

     ⚠ 全庫 7 站有 svg-shape：aeon 1、innocent-drinks 3、monocle 2、
       omnira-home 8、omnira-about/contact/works 各 3。

     判準：只要有任何元件是 svg-shape，「原站全硬邊」這個結論就不成立
     —— 不是放行圓角，而是**這個檢查在這站沒有基準**（ok: null）。 */
  const svgShaped = [...(orig.buttons || []), ...(orig.cards || [])]
    .filter(x => String(x.borderRadius) === 'svg-shape').length;
  const radiusUnverifiable = origAllZero && svgShaped > 0;

  const radiusCheck = {
    originalDominant: origRadii.slice(0,4),
    reproduced: probeRadii,
    originalAllZero: origAllZero,
    reproducedAllZero: probeAllZero,
    svgShapedCount: svgShaped,
    ok: radiusUnverifiable ? null
      : (origAllZero ? probeAllZero : probeRadii.some(v => origRadii.includes(v))),
    note: radiusUnverifiable
      ? `原站有 ${svgShaped} 個元件的輪廓是 SVG 路徑（capture 記為 svg-shape），不進 radii 統計 —— 「全硬邊」的結論不成立，此項無從驗證`
      : (origAllZero && !probeAllZero
        ? '原站全硬邊但重現有圓角 —— 這會直接破壞風格識別度'
        : null)
  };

  /* ---------- 元件色比對 ---------- */
  const compChecks = [];
  const origBtns = orig.buttons || [];
  for (const [name, m] of Object.entries(measured.comps)) {
    if (!/button|btn|cta/i.test(name)) continue;
    const pBg = parseCssColor(m.backgroundColor), pFg = parseCssColor(m.color);
    let best = null;
    for (const ob of origBtns) {
      const obg = parseCssColor(ob.backgroundColor);
      if (!obg || obg.a < 0.12) continue;
      const dE = deltaE(obg, pBg);
      if (dE != null && (!best || dE < best.deltaE)) best = { deltaE: dE, orig: ob };
    }
    compChecks.push({
      item: name,
      reproducedBg: pBg ? rgbHex(pBg) : null,
      nearestOriginalBg: best ? rgbHex(parseCssColor(best.orig.backgroundColor)) : null,
      deltaE: best?.deltaE ?? null,
      ...gradeDeltaE(best?.deltaE),
      radius: m.borderRadius
    });
  }

  /* ---------- 特徵 CSS 覆蓋率 + 實際生效檢查 ----------
     只檢查「文字有沒有寫」太寬鬆——寫了但選擇器沒生效等於沒寫。
     所以同時量測探針頁上套用特徵 CSS 後的實際 computed style。 */
  const sigExpected = [];
  const origShadows = (orig.shadows || []).map(s => s.value);
  const sigMeasured = measured.sig || {};
  const anySig = Object.values(sigMeasured);
  const appliedShadow = anySig.some(s => s.boxShadow && s.boxShadow !== 'none');
  const appliedInset = anySig.some(s => /inset/.test(s.boxShadow || ''));
  const appliedGradient = anySig.some(s => /gradient/i.test(s.backgroundImage || ''));
  const appliedBorder = anySig.some(s => parseFloat(s.border) > 0);

  const check = (feature, written, applied) =>
    sigExpected.push({ feature, present: written, applied, ok: written && applied !== false });

  /* 🔴 建置器 chrome 排除（2026-09-10，omnira-home）
     Framer/Webflow/Wix 會在頁尾塞自己的推廣徽章，它帶著完整的
     box-shadow / inset / border-radius，而且是**整頁唯一**的陰影來源。
     於是 verify 要求 DESIGN.md 補上「原站有的陰影」——
     但那個陰影根本不屬於這個設計。

     omnira-home 實測：兩組陰影的所屬元素文字都是
     「Create a free website with Framer, the website bui…」。
     真正屬於這個設計的陰影是 2x6 的橘色輝光（狀態指示點），
     而 capture 的 shadows[] 沒收錄它。

     ⚠ 判準用**聲明**不用推斷：不去猜「這個陰影是不是徽章的」，
       因為那會把真的漏寫一起放行。DESIGN.md 要寫
       `builderChrome: framer`（或 webflow/wix），並在正文說明查證過程。

     ⚠ 讀法必須跟 themeReinterpretation 一樣防字串陷阱：
       parseFrontMatter 把所有值存成字串，不可寫 `if (fm.builderChrome)`
       也不可寫 `=== true`。 */
  const builderChrome = String(fm.builderChrome || '').trim().toLowerCase();
  const skipShadow = ['framer', 'webflow', 'wix', 'squarespace'].includes(builderChrome);

  /* 🔴 排除要留訊號，不能靜默跳過 —— 那正是今天一路在修的
     「把壞的報成好的」。sigExpected 用 ok:null 表示「不計入分母
     但要印在報告上」，讀者才看得到「這站的陰影被判為建置器產物」。 */
  if (skipShadow && origShadows.length) {
    sigExpected.push({
      feature: 'box-shadow', present: null, applied: null, ok: null,
      note: `DESIGN.md 聲明 builderChrome: ${builderChrome} —— 原站量到的 ${origShadows.length} 組陰影屬於建置器推廣徽章，不是這個設計的一部分，不列入特徵需求。`,
    });
  }

  if (!skipShadow && origShadows.some(s => /inset/.test(s)))
    check('inset 陰影', /inset/.test(allCss), appliedInset);
  if (!skipShadow && origShadows.length)
    check('box-shadow', /box-shadow/.test(allCss), appliedShadow);
  if ((orig.interactionStates||[]).length)
    check('hover/focus 狀態', /:hover|:focus|:active/.test(allCss), null);
  if ((orig.interactionStates||[]).some(r => Object.keys(r.declarations).some(k=>/transform/.test(k))))
    check('互動位移 transform', /transform|translate|top:/.test(allCss), null);
  const grads = [...(orig.buttons||[]), ...(orig.cards||[])].some(x => x.backgroundImage && /gradient/i.test(x.backgroundImage));
  if (grads)
    check('漸層', /gradient/i.test(allCss), appliedGradient);
  if (orig.colors.bodyBackgroundImage && /gradient|url/i.test(orig.colors.bodyBackgroundImage))
    check('body 背景圖層', /background-image|background:/.test(allCss), null);
  const origBorders = (orig.cards||[]).concat(orig.buttons||[]).some(x => x.border && parseFloat(x.border) > 0);
  if (origBorders)
    check('元件邊框', /border\s*:/.test(allCss), appliedBorder);
  if ((orig.motion||[]).some(m => /steps/.test(m.value)))
    check('steps() 動效', /steps\(/.test(allCss), null);

  /* ---------- 總分 ---------- */
  const colorOk = colorChecks.filter(c => c.ok === true).length;
  const colorTotal = colorChecks.filter(c => c.ok !== null).length;
  /* 🔴 ok:null（第三方 chrome 排除）不可計入分母 —— G-85 同型。
     用 coverage.length 當分母，一筆排除就會讓 4/4 變 4/5。 */
  const covApplicable = coverage.filter(c => c.ok !== null);
  const covOk = covApplicable.filter(c => c.ok === true).length;
  const covExcluded = coverage.length - covApplicable.length;
  const typoOk = typoChecks.filter(t => t.ok === true).length;
  const typoTotal = typoChecks.filter(t => t.ok === true || t.ok === false).length;
  const typoSkipped = typoChecks.filter(t => t.unverifiable).length;
  /* 🔴 ok:null 是「不適用」不是「失敗」，不可計入分母。
     若用 sigExpected.length 當分母，一筆建置器排除就會讓
     4/4 變成 4/5 —— 一個為了消除假失敗而加的機制，
     反而製造出新的假失敗。 */
  const sigApplicable = sigExpected.filter(s => s.ok !== null);
  const sigOk = sigApplicable.filter(s => s.ok).length;
  const sigSkipped = sigExpected.length - sigApplicable.length;

  const scores = {
    色彩基準: colorTotal ? `${colorOk}/${colorTotal}` : 'n/a',
    原站主色覆蓋: covApplicable.length
      ? `${covOk}/${covApplicable.length}` + (covExcluded ? `（${covExcluded} 項為第三方元件，不適用）` : '')
      : 'n/a',
    排版: typoTotal ? `${typoOk}/${typoTotal}` + (typoSkipped ? `（${typoSkipped} 項原站無對應樣本，無法驗證）` : '') : 'n/a',
    /* 🔴 三態：true 通過／false 失敗／null 無從驗證（G-85 同型，
       加入第三種狀態時所有消費端都要改，否則 null 會被當失敗）。 */
    圓角: radiusCheck.ok === null ? 'n/a（原站輪廓為 SVG 路徑，無基準）'
      : (radiusCheck.ok ? '通過' : '失敗'),
    特徵CSS: sigApplicable.length
      ? `${sigOk}/${sigApplicable.length}` + (sigSkipped ? `（${sigSkipped} 項為建置器產物，不適用）` : '')
      : (sigSkipped ? `n/a（${sigSkipped} 項為建置器產物，不適用）` : '無特徵需求')
  };

  const issues = [];
  colorChecks.filter(c => c.ok === false).forEach(c =>
    issues.push(`色彩「${c.item}」ΔE=${c.deltaE}（${c.grade}）：原 ${c.original} → 重現 ${c.reproduced}`));
  coverage.filter(c => c.ok === false).forEach(c =>
    issues.push(`原站主色 ${c.originalColor} 在 token 裡沒有夠近的對應（最近 ${c.nearestToken} ΔE=${c.deltaE}）`));
  typoChecks.filter(t => t.ok === false).forEach(t =>
    issues.push(`排版「${t.item}」字級差 ${t.fontSizeDiffPct}%、行高差 ${t.lineHeightDiff}`));
  if (radiusCheck.ok === false) issues.push(radiusCheck.note || '圓角與原站不符');
  /* 🔴 用 `s.ok === false` 不是 `!s.ok` —— null 是「不適用」，
     falsy 檢查會把它當失敗印進 issues（同一筆會既不計分母又報錯）。 */
  sigExpected.filter(s => s.ok === false).forEach(s =>
    issues.push(s.present
      ? `特徵 CSS「${s.feature}」有寫但在探針頁沒生效——選擇器可能對不上`
      : `特徵 CSS 缺少「${s.feature}」——原站有，DESIGN.md 沒寫`));

  const report = {
    slug, verifiedAt: new Date().toISOString(),
    source: orig.page?.title,
    /* 收藏策略 B：寫明比對基準是哪一天的 capture、是否凍結。
       沒有這個欄位，報告的紅字會被誤讀成「bundle 做錯了」。 */
    baseline,
    scores, issues,
    detail: { colorChecks, originalColorCoverage: coverage, typography: typoChecks, radius: radiusCheck, components: compChecks, signatureCSS: sigExpected },
    files: { probe: 'probe.html', probeScreenshot: 'probe.png', originalScreenshot: `../../captures/${slug}/viewport.png` }
  };

  await writeFile(path.join(sysDir, 'report.json'), JSON.stringify(report, null, 2));

  const mdReport = [
    `# 還原度報告 — ${slug}`, '',
    `原站：${orig.page?.title}`,
    `驗證時間：${report.verifiedAt}`,
    /* 🔴 基準日期一定要印在報告最上方（收藏策略 B）。
       這個庫收藏的是「某個時間點的設計」，比對對象是凍結的 capture，
       不是原站現況。少了這一行，下面的紅字會被讀成「bundle 做錯了」。 */
    `比對基準：${baseline.capturedAt ? baseline.capturedAt.slice(0, 10) : '未知'} 的 capture` +
      `${baseline.frozen === true ? '（已凍結）' : baseline.frozen === false ? '（⚠ 未凍結，可能被重抓覆蓋）' : ''}` +
      `${baseline.ageDays != null ? `　距今 ${baseline.ageDays} 天` : ''}` +
      `${baseline.updateCount ? `　已更新 ${baseline.updateCount} 次` : ''}`,
    baseline.ageDays != null && baseline.ageDays >= 30
      ? `\n> ⚠️ 基準已 ${baseline.ageDays} 天。原站可能早已改版 —— 下方差異不一定是 bundle 的問題。\n> 要看原站現況：\`node scripts/capture.mjs <url> --slug ${slug} --style <風格> --dry-run\``
      : '',
    '',
    '## 分數', '',
    ...Object.entries(scores).map(([k,v]) => `- **${k}**：${v}`), '',
    issues.length ? '## 需要修正\n' : '## 需要修正\n\n無。', '',
    ...issues.map(i => `- ${i}`), '',
    '## 色彩', '',
    '| 項目 | 原站 | 重現 | ΔE | 判定 |',
    '|---|---|---|---|---|',
    ...colorChecks.map(c => `| ${c.item} | ${c.original||'—'} | ${c.reproduced||'—'} | ${c.deltaE ?? '—'} | ${c.grade} |`),
    '',
    '## 原站主色覆蓋', '',
    '| 原站色 | 最近的 token | ΔE | 判定 |',
    '|---|---|---|---|',
    ...coverage.map(c => `| ${c.originalColor} | ${c.nearestToken||'—'} | ${c.deltaE ?? '—'} | ${c.grade} |`),
    '',
    '## 排版', '',
    '| Token | 原站 | 重現 | 字級差 | 行高差 | 判定 |',
    '|---|---|---|---|---|---|',
    ...typoChecks.filter(t=>t.original).map(t =>
      `| ${t.item} | ${t.original.fontSize}/w${t.original.fontWeight}/lh${t.original.lineHeight} | ${t.reproduced.fontSize}/w${t.reproduced.fontWeight}/lh${t.reproduced.lineHeight} | ${t.fontSizeDiffPct ?? '—'}% | ${t.lineHeightDiff ?? '—'} | ${t.ok?'✓':'✗'} |`),
    '',
    '## 特徵 CSS 覆蓋', '',
    ...(sigExpected.length ? sigExpected.map(s => `- ${s.present?'✓':'✗'} ${s.feature}`) : ['- 原站無特殊特徵需求']),
    '',
    '## 目視對照', '',
    `- 重現：\`probe.png\``,
    `- 原站：\`../../captures/${slug}/viewport.png\``
  ].join('\n');
  await writeFile(path.join(sysDir, 'report.md'), mdReport);

  await cdp.send('Target.closeTarget', { targetId: (await cdp.send('Target.getTargetInfo', {}, sid)).targetInfo.targetId });
  return report;
}

function rgbHex({ r, g, b }) {
  return '#' + [r,g,b].map(v => Math.round(v).toString(16).padStart(2,'0')).join('').toUpperCase();
}

/* ============================================================
   CLI
   ============================================================ */
const argv = process.argv.slice(2);
let slugs = [];
if (argv.includes('--all')) {
  slugs = (await readdir(SYSTEMS, { withFileTypes:true }))
    .filter(d => d.isDirectory() && existsSync(path.join(SYSTEMS, d.name, 'DESIGN.md')))
    .map(d => d.name);
} else {
  slugs = argv.filter(a => !a.startsWith('--'));
}
if (!slugs.length) { console.error('用法: node verify.mjs <slug> | --all'); process.exit(1); }

const cdp = new CDP();
try {
  await cdp.launch();
  for (const slug of slugs) {
    try {
      const rep = await verify(cdp, slug);
      console.log(`\n【${slug}】${rep.source}`);
      for (const [k,v] of Object.entries(rep.scores)) console.log(`  ${k}: ${v}`);
      if (rep.issues.length) {
        console.log('  需要修正:');
        rep.issues.forEach(i => console.log(`    ✗ ${i}`));
      } else {
        console.log('  ✓ 無問題');
      }
    } catch (e) {
      console.log(`\n【${slug}】驗證失敗: ${e.message}`);
    }
  }
} finally { cdp.close(); }
console.log('\n報告：systems/<slug>/report.md + report.json + probe.png');
process.exit(0);
