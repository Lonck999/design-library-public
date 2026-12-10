#!/usr/bin/env node
/* _py-claims-2026-11-25.mjs — pin-yield 核心主張（G-23：五支通用驗證器都不量「高度不夠時放棄釘住」）
 *
 * 用法：node scripts/_py-claims-2026-11-25.mjs [bundle 目錄，預設 bundles/pin-yield]
 *   負向控制（_py-negctl）把 bundle 複製到 scratch 再植入，傳那個目錄進來 —— 不改 repo 裡的檔。
 *
 * P1  高度 @media 只出現在 tokens/height.css（文字掃描全部 .css）
 * P2  每條「放棄釘住」門檻（--py-pin: relative 那幾條）的 max-height 數字＝該視窗下 computed --py-floor
 * P3  高度 @media 裡的宣告全部是自訂屬性（分支只換 token）
 * P4  釘不釘：9 個視窗逐一比對預期（捲 400px 後 pin 的 rect.top＝computed top 才算釘住）
 * P5  放棄釘住時舞台高＝地板 − 導覽（681／636／636／512）
 * P6  下一段：釘住時 margin-block-start＝−視窗高（蓋上來）、放棄時＝0
 * P7  遮罩：視窗 ≤959 → 75%／.85，>959 → 45%／.65（量 rect 比例＋background-image 的 alpha）
 * P8  手機直向 ≤600：文案 padding-bottom 25、tagline margin 12；844：38／26
 * P9  釘住的視窗裡文案整塊在 pin 內（頂不出 pin 的上緣、底不出視窗）
 * P10 1280×800 與 390×844 沒有橫向溢出
 * P11 釘住時下一段真的蓋在舞台上：捲到下一段上緣在視窗中間時，elementFromPoint 落在 .py-cover
 * P12 對比：小字 ink-3／page、ink-3／stage、lede 的 computed 字色／cover、tagline ink／照片佔位最暗色，全部 ≥4.5（21px 600 不算 WCAG 大字，不給 3:1 的寬限）
 * P13 reduced-motion 下 .py-btn transition-duration 0s
 * P15 元件輸出：PinYield.Stage() 的 class 結構＝例頁靜態舞台；收到 pinned／height／floor 參數一律 throw
 * P16 門檻那一刻（w×floor）舞台底＝視窗底、CTA 在視窗內；放棄後 pin 頂＝舞台頂（第一版 relative＋top 52 推出一條灰帶，claude -p 看圖抓到）
 * P14 🔴 反事實：平板 1024×700 釘住（原站在這裡放棄 —— 門檻 725 ≠ 地板 680），1024×681 也釘住、1024×680 放棄
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, readFileSync, readdirSync, statSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUNDLE = path.resolve(process.argv[2] || path.join(ROOT, 'bundles/pin-yield'));
const KIT = pathToFileURL(path.join(BUNDLE, 'examples/ui-kit.html')).href;

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9450 + Math.floor(Math.random() * 150);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-pyc-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--allow-file-access-from-files',
  '--headless=new', '--no-first-run', '--window-size=1280,800', '--hide-scrollbars'], { stdio: 'ignore' });
let closed = false;
const kill = () => { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} };
process.on('exit', kill);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { kill(); process.exit(1); });
const sleep = ms => new Promise(r => setTimeout(r, ms));

const results = [];
const claim = (id, ok, detail) => { results.push({ id, ok: !!ok, detail }); console.log(`${ok ? '✓' : '✗'} ${id} ${detail}`); };

try {
  // ── 文字層（P1） ──
  const cssFiles = []; const walkDir = d => { for (const f of readdirSync(d)) { const p = path.join(d, f); if (statSync(p).isDirectory()) walkDir(p); else if (f.endsWith('.css')) cssFiles.push(p); } };
  walkDir(BUNDLE);
  const HQ = /@media[^{]*\((?:max-|min-)?height\b|@media[^{]*height\s*[<>]/;
  const offenders = cssFiles.filter(f => !f.endsWith(path.join('tokens', 'height.css')) && HQ.test(readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')));
  claim('P1', offenders.length === 0 && cssFiles.some(f => f.endsWith(path.join('tokens', 'height.css'))), `高度 @media 只在 tokens/height.css（其他檔命中：${offenders.map(f => path.relative(BUNDLE, f)).join(', ') || '無'}）`);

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
  await view(1280, 800);
  await send('Page.navigate', { url: KIT }); await sleep(1200);

  // P3／P2 門檻表：CSSOM 走訪（@import 進來的也走）
  const branches = await ev(String.raw`(() => {
    const HQ = /\((?:max-|min-)?height\b|height\s*[<>]/i; const out = [];
    const walk = (rs, conds) => { for (const r of rs) {
      if (r.styleSheet) { walk(r.styleSheet.cssRules, conds); continue; }
      if (r.constructor.name === 'CSSMediaRule') { walk(r.cssRules, conds.concat(r.conditionText)); continue; }
      if (r.style && conds.some(c => HQ.test(c))) out.push({ cond: conds.join(' ∧ '), props: [...r.style], pin: r.style.getPropertyValue('--py-pin').trim() });
      if (r.cssRules) walk(r.cssRules, conds);
    } };
    for (const s of document.styleSheets) walk(s.cssRules, []);
    return out;
  })()`);
  const nonCustom = branches.flatMap(b => b.props.filter(p => !p.startsWith('--')).map(p => `${p} @ ${b.cond}`));
  claim('P3', branches.length >= 3 && nonCustom.length === 0, `高度分支 ${branches.length} 條，非自訂屬性宣告 ${nonCustom.length}${nonCustom.length ? '：' + nonCustom.slice(0, 3).join('；') : ''}`);

  const yields = branches.filter(b => b.pin === 'relative');
  /* 🔴 第一版每條只在一個代表寬度量：植入「(min-width:735px) and (max-height:725px)」（一條門檻蓋平板＋桌機）在 1280 量 floor=725 照綠 —— 改成量寬度範圍兩端 */
  const p2 = [];
  for (const b of yields) {
    const mh = +(/max-height:\s*(\d+)px/.exec(b.cond) || [])[1];
    const minW = +(/min-width:\s*(\d+)px/.exec(b.cond) || [, 0])[1]; const maxW = +(/max-width:\s*(\d+)px/.exec(b.cond) || [, 0])[1];
    const land = /landscape/.test(b.cond);
    const ends = [Math.max(minW, land ? mh + 1 : 320), maxW || 1920].filter((w, i, a) => a.indexOf(w) === i);
    for (const w of ends) {
      await view(w, mh, w <= 734);
      const floor = await ev(`getComputedStyle(document.documentElement).getPropertyValue('--py-floor').trim()`);
      const matched = await ev(`matchMedia(${JSON.stringify(b.cond)}).matches`);
      p2.push({ cond: b.cond, w, mh, floor, ok: matched && floor === mh + 'px' });
    }
  }
  claim('P2', yields.length === 3 && p2.every(x => x.ok), `放棄門檻 ${yields.length} 條（量寬度兩端 ${p2.length} 點）：` + p2.map(x => `${x.w}×${x.mh} floor=${x.floor}${x.ok ? '' : '✗'}`).join('；'));

  // 每個視窗的狀態
  const READ = String.raw`(async () => {
    const q = s => document.querySelector(s);
    window.scrollTo(0, 0); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    const stage = q('.py-stage'), pin = q('.py-stage__pin'), scrim = q('.py-stage__scrim'), copy = q('.py-stage__copy'), tag = q('.py-stage__tagline'), cover = q('.py-cover');
    const ps = getComputedStyle(pin);
    window.scrollTo(0, 400); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    const pinTop = pin.getBoundingClientRect().top, pr = pin.getBoundingClientRect(), cr = copy.getBoundingClientRect();
    const pinned = ps.position === 'sticky' && Math.abs(pinTop - parseFloat(ps.top)) < 1.5;
    const res = { vw: innerWidth, vh: innerHeight, pos: ps.position, pinned, stageH: Math.round(stage.getBoundingClientRect().height), pinH: Math.round(pr.height),
      overlap: getComputedStyle(cover).marginBlockStart, scrimRatio: +(scrim.getBoundingClientRect().height / pr.height).toFixed(2), scrimBg: getComputedStyle(scrim).backgroundImage,
      copyPB: getComputedStyle(copy).paddingBlockEnd, tagMB: getComputedStyle(tag).marginBlockEnd,
      copyInPin: cr.top >= pr.top - 0.5 && cr.bottom <= Math.min(pr.bottom, innerHeight) + 0.5, overflowX: document.documentElement.scrollWidth - innerWidth };
    // P11：把下一段上緣捲到視窗中間
    const coverDocTop = cover.getBoundingClientRect().top + scrollY;
    window.scrollTo(0, coverDocTop - innerHeight / 2); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    const ct = cover.getBoundingClientRect().top; const hit = document.elementFromPoint(innerWidth / 2, ct + 10);
    const pinNow = pin.getBoundingClientRect();
    res.coverOnTop = !!hit?.closest('.py-cover'); res.pinUnderCover = pinNow.bottom > ct + 10; // 釘住時 pin 還在下一段的後面
    window.scrollTo(0, 0);
    return res;
  })()`;
  const VIEWS = [
    ['desk-900', 1440, 900, true], ['desk-726', 1440, 726, true], ['desk-725', 1440, 725, false], ['desk-600', 1440, 600, false],
    ['tab-700', 1024, 700, true], ['tab-681', 1024, 681, true], ['tab-680', 1024, 680, false],
    ['phone-844', 390, 844, true], ['phone-600', 390, 600, true],
    ['land-844x390', 844, 390, false], ['land-667x375', 667, 375, false],
  ];
  const S = {};
  for (const [n, w, h, exp] of VIEWS) { await view(w, h, w <= 734); S[n] = { ...(await ev(READ)), exp, w, h }; }
  const p4bad = Object.entries(S).filter(([, r]) => r.pinned !== r.exp);
  claim('P4', p4bad.length === 0, `釘不釘 ${VIEWS.length - p4bad.length}/${VIEWS.length}` + (p4bad.length ? '；錯：' + p4bad.map(([n, r]) => `${n} pinned=${r.pinned}(${r.pos})`).join(' ') : ''));
  const P5 = { 'desk-725': 681, 'desk-600': 681, 'tab-680': 636, 'land-844x390': 636, 'land-667x375': 512 };
  const p5bad = Object.entries(P5).filter(([n, v]) => S[n].stageH !== v);
  claim('P5', p5bad.length === 0, `放棄後舞台高：` + Object.keys(P5).map(n => `${n}=${S[n].stageH}${S[n].stageH === P5[n] ? '' : '✗(' + P5[n] + ')'}`).join(' '));
  const p6bad = Object.entries(S).filter(([, r]) => r.exp ? r.overlap !== `-${r.h}px` || r.vw !== r.w : r.overlap !== '0px');
  claim('P6', p6bad.length === 0, `下一段 margin-block-start（釘＝−vh／放＝0）` + (p6bad.length ? '；錯：' + p6bad.map(([n, r]) => `${n}=${r.overlap}(vh=${r.vh},vw=${r.vw})`).join(' ') : ` ${VIEWS.length}/${VIEWS.length}`));
  const alpha = bg => +((/rgba\(255, 255, 255, ([\d.]+)\)/.exec(bg) || [])[1]);
  const p7bad = Object.entries(S).filter(([, r]) => { const tall = r.vh > 959; return Math.abs(r.scrimRatio - (tall ? .45 : .75)) > .011 || alpha(r.scrimBg) !== (tall ? .65 : .85); });
  claim('P7', p7bad.length === 0 && S['desk-900'].scrimRatio === .75, `遮罩（≤959：75%／.85）` + (p7bad.length ? '；錯：' + p7bad.map(([n, r]) => `${n}=${r.scrimRatio}/${alpha(r.scrimBg)}`).join(' ') : ` ${VIEWS.length}/${VIEWS.length}`));
  claim('P8', S['phone-600'].copyPB === '25px' && S['phone-600'].tagMB === '12px' && S['phone-844'].copyPB === '38px' && S['phone-844'].tagMB === '26px',
    `手機直向文案間距 600=${S['phone-600'].copyPB}/${S['phone-600'].tagMB}、844=${S['phone-844'].copyPB}/${S['phone-844'].tagMB}`);
  const p9bad = Object.entries(S).filter(([, r]) => r.exp && !r.copyInPin);
  claim('P9', p9bad.length === 0, `釘住時文案整塊在 pin 內` + (p9bad.length ? '；錯：' + p9bad.map(([n]) => n).join(' ') : ''));
  /* 🔴 第一版量 scrollWidth − innerWidth：mobile 模擬下內容超寬時 innerWidth 自己長到 413（縮小顯示）⇒ 差永遠 0，P6 的 vw=413 才抓到 —— 改成跟模擬寬度比 */
  await view(1280, 800); const o1 = await ev('document.documentElement.scrollWidth') - 1280;
  await view(390, 844, true); const o2 = Math.max(await ev('document.documentElement.scrollWidth'), await ev('innerWidth')) - 390;
  claim('P10', o1 <= 0 && o2 <= 0, `橫向溢出 1280=${o1} 390=${o2}`);
  const p11bad = Object.entries(S).filter(([, r]) => r.exp && !(r.coverOnTop && r.pinUnderCover));
  claim('P11', p11bad.length === 0, `釘住時下一段蓋在舞台上` + (p11bad.length ? '；錯：' + p11bad.map(([n, r]) => `${n} hit=${r.coverOnTop} under=${r.pinUnderCover}`).join(' ') : ''));

  // P12 對比
  const cr = await ev(String.raw`(() => {
    const v = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
    const hex = h => { h = h.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255); };
    const lum = c => { const [r, g, b] = c.map(x => x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
    const ratio = (a, b) => { const [x, y] = [lum(hex(a)), lum(hex(b))].sort((p, q) => q - p); return +((x + .05) / (y + .05)).toFixed(2); };
    return { small: ratio(v('--py-ink-3'), v('--py-page')), smallStage: ratio(v('--py-ink-3'), v('--py-stage')), lede: ratio(getComputedStyle(document.querySelector('.py-lede')).color.match(/\d+/g).slice(0,3).map(n => (+n).toString(16).padStart(2,'0')).join(''), v('--py-cover')), tag: ratio(v('--py-ink'), v('--py-photo-b')),
      ledeSize: getComputedStyle(document.querySelector('.py-lede')).fontSize, ledeW: getComputedStyle(document.querySelector('.py-lede')).fontWeight };
  })()`);
  claim('P12', cr.small >= 4.5 && cr.smallStage >= 4.5 && cr.lede >= 4.5 && cr.tag >= 4.5,
    `ink-3/page ${cr.small}、ink-3/stage ${cr.smallStage}、lede 實際字色/cover ${cr.lede}（lede ${cr.ledeSize} ${cr.ledeW}）、ink/照片最暗色 ${cr.tag}`);

  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await view(1280, 800);
  const td = await ev(`getComputedStyle(document.querySelector('.py-btn')).transitionDuration`);
  claim('P13', /^0s(, 0s)*$/.test(td), `reduced-motion transition-duration=${td}`);
  claim('P14', S['tab-700'].pinned && S['tab-681'].pinned && !S['tab-680'].pinned, `平板 700 pinned=${S['tab-700'].pinned}、681=${S['tab-681'].pinned}、680=${S['tab-680'].pinned}（原站 700 已放棄）`);
  /* P16：門檻那一刻構圖剛好填滿一個視窗；放棄後 pin 貼著舞台頂（不被 top 往下推） */
  const p16 = [];
  for (const [w, h, m] of [[1440, 725, false], [1024, 680, false], [667, 560, true], [1440, 600, false], [844, 390, true]]) {
    await view(w, h, m);
    p16.push({ w, h, ...(await ev(String.raw`(() => { window.scrollTo(0, 0); const st = document.querySelector('.py-stage').getBoundingClientRect(), pn = document.querySelector('.py-stage__pin').getBoundingClientRect(), cta = document.querySelector('.py-stage__ctas').getBoundingClientRect();
      return { stBottom: Math.round(st.bottom), band: Math.round(pn.top - st.top), ctaIn: cta.bottom <= innerHeight + 0.5, vh: innerHeight }; })()`)) });
  }
  const p16bad = p16.filter(r => r.band !== 0 || ((r.h === 725 || r.h === 680 || r.h === 560) && (Math.abs(r.stBottom - r.h) > 1 || !r.ctaIn)));
  claim('P16', p16bad.length === 0, `門檻視窗舞台底＝視窗底、pin 與舞台頂差 0：` + p16.map(r => `${r.w}×${r.h} 底${r.stBottom} 差${r.band}${r.ctaIn ? '' : ' CTA出界'}`).join('；'));

  const p15 = await ev(String.raw`(() => {
    const sig = el => [...el.querySelectorAll('*')].map(e => e.tagName + '.' + [...e.classList].sort().join('.')).join(' ');
    const host = document.createElement('div'); host.innerHTML = window.PinYield.Stage({ mark: 'Pin Yield', tagline: 'x' });
    const same = sig(host.firstElementChild) === sig(document.querySelector('.py-stage'));
    const thrown = window.PinYield.FORBIDDEN.filter(k => { try { window.PinYield.Stage({ [k]: true }); return false; } catch { return true; } });
    return { same, thrown: thrown.length, total: window.PinYield.FORBIDDEN.length, has: ['pinned', 'height', 'floor'].every(k => window.PinYield.FORBIDDEN.includes(k)) };
  })()`);
  claim('P15', p15.same && p15.has && p15.thrown === p15.total, `Stage() 結構＝例頁 ${p15.same}；禁用參數 throw ${p15.thrown}/${p15.total}`);
} catch (e) {
  claim('RUN', false, `腳本崩潰：${e.message}`);
}
const reds = results.filter(r => !r.ok).map(r => r.id);
console.log(`\n${results.length - reds.length}/${results.length}  REDS=${reds.join(',') || '-'}`);
kill();
process.exit(reds.length ? 1 : 0);
