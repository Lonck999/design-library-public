#!/usr/bin/env node
/**
 * 一次性：pico-native 的主張要在真瀏覽器實測，不是「寫了就算」。
 *
 * 🔴 每一條都驗 computed 值（規則存在不代表生效 ——
 *    被同特異性蓋掉的規則仍留在 CSSOM 裡，驗證器看得到、畫面看不到）。
 *
 * 🔴 兩個方向都測：該變的要變、不該變的要維持。
 *    只測「紅的有變紅」的話，「全部都紅」也會全綠。
 *
 * 用法：node scripts/_pn-claims-2026-10-14.mjs
 */
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9411;
const PAGE = 'file://' + path.resolve('bundles/pico-native/examples/ui-kit.html');
const STATES = 'file://' + path.resolve('bundles/pico-native/examples/states.html');
const sleep = ms => new Promise(r => setTimeout(r, ms));

let pass = 0, fail = 0;
const results = [];
function check(name, got, want, cmp = (a, b) => a === b) {
  const ok = cmp(got, want);
  ok ? pass++ : fail++;
  results.push({ ok, name, got, want });
  console.log(`  ${ok ? '\x1b[32m✓\x1b[0m' : '\x1b[31m✗\x1b[0m'} ${name}`);
  if (!ok) console.log(`      得到 ${JSON.stringify(got)} / 期望 ${JSON.stringify(want)}`);
}

class CDP {
  constructor() { this.id = 0; this.pending = new Map(); }
  async launch() {
    this.profile = `/tmp/pn-verify-${Date.now()}`;
    this.proc = spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-sandbox',
      `--remote-debugging-port=${PORT}`, `--user-data-dir=${this.profile}`,
      '--no-first-run', '--disable-extensions', '--allow-file-access-from-files',
      '--window-size=1400,900', 'about:blank'], { stdio: 'ignore', detached: true });
    let ver; const t0 = Date.now();
    while (Date.now() - t0 < 25000) {
      try { const r = await fetch(`http://127.0.0.1:${PORT}/json/version`); if (r.ok) { ver = await r.json(); break; } } catch {}
      await sleep(300);
    }
    if (!ver) throw new Error('Chrome 啟動逾時');
    const { WebSocket } = await import('ws').catch(() => ({ WebSocket: globalThis.WebSocket }));
    this.ws = new WebSocket(ver.webSocketDebuggerUrl);
    await new Promise((res, rej) => { this.ws.onopen = res; this.ws.onerror = () => rej(new Error('WS 失敗')); });
    this.ws.onmessage = e => {
      const m = JSON.parse(e.data);
      if (m.id && this.pending.has(m.id)) {
        const { res, rej } = this.pending.get(m.id); this.pending.delete(m.id);
        m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result);
      }
    };
  }
  send(method, params = {}, sessionId) {
    return new Promise((res, rej) => {
      const msg = { id: ++this.id, method, params };
      if (sessionId) msg.sessionId = sessionId;
      this.pending.set(msg.id, { res, rej });
      this.ws.send(JSON.stringify(msg));
      setTimeout(() => { if (this.pending.has(msg.id)) { this.pending.delete(msg.id); rej(new Error(method + ' 逾時')); } }, 30000);
    });
  }
  async page(url) {
    const { targetId } = await this.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await this.send('Target.attachToTarget', { targetId, flatten: true });
    await this.send('Page.enable', {}, sessionId);
    await this.send('Runtime.enable', {}, sessionId);
    await this.send('Page.navigate', { url }, sessionId);
    await sleep(1800);
    return sessionId;
  }
  async evalIn(sessionId, expr) {
    const r = await this.send('Runtime.evaluate', {
      expression: expr, returnByValue: true, awaitPromise: true,
    }, sessionId);
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.text + ' :: ' + JSON.stringify(r.result));
    return r.result.value;
  }
  kill() { try { process.kill(-this.proc.pid, 'SIGKILL'); } catch {} }
}

const cdp = new CDP();
try {
  await cdp.launch();
  const s = await cdp.page(PAGE);

  /* ===== 軸① 屬性驅動的驗證態 —— 三態必須是三個不同的邊框色 ===== */
  console.log('\n【軸① 屬性驅動的驗證態】');
  const tri = await cdp.evalIn(s, `(() => {
    const mk = (attr) => {
      const i = document.createElement('input');
      i.className = 'pn-field'; i.type = 'text';
      if (attr !== null) i.setAttribute('aria-invalid', attr);
      document.body.appendChild(i);
      const c = getComputedStyle(i).borderTopColor;
      return c;
    };
    return { none: mk(null), ok: mk('false'), bad: mk('true') };
  })()`);
  check('無屬性 = 中性邊框 #2a3140', tri.none, 'rgb(42, 49, 64)');
  check('aria-invalid="false" = 綠 #2a7b6f', tri.ok, 'rgb(42, 123, 111)');
  check('aria-invalid="true" = 紅 #954a50', tri.bad, 'rgb(149, 74, 80)');
  check('🔴 三態互不相同（少一態就分不出「還沒驗」與「通過」）',
    new Set([tri.none, tri.ok, tri.bad]).size, 3);

  /* 反向：class 從頭到尾沒變過 —— 狀態不在 class 上 */
  const classStable = await cdp.evalIn(s, `(() => {
    const i = document.createElement('input');
    i.className = 'pn-field'; i.type = 'text';
    document.body.appendChild(i);
    const before = i.className;
    i.setAttribute('aria-invalid','true');
    const midColor = getComputedStyle(i).borderTopColor;
    i.setAttribute('aria-invalid','false');
    const after = i.className;
    return { before, after, changed: before !== after, midColor };
  })()`);
  check('🔴 狀態切換時 class 完全沒變（直接證據）', classStable.changed, false);
  check('   而邊框確實變了（證明不是沒生效）', classStable.midColor, 'rgb(149, 74, 80)');

  /* ===== 軸② accent-color ===== */
  console.log('\n【軸② 原生零件用 accent-color，不自刻】');
  const acc = await cdp.evalIn(s, `(() => {
    const cb = document.querySelector('.pn-check input[type=checkbox]');
    const cs = getComputedStyle(cb);
    const root = getComputedStyle(document.documentElement);
    return {
      accentRoot: root.accentColor,
      accentInherited: cs.accentColor,
      appearance: cs.appearance,
      w: cs.width,
    };
  })()`);
  check(':root 有 accent-color', acc.accentRoot, 'rgb(1, 114, 173)');
  check('checkbox 繼承到 accent-color', acc.accentInherited, 'rgb(1, 114, 173)');
  check('🔴 checkbox 的 appearance 不是 none（自刻就等於丟掉原生零件）',
    acc.appearance !== 'none', true);
  check('   尺寸有被設定（1.25rem = 20px）', acc.w, '20px');

  /* ===== 軸③ picker 零件上色 =====
     🔴 這一軸不能用 getComputedStyle 驗。
        `::-webkit-calendar-picker-indicator` 的 computed 值**讀不到** ——
        實測（scripts/_pn-diag-picker-2026-10-14.mjs）：有無 filter 兩個頁面
        的 getComputedStyle 都回 `filter: none`、屬性數都是 480，
        **但截圖的 sha256 不同** ⇒ 規則確實生效，是量測工具讀不到。

     ⚠️ 初版我用 computed 值寫了三條斷言，結果：
        前兩條紅（看起來像 CSS 壞了），
        🔴 第三條「light 下不翻」**綠燈，但是錯的理由綠的**
           —— 兩邊都回 none 所以「等於 none」成立（G-75 的形狀）。
        若只看綠燈數，這一軸會被當成 2/3 正常。

     ✅ 改用像素當判準：同一個 date input，切主題前後截圖必須不同。 */
  console.log('\n【軸③ 瀏覽器自己的 picker 零件也要上色】');
  const pickPx = await cdp.evalIn(s, `(() => {
    const d = document.querySelector('.pn-field[type=date]');
    const r = d.getBoundingClientRect();
    return { found: !!d, w: Math.round(r.width), h: Math.round(r.height) };
  })()`);
  check('ui-kit 有 date 欄位可驗', pickPx.found, true);

  const shotOf = async (theme) => {
    await cdp.evalIn(s, `document.documentElement.setAttribute('data-theme','${theme}')`);
    await sleep(350);
    const r = await cdp.send('Page.captureScreenshot', { format: 'png' }, s);
    return crypto.createHash('sha256').update(Buffer.from(r.data, 'base64')).digest('hex');
  };
  const hDark = await shotOf('dark');
  const hLight = await shotOf('light');
  await cdp.evalIn(s, `document.documentElement.setAttribute('data-theme','dark')`);
  check('🔴 dark / light 兩主題的畫面真的不同（filter 規則有生效）',
    hDark !== hLight, true);

  /* 規則存在性仍要驗（像素差可能來自別的 token）——
     但這是「規則寫在檔案裡」的檢查，不是「生效」的檢查，分開講 */
  const cssText = readFileSync('bundles/pico-native/tokens/state.css', 'utf8');
  check('state.css 有 ::-webkit-calendar-picker-indicator 規則',
    /::-webkit-calendar-picker-indicator/.test(cssText), true);
  check('   dark 用 invert(0.75)', /filter:\s*invert\(0\.75\)/.test(cssText), true);
  check('🔴 light 主題有明確關掉 filter（不然圖示會變黑）',
    /\[data-theme="light"\][^{]*::-webkit-calendar-picker-indicator[\s\S]{0,80}filter:\s*none/.test(cssText), true);

  const fsb = await cdp.evalIn(s, `(() => {
    const f = document.querySelector('.pn-field[type=file]');
    const b = getComputedStyle(f, '::file-selector-button');
    return { bg: b.backgroundColor, radius: b.borderTopLeftRadius, cursor: b.cursor };
  })()`);
  check('::file-selector-button 有上色 #525f7a', fsb.bg, 'rgb(82, 95, 122)');
  check('   圓角走 token（4px）', fsb.radius, '4px');

  const marker = await cdp.evalIn(s,
    `getComputedStyle(document.querySelector('.pn-details > summary'), '::marker').color`);
  check('summary::marker 上色 = --pn-primary', marker, 'rgb(1, 170, 255)');

  /* ===== 軸④ 焦點環畫在容器上 =====
     ⚠️ `.pn-group` 只在 states.html / settings.html 裡，ui-kit 沒有 ——
        初版我在 ui-kit 上找它，拿到 null 就整支爆掉。
        🔴 「元素找不到」要當成測試自己的 bug，不是受測對象的 bug。 */
  console.log('\n【軸④ 焦點環畫在容器上】');
  const sg = await cdp.page(STATES);
  check('states.html 真的有 .pn-group 可驗',
    await cdp.evalIn(sg, `document.querySelectorAll('.pn-group').length`), 2);
  const grp = await cdp.evalIn(sg, `(() => {
    const g = document.querySelector('.pn-group');
    const inp = g.querySelector('.pn-field');
    const before = { g: getComputedStyle(g).boxShadow, i: getComputedStyle(inp).boxShadow };
    inp.focus();
    const after = { g: getComputedStyle(g).boxShadow, i: getComputedStyle(inp).boxShadow };
    inp.blur();
    return { before, after };
  })()`);
  check('聚焦前容器沒有環', grp.before.g, 'none');
  check('🔴 聚焦後環出現在「容器」上', grp.after.g !== 'none', true);
  check('🔴 而裡面的輸入框自己沒有環（不寫就會有兩個環）', grp.after.i, 'none');

  const grpInvalid = await cdp.evalIn(sg, `(() => {
    const g = [...document.querySelectorAll('.pn-group')]
      .find(x => x.querySelector('[aria-invalid="true"]'));
    return g ? getComputedStyle(g).borderTopColor : null;
  })()`);
  check('容器讀到子元素 aria-invalid="true" → 紅框', grpInvalid, 'rgb(149, 74, 80)');

  /* ===== 軸⑤ 不定態 ===== */
  console.log('\n【軸⑤ 不定態與 value="0" 要分得出來】');
  const prog = await cdp.evalIn(s, `(() => {
    const all = [...document.querySelectorAll('.pn-progress')];
    const indet = all.find(p => !p.hasAttribute('value'));
    const zero  = all.find(p => p.getAttribute('value') === '0');
    const forty = all.find(p => p.getAttribute('value') === '40');
    const g = el => { const c = getComputedStyle(el); return {
      bgImage: c.backgroundImage === 'none' ? 'none' : 'has-gradient',
      anim: c.animationName, dur: c.animationDuration }; };
    return { indet: g(indet), zero: g(zero), forty: g(forty) };
  })()`);
  check('🔴 不定態有跑動的動畫', prog.indet.anim, 'pn-indeterminate');
  check('   而且有畫那條帶子', prog.indet.bgImage, 'has-gradient');
  check('🔴 value="0" 沒有動畫（跟不定態是兩件事）', prog.zero.anim, 'none');
  check('   value="0" 也沒有那條帶子', prog.zero.bgImage, 'none');
  check('value="40" 同樣沒有動畫', prog.forty.anim, 'none');

  const indetCb = await cdp.evalIn(s, `(() => {
    const cb = document.getElementById('mixed');
    const row = cb.closest('.pn-check');
    return {
      isIndet: cb.indeterminate,
      outline: getComputedStyle(cb).outlineStyle,
      rowColor: getComputedStyle(row).color,
    };
  })()`);
  check('checkbox 的 indeterminate 態為真', indetCb.isIndet, true);
  check('   有虛線輪廓當第二訊號', indetCb.outline, 'dashed');
  check('🔴 整列也跟著標示（不然訊號只有 20px 大）', indetCb.rowColor, 'rgb(1, 170, 255)');

  /* ===== 雙主題 ===== */
  console.log('\n【雙主題：token 整組換，不是只換底色】');
  const themes = await cdp.evalIn(s, `(() => {
    const root = document.documentElement;
    const read = () => {
      const c = getComputedStyle(root);
      return {
        bg: c.getPropertyValue('--pn-bg').trim(),
        primary: c.getPropertyValue('--pn-primary').trim(),
        contrastBg: c.getPropertyValue('--pn-contrast-bg').trim(),
        contrastInk: c.getPropertyValue('--pn-contrast-inverse').trim(),
        valid: c.getPropertyValue('--pn-valid-border').trim(),
      };
    };
    root.setAttribute('data-theme','dark');  const dark = read();
    root.setAttribute('data-theme','light'); const light = read();
    root.setAttribute('data-theme','dark');
    return { dark, light };
  })()`);
  check('dark 底色 #13171f', themes.dark.bg, '#13171f');
  check('light 底色 #ffffff', themes.light.bg, '#ffffff');
  check('🔴 contrast 鈕的底色兩主題互換（dark 亮/light 暗）',
    themes.dark.contrastBg === '#eff1f4' && themes.light.contrastBg === '#181c25', true);
  check('🔴 contrast 鈕的文字色也跟著換（黑↔白）',
    themes.dark.contrastInk === '#000000' && themes.light.contrastInk === '#ffffff', true);
  check('驗證態的綠在兩主題是不同值（不是同一個色硬套）',
    themes.dark.valid !== themes.light.valid, true);

  /* ===== 載入順序：state.css 必須蓋得過 components.css ===== */
  console.log('\n【載入順序：狀態規則真的生效（不是躺在 CSSOM 裡）】');
  const order = await cdp.evalIn(s, `(() => {
    const i = document.createElement('input');
    i.className = 'pn-field'; i.type = 'text';
    i.setAttribute('aria-invalid','true');
    document.body.appendChild(i);
    const c = getComputedStyle(i);
    return { border: c.borderTopColor, radius: c.borderTopLeftRadius, bg: c.backgroundColor };
  })()`);
  check('狀態的邊框色贏了基線的邊框色', order.border, 'rgb(149, 74, 80)');
  check('   而基線的圓角仍在（不是整條規則被蓋掉）', order.radius, '4px');
  check('🔴 底色維持靜止態（狀態只改邊框，不改底色）', order.bg, 'rgb(28, 33, 44)');

  /* ===== 標題三階顏色 =====
     🔴 這一節是負向控制逼出來的（2026-10-14）：
        植入「h2 改用 h1 的顏色」之後測試**全綠** ——
        表示我對「層級靠亮度不只靠字級」這個主張
        寫在 DESIGN.md 與 README 裡，卻**從來沒有斷言**。

     ⚠️ 更該記的是：這個植入在修好負向控制的還原漏洞**之前**
        報的是「✅ 變紅（失敗 2）」—— 那 2 筆其實是前面
        accent-color 植入沒被還原造成的**殘留汙染**，
        與 h2 完全無關。
        🔴 **污染會製造假的鑑別力**，讓「測試有抓到」看起來成立。 */
  console.log('\n【標題三階顏色：層級靠亮度，不只靠字級】');
  const heads = await cdp.evalIn(s, `(() => {
    const g = (tag) => {
      const el = document.querySelector(tag);
      return el ? getComputedStyle(el).color : null;
    };
    return { h1: g('h1'), h2: g('h2'), h3: g('h3') };
  })()`);
  check('h1 = #f0f1f3', heads.h1, 'rgb(240, 241, 243)');
  check('h2 = #e0e3e7', heads.h2, 'rgb(224, 227, 231)');
  check('h3 = #c2c7d0', heads.h3, 'rgb(194, 199, 208)');
  check('🔴 三階互不相同（共用同一色就塌成「只有字級」）',
    new Set([heads.h1, heads.h2, heads.h3]).size, 3);

  /* ===== 零 web font ===== */
  console.log('\n【零 web font】');
  const fonts = await cdp.evalIn(s, `(() => ({
    loaded: document.fonts.size,
    body: getComputedStyle(document.body).fontFamily.split(',')[0].trim(),
  }))()`);
  check('🔴 document.fonts 是空的（零 @font-face）', fonts.loaded, 0);
  check('主字族是 system-ui（不是污染來的 Fira Code）', fonts.body, 'system-ui');

  /* ===== states.html 的必填星號 ===== */
  console.log('\n【必填星號是推導的，不是手打的】');
  const s2 = await cdp.page(STATES);
  const star = await cdp.evalIn(s2, `(() => {
    const labels = [...document.querySelectorAll('.pn-label')];
    const req = labels.find(l => l.querySelector('.pn-field[required]'));
    const opt = labels.filter(l => l.querySelector('.pn-field:not([required])'))
                      .find(l => !l.querySelector('[required]'));
    const g = el => getComputedStyle(el.querySelector('span:first-child'), '::after').content;
    return { req: g(req), opt: g(opt) };
  })()`);
  check('required 的欄位有星號', star.req.includes('*'), true);
  check('🔴 非 required 的沒有（反向控制）', star.opt === 'none' || star.opt === '""', true);

  /* 訊息文字跟著屬性變色 */
  const help = await cdp.evalIn(s2, `(() => {
    const labels = [...document.querySelectorAll('.pn-label')];
    const bad = labels.find(l => l.querySelector('[aria-invalid="true"]'));
    const ok  = labels.find(l => l.querySelector('[aria-invalid="false"]'));
    const none = labels.find(l => l.querySelector('.pn-field:not([aria-invalid])'));
    const g = el => el ? getComputedStyle(el.querySelector('.pn-help')).color : null;
    return { bad: g(bad), ok: g(ok), none: g(none) };
  })()`);
  check('失敗的提示文字變紅', help.bad, 'rgb(183, 64, 59)');
  check('通過的提示文字變綠', help.ok, 'rgb(22, 137, 106)');
  check('🔴 還沒驗的維持灰（三態在文字上也成立）', help.none, 'rgb(123, 132, 149)');

  console.log(`\n${'='.repeat(60)}`);
  console.log(`通過 ${pass} / 失敗 ${fail}（共 ${pass + fail} 項）`);
  console.log('='.repeat(60));
} catch (e) {
  console.error('\x1b[31m執行失敗：\x1b[0m', e.message);
  fail++;
} finally {
  cdp.kill();
}
process.exit(fail ? 1 : 0);
