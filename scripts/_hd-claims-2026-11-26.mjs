#!/usr/bin/env node
/* _hd-claims-2026-11-26.mjs — headroom-rung 核心主張（通用驗證器都不量「視窗夠高才釘」）
 *
 * 用法：node scripts/_hd-claims-2026-11-26.mjs [bundle 目錄，預設 bundles/headroom-rung]
 *   負向控制（_hd-negctl）把 bundle 複製到 scratch 再植入，傳那個目錄進來 —— 不改 repo 裡的檔。
 *
 * H1  高度 @media 只出現在 tokens/height.css（文字掃描全部 .css，去註解）
 * H2  每條高度 @media 是 min-height（mobile-first），數字＝它打開的那一層的 --hd-h-*（computed，量 rem→px）；md／lg／xl／2xl 四層都有、各一條
 * H3  高度 @media 裡只有 :root、只有自訂屬性（分支只換開關 token）
 * H4  修飾類 .hd-m-* 18 條規則都不在任何 @media 裡；layout.css 除了 prefers-reduced-motion 沒有任何 @media
 * H5  breadcrumb（sticky-top-on-md）釘不釘：12 個視窗逐一比對「h ≥ 640」（捲動容器捲 400 後 rect.top − 容器 top ＝ 0 才算釘）
 * H6  釘住才有的裝飾跟同一個開關：釘＝padding-block-end 16／陰影 alpha .2／z 300／高 53；不釘＝0／0／高 37
 * H7  action bar（sticky-bottom-on-lg）：h ≥ 768 時捲 0 就貼在容器底；767 以下排在最後（捲 0 時在容器外）
 * H8  元件 JS：Section({stickyTop:'md',kind:'breadcrumb'}) 的 class＝例頁那一塊；FORBIDDEN 全部 throw；尺標外的名字（'650px'）throw；
 *     去掉註解與 FORBIDDEN 那行後，原始碼沒有 innerHeight／matchMedia／ResizeObserver／clientHeight
 * H9  中介 token 不繼承：在釘住的 breadcrumb 裡插一個沒掛修飾類的 .hd-section ⇒ position static、陰影 alpha 0
 * H10 toolbar：visible-on-lg 在 768 是 flex、767 是 none；hidden-on-lg 相反
 * H11 1280×800 與 390×844 沒有橫向溢出（跟模擬寬度常數比，G-224③）
 * H12 對比：ink／surface、ink-2／surface、ink-2／canvas（側欄連結）、link／surface、on-brand／brand、on-brand／brand-hover、brand／surface（secondary 字）≥ 4.5
 * H13 reduced-motion 下 .hd-btn transition-duration 0s
 * H14 🔴 對照原站：captures/room-rung/_rr-orig.json 的每個視窗，本份 breadcrumb 釘不釘＝原站；捲動容器高＝原站 scrollerH（±1）
 * H15 盒子貼在哪（G-224②）：釘住時捲 400 後 breadcrumb 頂＝容器頂（差 0）；不釘時 breadcrumb 跟著捲走 400；捲 0 時標題區頂＝breadcrumb 底
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, readFileSync, readdirSync, statSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUNDLE = path.resolve(process.argv[2] || path.join(ROOT, 'bundles/headroom-rung'));
const KIT = pathToFileURL(path.join(BUNDLE, 'examples/ui-kit.html')).href;
const ORIG = JSON.parse(readFileSync(path.join(ROOT, 'captures/room-rung/_rr-orig.json'), 'utf8'));

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9250 + Math.floor(Math.random() * 150);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-hdc-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--allow-file-access-from-files',
  '--headless=new', '--no-first-run', '--window-size=1280,800', '--hide-scrollbars'], { stdio: 'ignore' });
let closed = false;
const kill = () => { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} };
process.on('exit', kill);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { kill(); process.exit(1); });
const sleep = ms => new Promise(r => setTimeout(r, ms));

const results = [];
const claim = (id, ok, detail) => { results.push({ id, ok: !!ok, detail }); console.log(`${ok ? '✓' : '✗'} ${id} ${detail}`); };
const stripC = s => s.replace(/\/\*[\s\S]*?\*\//g, '');

try {
  // ── 文字層 ──
  const cssFiles = []; const walkDir = d => { for (const f of readdirSync(d)) { const p = path.join(d, f); if (statSync(p).isDirectory()) walkDir(p); else if (f.endsWith('.css')) cssFiles.push(p); } };
  walkDir(BUNDLE);
  const HQ = /@media[^{]*\((?:max-|min-)?height\b|@media[^{]*height\s*[<>]/;
  const offenders = cssFiles.filter(f => !f.endsWith(path.join('tokens', 'height.css')) && HQ.test(stripC(readFileSync(f, 'utf8'))));
  claim('H1', offenders.length === 0 && cssFiles.some(f => f.endsWith(path.join('tokens', 'height.css'))), `高度 @media 只在 tokens/height.css（其他檔命中：${offenders.map(f => path.relative(BUNDLE, f)).join(', ') || '無'}）`);
  const layoutTxt = stripC(readFileSync(path.join(BUNDLE, 'components/layout.css'), 'utf8'));
  const layoutMedia = [...layoutTxt.matchAll(/@media([^{]*)\{/g)].map(m => m[1].trim()).filter(c => !/^\(prefers-reduced-motion: reduce\)$/.test(c));

  const jsSrc = readFileSync(path.join(BUNDLE, 'components/components.bundle.js'), 'utf8');
  const jsCode = stripC(jsSrc).split('\n').filter(l => !/var FORBIDDEN = /.test(l)).join('\n');
  const jsBad = (jsCode.match(/innerHeight|matchMedia|ResizeObserver|clientHeight/g) || []);

  // ── 瀏覽器 ──
  let wsu; for (let i = 0; i < 60 && !wsu; i++) { try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); wsu = l.find(x => x.type === 'page')?.webSocketDebuggerUrl; } catch {} if (!wsu) await sleep(300); }
  if (!wsu) throw new Error('no chrome');
  const sock = new WebSocket(wsu); await new Promise(r => sock.addEventListener('open', r));
  let id = 0; const pend = new Map();
  sock.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result?.result?.value; };
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }, { name: 'prefers-reduced-motion', value: 'no-preference' }] });
  const view = async (w, h, mobile = false) => { await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile }); await sleep(250); };
  await view(1440, 900);
  await send('Page.navigate', { url: KIT }); await sleep(1200);

  const cssom = await ev(String.raw`(() => {
    const HQ = /\((?:max-|min-)?height\b|height\s*[<>]/i; const branches = []; const mods = [];
    const walk = (rs, conds) => { for (const r of rs) {
      if (r.styleSheet) { walk(r.styleSheet.cssRules, conds); continue; }
      if (r.constructor.name === 'CSSMediaRule') { walk(r.cssRules, conds.concat(r.conditionText)); continue; }
      if (r.style && conds.some(c => HQ.test(c))) branches.push({ cond: conds.join(' ∧ '), sel: r.selectorText, props: [...r.style], rooms: [...r.style].filter(p => /^--hd-room-/.test(p)).map(p => p.slice(10)) });
      if (r.selectorText && /\.hd-m-/.test(r.selectorText)) mods.push({ sel: r.selectorText, inMedia: conds.length > 0 });
      if (r.cssRules) walk(r.cssRules, conds);
    } };
    for (const s of document.styleSheets) walk(s.cssRules, []);
    return { branches, mods };
  })()`);
  const B = cssom.branches;
  const nonCustom = B.flatMap(b => b.props.filter(p => !p.startsWith('--')).map(p => `${p} @ ${b.cond}`));
  const nonRoot = B.filter(b => b.sel !== ':root').map(b => b.sel);
  claim('H3', B.length >= 4 && nonCustom.length === 0 && nonRoot.length === 0, `高度分支 ${B.length} 條，非自訂屬性 ${nonCustom.length}、非 :root 選擇器 ${nonRoot.length}${nonRoot.length ? '（' + nonRoot.slice(0, 2).join('；') + '）' : ''}${nonCustom.length ? '（' + nonCustom.slice(0, 2).join('；') + '）' : ''}`);

  const h2 = [];
  for (const b of B) {
    const m = /min-height:\s*([\d.]+)rem/.exec(b.cond); const isMax = /max-height/.test(b.cond);
    const rung = b.rooms.length === 1 ? b.rooms[0] : null;
    const tokRem = rung ? await ev(`getComputedStyle(document.documentElement).getPropertyValue('--hd-h-${rung}').trim()`) : null;
    h2.push({ cond: b.cond, rung, rem: m ? +m[1] : null, tok: tokRem, ok: !!m && !isMax && !!rung && tokRem === `${+m[1]}rem` });
  }
  const rungs = h2.map(x => x.rung).sort().join(',');
  claim('H2', h2.length === 4 && h2.every(x => x.ok) && rungs === ['2xl', 'lg', 'md', 'xl'].sort().join(','), `min-height 門檻 ${h2.length} 條：` + h2.map(x => `${x.rung}=${x.rem}rem/token ${x.tok}${x.ok ? '' : '✗'}`).join('；'));
  const modsInMedia = cssom.mods.filter(m => m.inMedia);
  claim('H4', cssom.mods.length === 18 && modsInMedia.length === 0 && layoutMedia.length === 0, `修飾類 ${cssom.mods.length} 條、在 @media 裡 ${modsInMedia.length}；layout.css 其他 @media ${layoutMedia.length}${layoutMedia.length ? '（' + layoutMedia.join('；') + '）' : ''}`);

  // 每個視窗的狀態
  const READ = String.raw`(async () => {
    const q = s => document.querySelector(s); const raf = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    const sc = q('.hd-main'), bc = q('.hd-section--breadcrumb'), title = bc.nextElementSibling, bar = q('section[aria-label="Actions"]');  /* 🔴 第一版用修飾類選它：負向控制把修飾類改成 md 時 selector 落空 ⇒ RUN 崩潰、H7 根本沒量到 */
    const vis = q('.hd-m-visible-on-lg-height'), hid = q('.hd-m-hidden-on-lg-height');
    sc.scrollTop = 0; await raf();
    const cs = getComputedStyle(bc); const s0 = sc.getBoundingClientRect();
    const top0 = bc.getBoundingClientRect().top - s0.top, bcBottom0 = bc.getBoundingClientRect().bottom, titleTop0 = title.getBoundingClientRect().top;
    const barR = bar.getBoundingClientRect(); const barStuck = Math.abs(barR.bottom - (s0.top + sc.clientHeight)) < 1 && getComputedStyle(bar).position === 'sticky';
    const barAfter = barR.top >= s0.top + sc.clientHeight - 0.5;
    const res = { pos: cs.position, padB: cs.paddingBlockEnd, shadow: cs.boxShadow, z: cs.zIndex, bcH: Math.round(bc.getBoundingClientRect().height),
      scH: sc.clientHeight, barStuck, barAfter, vis: getComputedStyle(vis).display, hid: getComputedStyle(hid).display,
      titleGap: Math.round(titleTop0 - bcBottom0) };
    sc.scrollTop = 400; await raf();
    res.moved = sc.scrollTop; res.top0 = Math.round(top0); res.top1 = Math.round(bc.getBoundingClientRect().top - sc.getBoundingClientRect().top);
    res.stuck = res.moved >= 300 && Math.abs(res.top1) < 1;
    sc.scrollTop = 0;
    return res;
  })()`;
  const VIEWS = [[1440, 900], [1440, 768], [1440, 767], [1440, 641], [1440, 640], [1440, 639], [1440, 560], [1024, 640], [1024, 639], [390, 844], [390, 639], [844, 390]];
  const S = {};
  for (const [w, h] of VIEWS) { await view(w, h, w < 600); S[`${w}x${h}`] = { ...(await ev(READ)), w, h }; }
  const e = Object.entries(S);
  const h5bad = e.filter(([, r]) => r.stuck !== (r.h >= 640));
  claim('H5', h5bad.length === 0, `breadcrumb 釘不釘（h≥640）${e.length - h5bad.length}/${e.length}` + (h5bad.length ? '；錯：' + h5bad.map(([n, r]) => `${n} stuck=${r.stuck}(${r.pos},top1=${r.top1},moved=${r.moved})`).join(' ') : ''));
  const alpha = s => { const m = /rgba\(41, 41, 41, ([\d.]+)\)/.exec(s); return m ? +m[1] : (/rgb\(41, 41, 41\)/.test(s) ? 1 : null); };
  /* 高度對照原站同一視窗的 breadcrumb 高（_rr-orig h）：390 寬換兩行 ⇒ 74／58，不是 53／37 —— 第一版寫死 53／37，390 兩點紅，查原站才知道原站也是 74／58 */
  const oh = n => ORIG.views[n]?.h;
  const h6bad = e.filter(([n, r]) => r.h >= 640
    ? !(r.padB === '16px' && alpha(r.shadow) === .2 && r.z === '300' && r.bcH === oh(n) && r.bcH - 16 === ORIG.views[n.replace(/x\d+$/, 'x639')]?.h)
    : !(r.padB === '0px' && alpha(r.shadow) === 0 && r.bcH === oh(n)));
  claim('H6', h6bad.length === 0, `釘住裝飾（pad 16／α .2／z 300 vs 0／0；高＝原站同視窗、釘＝不釘＋16）` + (h6bad.length ? '；錯：' + h6bad.map(([n, r]) => `${n} pad=${r.padB} α=${alpha(r.shadow)} z=${r.z} h=${r.bcH}`).join(' ') : ` ${e.length}/${e.length}`));
  const h7bad = e.filter(([, r]) => r.h >= 768 ? !r.barStuck : (r.barStuck || !r.barAfter));
  claim('H7', h7bad.length === 0, `action bar 底部釘（h≥768）` + (h7bad.length ? '；錯：' + h7bad.map(([n, r]) => `${n} stuck=${r.barStuck} after=${r.barAfter}`).join(' ') : ` ${e.length}/${e.length}`));
  const h10bad = e.filter(([, r]) => r.h >= 768 ? !(r.vis === 'flex' && r.hid === 'none') : !(r.vis === 'none' && r.hid === 'flex'));
  claim('H10', h10bad.length === 0, `toolbar visible／hidden-on-lg` + (h10bad.length ? '；錯：' + h10bad.map(([n, r]) => `${n} vis=${r.vis} hid=${r.hid}`).join(' ') : ` ${e.length}/${e.length}（768 展開、767 收）`));
  const h14 = Object.entries(ORIG.views).map(([n, o]) => ({ n, o, m: S[n] })).filter(x => x.m);
  const h14bad = h14.filter(x => x.m.stuck !== x.o.stuck || Math.abs(x.m.scH - x.o.scrollerH) > 1);
  claim('H14', h14.length === Object.keys(ORIG.views).length && h14bad.length === 0, `對照原站 ${h14.length - h14bad.length}/${h14.length}（釘不釘＋捲動容器高）` + (h14bad.length ? '；錯：' + h14bad.map(x => `${x.n} 本份 ${x.m.stuck}/${x.m.scH} 原站 ${x.o.stuck}/${x.o.scrollerH}`).join(' ') : ''));
  const h15bad = e.filter(([, r]) => (r.h >= 640 ? r.top1 !== 0 : r.top1 !== r.top0 - 400) || r.top0 !== 0 || r.titleGap !== 0);
  claim('H15', h15bad.length === 0, `盒子位置（釘：捲後頂差 0；不釘：跟著走 400；標題區緊接 breadcrumb）` + (h15bad.length ? '；錯：' + h15bad.map(([n, r]) => `${n} top0=${r.top0} top1=${r.top1} gap=${r.titleGap}`).join(' ') : ` ${e.length}/${e.length}`));

  // H9 不繼承
  await view(1440, 900);
  const h9 = await ev(String.raw`(() => { const bc = document.querySelector('.hd-section--breadcrumb'); const n = document.createElement('section'); n.className = 'hd-section'; n.textContent = 'nested'; bc.appendChild(n);
    const cs = getComputedStyle(n); const r = { outer: getComputedStyle(bc).position, pos: cs.position, shadow: cs.boxShadow, room: cs.getPropertyValue('--hd-room').trim() }; n.remove(); return r; })()`);
  claim('H9', h9.outer === 'sticky' && h9.pos === 'static' && alpha(h9.shadow) === 0, `釘住的 breadcrumb 裡的巢狀區塊：外層 ${h9.outer}、內層 ${h9.pos}、α ${alpha(h9.shadow)}、--hd-room ${h9.room}`);

  // H8 元件 JS
  const h8 = await ev(String.raw`(() => {
    const H = window.HeadroomRung; const host = document.createElement('div');
    host.innerHTML = H.Section({ stickyTop: 'md', kind: 'breadcrumb', label: 'Breadcrumb' });
    const want = [...document.querySelector('.hd-section--breadcrumb').classList].sort().join(' ');
    const got = [...host.firstElementChild.classList].sort().join(' ');
    const bar = document.createElement('div'); bar.innerHTML = H.Section({ stickyBottom: 'lg' });
    const barOk = [...bar.firstElementChild.classList].sort().join(' ') === [...document.querySelector('section[aria-label="Actions"]').classList].sort().join(' ');
    const thrown = H.FORBIDDEN.filter(k => { try { H.Section({ [k]: 640 }); return false; } catch { return true; } });
    let bad = false; try { H.Section({ stickyTop: '650px' }); } catch { bad = true; }
    return { same: got === want, got, want, barOk, thrown: thrown.length, total: H.FORBIDDEN.length, has: ['height', 'innerHeight', 'pinned'].every(k => H.FORBIDDEN.includes(k)), bad };
  })()`);
  claim('H8', h8.same && h8.barOk && h8.has && h8.thrown === h8.total && h8.bad && jsBad.length === 0,
    `Section() class＝例頁 ${h8.same}${h8.same ? '' : `（${h8.got} ≠ ${h8.want}）`}、底部 ${h8.barOk}；禁用參數 throw ${h8.thrown}/${h8.total}；尺標外 throw ${h8.bad}；原始碼讀高度 ${jsBad.length}${jsBad.length ? '（' + jsBad.join(',') + '）' : ''}`);

  // H11
  /* 🔴 第一版只量 document：植入卡片 minmax(420px) 在 390 寬照綠 —— 溢出發生在捲動容器 .hd-main 裡面（它自己 overflow: auto），document 看不到。
     改成兩層都量；表格的 .hd-table-wrap 是刻意的橫向捲動，不在 .hd-main 的 scrollWidth 裡 */
  const ox = `(() => { const m = document.querySelector('.hd-main'); return { doc: document.documentElement.scrollWidth, main: m.scrollWidth - m.clientWidth }; })()`;
  await view(1280, 800); const x1 = await ev(ox); const o1 = x1.doc - 1280;
  await view(390, 844, true); const x2 = await ev(ox); const o2 = Math.max(x2.doc, await ev('innerWidth')) - 390;
  claim('H11', o1 <= 0 && o2 <= 0 && x1.main <= 0 && x2.main <= 0, `橫向溢出 document 1280=${o1} 390=${o2}；捲動容器 1280=${x1.main} 390=${x2.main}`);

  // H12 對比
  await view(1440, 900);
  const cr = await ev(String.raw`(() => {
    const v = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
    const hex = h => { h = h.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255); };
    const lum = c => { const [r, g, b] = c.map(x => x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
    const ratio = (a, b) => { const [x, y] = [lum(hex(v(a))), lum(hex(v(b)))].sort((p, q) => q - p); return +((x + .05) / (y + .05)).toFixed(2); };
    return { ink: ratio('--hd-ink', '--hd-surface'), ink2: ratio('--hd-ink-2', '--hd-surface'), ink2c: ratio('--hd-ink-2', '--hd-canvas'), link: ratio('--hd-link', '--hd-surface'),
      onb: ratio('--hd-on-brand', '--hd-brand'), onbh: ratio('--hd-on-brand', '--hd-brand-hover'), brand: ratio('--hd-brand', '--hd-surface') };
  })()`);
  claim('H12', Object.values(cr).every(x => x >= 4.5), Object.entries(cr).map(([k, x]) => `${k} ${x}`).join('、'));

  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await view(1280, 800);
  const td = await ev(`getComputedStyle(document.querySelector('.hd-btn')).transitionDuration`);
  claim('H13', /^0s(, 0s)*$/.test(td), `reduced-motion transition-duration=${td}`);
} catch (e) {
  claim('RUN', false, `腳本崩潰：${e.message}`);
}
const reds = results.filter(r => !r.ok).map(r => r.id);
console.log(`\n${results.length - reds.length}/${results.length}  REDS=${reds.join(',') || '-'}`);
kill();
process.exit(reds.length ? 1 : 0);
