#!/usr/bin/env node
/* _es-claims-2026-11-23.mjs — edge-swap 核心主張（真瀏覽器渲染 examples/ui-kit.html）
 *
 * 🔴 數量＝例頁實數（G-221，斷言一律 ===）：
 *    導覽頂層連結 11 ＝ 品牌 1 ＋ 項目 8（المتجر、Mac、iPad、iPhone、Watch、AirPods、الترفيه、الدعم）＋ 搜尋 1 ＋ 購物袋 1
 *    圖示區每欄 7 ＝ 有方向 3（chevron、back、arrow）＋ 無方向 4（search、bag、close、play）
 *    方向 token 規則 2 ＝ `:root, [dir="ltr"]` ＋ `[dir="rtl"]`（tokens/direction.css）
 * 每條主張包 safe(id, fn)：例外 ⇒ 那條紅並印訊息，不准整支崩（G-221②）。
 * 注入／hover 後讀 computed 前一律 noTrans（G-219③）。量原站用 setEmulatedMedia（G-218②）。
 *
 *  E1  [dir]／:dir() 選擇器只出現在 tokens/direction.css，且恰好 2 條
 *  E2  components/layout.css 沒有物理左右（left:／right:／*-left／*-right／text-align left|right／float left|right）
 *  E3  computed token：RTL 頁 html --es-factor=-1、--es-start=right；LTR 欄 1／left
 *  E4  [dir="rtl"] 規則裡 --es-safe-start 取 inset-right、--es-safe-end 取 inset-left（靜態；本機無法模擬瀏海）
 *  E5  「了解更多」hover：RTL 圖示 translate -4px、LTR +4px
 *  E6  子選單 transform-origin：RTL 在右緣（x = 盒寬）、LTR 在 0
 *  E7  點狀分頁 data-shift=start 的 keyframes 起點：RTL -16px、LTR +16px
 *  E8  圖示：RTL 欄 3 個有方向的 scale -1、4 個無方向不翻；LTR 欄 7 個全不翻
 *  E9  孤島：橫幅 direction ltr、--es-factor 1、關閉鈕在物理右側（離視窗右緣 ≤ 20px）
 *  E10 元件 JS 收到 rtl／dir／flip 參數就 throw；LocaleBanner 沒給 dir 就 throw
 *  E11 把 html 換成 dir=ltr：導覽頂層 11 個連結全部鏡像（中心 x ≈ W − 原 x，±3px）
 *  E12 阿拉伯文導覽 letter-spacing 0；英文欄 -0.01em（12px ⇒ -0.12px）
 *  E13 （保留編號）
 *  E14 麵包屑分隔：RTL 頁尾 ::before scale -1、LTR 欄不翻
 *  E15 子選單陰影 X：RTL -3px、LTR 3px
 *  E16 prefers-reduced-motion: reduce ⇒ 了解更多圖示 transition 0s、點狀分頁 animation none
 * 用法：node scripts/_es-claims-2026-11-23.mjs [bundle 路徑]    輸出最後一行 REDS=<id,…>
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, readFileSync, readdirSync, statSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BD = process.argv[2] ? path.resolve(process.argv[2]) : path.join(ROOT, 'bundles/edge-swap');
const KIT = pathToFileURL(path.join(BD, 'examples/ui-kit.html')).href;

const results = []; const reds = [];
const ok = (id, pass, msg) => { results.push([id, pass, msg]); if (!pass) reds.push(id); console.log(`${pass ? '✓' : '✗'} ${id}  ${msg}`); };
const safe = async (id, fn) => { try { await fn(); } catch (e) { ok(id, false, '例外：' + String(e.message || e).slice(0, 160)); } };

/* ── 靜態主張 ── */
const cssFiles = []; const walk = d => { for (const f of readdirSync(d)) { const p = path.join(d, f); if (statSync(p).isDirectory()) walk(p); else if (f.endsWith('.css')) cssFiles.push(p); } };
walk(BD);
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
await safe('E1', () => {
  const hits = {};
  for (const f of cssFiles) {
    const css = strip(readFileSync(f, 'utf8'));
    const sels = [...css.matchAll(/([^{}]+)\{/g)].map(m => m[1].trim()).filter(s => /\[dir\b|:dir\(/.test(s) && !s.startsWith('@'));
    if (sels.length) hits[path.relative(BD, f)] = sels.length;
  }
  const keys = Object.keys(hits);
  ok('E1', keys.length === 1 && keys[0] === 'tokens/direction.css' && hits[keys[0]] === 2, JSON.stringify(hits));
});
await safe('E2', () => {
  const css = strip(readFileSync(path.join(BD, 'components/layout.css'), 'utf8'));
  const re = /(?:^|[;{\s])(?:left|right)\s*:|(?:margin|padding|border)-(?:left|right)\b|(?:^|[;{\s])inset\s*:|text-align\s*:\s*(?:left|right)\b|float\s*:\s*(?:left|right)\b|border-(?:top|bottom)-(?:left|right)-radius/g;
  const m = css.match(re) || [];
  ok('E2', m.length === 0, `物理左右 ${m.length} 處 ${m.slice(0, 4).join(' ')}`);
});
await safe('E4', () => {
  const css = strip(readFileSync(path.join(BD, 'tokens/direction.css'), 'utf8'));
  const rtl = /\[dir="rtl"\]\s*\{([^}]*)\}/.exec(css)?.[1] || '';
  const ltr = /\[dir="ltr"\]\s*\{([^}]*)\}/.exec(css)?.[1] || '';
  const g = (b, k) => (new RegExp(k + '\\s*:\\s*([^;]+)').exec(b) || [])[1] || '';
  const pass = /inset-right/.test(g(rtl, '--es-safe-start')) && /inset-left/.test(g(rtl, '--es-safe-end')) && /inset-left/.test(g(ltr, '--es-safe-start')) && /inset-right/.test(g(ltr, '--es-safe-end'));
  ok('E4', pass, `rtl start=${g(rtl, '--es-safe-start')} end=${g(rtl, '--es-safe-end')}`);
});
await safe('E10', () => {
  const req = createRequire(import.meta.url); const P = path.join(BD, 'components/components.bundle.js'); delete req.cache?.[P];
  const S = req(P);
  const throws = f => { try { f(); return false; } catch { return true; } };
  const t = [
    throws(() => S.Tile({ headline: 'x', rtl: true })),
    throws(() => S.Icon('chevron', { flip: true })),
    throws(() => S.GlobalNav({ label: 'n', searchLabel: 's', bagLabel: 'b', dir: 'rtl' })),
    throws(() => S.LocaleBanner({ lang: 'zh-Hant', text: 't', closeLabel: 'c' })),
    !throws(() => S.Tile({ headline: 'x' })),
  ];
  ok('E10', t.every(Boolean), JSON.stringify(t));
});

/* ── 瀏覽器 ── */
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9750 + Math.floor(Math.random() * 150);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-esc-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--headless=new', '--no-first-run', '--window-size=1280,900', '--hide-scrollbars', '--allow-file-access-from-files'], { stdio: 'ignore' });
let closed = false;
const kill = () => { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} };
process.on('exit', kill);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { kill(); process.exit(1); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function ws() { for (let i = 0; i < 60; i++) { try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); const p = l.find(x => x.type === 'page'); if (p) return p.webSocketDebuggerUrl; } catch {} await sleep(300); } throw new Error('no chrome'); }
const sock = new WebSocket(await ws()); await new Promise(r => sock.addEventListener('open', r));
let id = 0; const pend = new Map();
sock.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || 'eval error'); return r.result?.result?.value; };
await send('Page.enable'); await send('Runtime.enable'); await send('DOM.enable'); await send('CSS.enable');
const load = async (media = []) => {
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }, ...media] });
  await send('Page.navigate', { url: KIT }); await sleep(1200);
  await ev(`(()=>{ const s=document.createElement('style'); s.id='__nt'; document.head.append(s); window.__noTrans=on=>{ s.textContent = on ? '*,*::before,*::after{transition:none!important}' : ''; }; })()`);
};
/* 🔴 DOM.getDocument 會讓先前的 nodeId 與 forcePseudoState 失效 ⇒ 一次查完全部再 force（第一輪 E5 RTL 讀到 none 就是這個） */
const hover = async (...sels) => {
  const doc = await send('DOM.getDocument', { depth: -1 });
  for (const sel of sels) {
    const q = await send('DOM.querySelector', { nodeId: doc.result.root.nodeId, selector: sel });
    if (!q.result?.nodeId) throw new Error('hover 找不到 ' + sel);
    await send('CSS.forcePseudoState', { nodeId: q.result.nodeId, forcedPseudoClasses: ['hover'] });
  }
};
await load();
console.log('  matchMedia dark =', await ev(`matchMedia('(prefers-color-scheme: dark)').matches`));

await safe('E3', async () => {
  const r = await ev(`(()=>{ const g=(el,k)=>getComputedStyle(el).getPropertyValue(k).trim(); const l=document.querySelector('.kit-mirror-col[data-col=ltr]');
    return { rf: g(document.documentElement,'--es-factor'), rs: g(document.documentElement,'--es-start'), lf: g(l,'--es-factor'), ls: g(l,'--es-start') }; })()`);
  ok('E3', r.rf === '-1' && r.rs === 'right' && r.lf === '1' && r.ls === 'left', JSON.stringify(r));
});
await safe('E5', async () => {
  await ev('__noTrans(true)');
  await hover('main .es-more', '.kit-mirror-col[data-col=ltr] .es-more');
  const r = await ev(`(()=>({ rtl: getComputedStyle(document.querySelector('main .es-more .es-icon')).translate, ltr: getComputedStyle(document.querySelector('.kit-mirror-col[data-col=ltr] .es-more .es-icon')).translate }))()`);
  ok('E5', r.rtl === '-4px' && r.ltr === '4px', JSON.stringify(r));
});
await safe('E6', async () => {
  const r = await ev(`(()=>{ const f=document.querySelector('.es-nav .es-flyout'); const l=document.querySelector('.kit-mirror-col[data-col=ltr] .es-flyout'); const w=f.offsetWidth;
    return { rtl: getComputedStyle(f).transformOrigin, w, ltr: getComputedStyle(l).transformOrigin }; })()`);
  ok('E6', r.rtl.startsWith(r.w + 'px') && r.ltr.startsWith('0px'), JSON.stringify(r));
});
await safe('E7', async () => {
  const r = await ev(`(async()=>{ const read = nav => { nav.setAttribute('data-shift','start'); const d=nav.querySelector('.es-dotnav__dot'); const a=d.getAnimations()[0]; if(!a) return 'no-anim'; a.pause(); a.currentTime=0; const v=getComputedStyle(d).translate; a.cancel(); nav.removeAttribute('data-shift'); return v; };
    return { rtl: read(document.querySelector('main .es-dotnav')), ltr: read(document.querySelector('.kit-mirror-col[data-col=ltr] .es-dotnav')) }; })()`);
  ok('E7', r.rtl === '-16px' && r.ltr === '16px', JSON.stringify(r));
});
await safe('E8', async () => {
  const r = await ev(`(()=>{ const col=d=>[...document.querySelectorAll('#kit-icons [data-col='+d+'] li')].map(li=>({n:li.dataset.icon, s:getComputedStyle(li.querySelector('svg')).scale}));
    return { rtl: col('rtl'), ltr: col('ltr') }; })()`);
  const DIR = ['chevron', 'back', 'arrow'];
  const flipped = x => /^-1/.test(x.s);
  const rtlDir = r.rtl.filter(x => DIR.includes(x.n)), rtlNon = r.rtl.filter(x => !DIR.includes(x.n));
  const pass = r.rtl.length === 7 && r.ltr.length === 7 && rtlDir.length === 3 && rtlDir.every(flipped) && rtlNon.length === 4 && !rtlNon.some(flipped) && !r.ltr.some(flipped);
  ok('E8', pass, `rtl ${r.rtl.map(x => x.n + ':' + x.s).join(' ')} ｜ ltr 翻面 ${r.ltr.filter(flipped).length}`);
});
await safe('E9', async () => {
  const r = await ev(`(()=>{ const b=document.querySelector('.es-banner'); const c=b.querySelector('.es-banner__close').getBoundingClientRect();
    return { dir: getComputedStyle(b).direction, f: getComputedStyle(b).getPropertyValue('--es-factor').trim(), gap: Math.round(document.documentElement.clientWidth - c.right) }; })()`);
  ok('E9', r.dir === 'ltr' && r.f === '1' && r.gap >= 0 && r.gap <= 20, JSON.stringify(r));
});
await safe('E12', async () => {
  const r = await ev(`(()=>({ ar: getComputedStyle(document.querySelector('.es-nav .es-nav__item:nth-child(2) .es-nav__link')).letterSpacing, en: getComputedStyle(document.querySelector('.kit-mirror-col[data-col=ltr] .es-nav__item:nth-child(2) .es-nav__link')).letterSpacing }))()`);
  ok('E12', (r.ar === '0px' || r.ar === 'normal') && r.en === '-0.12px', JSON.stringify(r));
});
await safe('E14', async () => {
  const r = await ev(`(()=>({ rtl: getComputedStyle(document.querySelector('footer.es-footer .es-crumbs li + li'),'::before').scale, ltr: getComputedStyle(document.querySelector('.kit-mirror-col[data-col=ltr] .es-crumbs li + li'),'::before').scale }))()`);
  ok('E14', /^-1/.test(r.rtl) && !/^-1/.test(r.ltr), JSON.stringify(r));
});
await safe('E15', async () => {
  const r = await ev(`(()=>({ rtl: getComputedStyle(document.querySelector('.es-nav .es-flyout')).boxShadow, ltr: getComputedStyle(document.querySelector('.kit-mirror-col[data-col=ltr] .es-flyout')).boxShadow }))()`);
  ok('E15', / -3px 5px 30px/.test(r.rtl) && / 3px 5px 30px/.test(r.ltr), JSON.stringify(r));
});
await safe('E11', async () => {
  await ev('__noTrans(true)');
  const r = await ev(`(async()=>{ const W=document.documentElement.clientWidth; const els=[...document.querySelectorAll('body > .es-nav .es-nav__list > li > .es-nav__link')];
    const b=els.map(e=>{const r=e.getBoundingClientRect(); return r.left+r.width/2;});
    document.documentElement.setAttribute('dir','ltr'); await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    let m=0; const bad=[]; els.forEach((e,i)=>{const r=e.getBoundingClientRect(); const c=r.left+r.width/2; if(Math.abs(c-(W-b[i]))<=3) m++; else bad.push([i,Math.round(b[i]),Math.round(c)]);});
    document.documentElement.setAttribute('dir','rtl'); return { n: els.length, m, bad }; })()`);
  ok('E11', r.n === 11 && r.m === 11, JSON.stringify(r));
});
await safe('E16', async () => {
  await load([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  const r = await ev(`(()=>{ const nav=document.querySelector('main .es-dotnav'); nav.setAttribute('data-shift','start');
    return { tr: getComputedStyle(document.querySelector('main .es-more .es-icon')).transitionDuration, an: getComputedStyle(nav.querySelector('.es-dotnav__dot')).animationName }; })()`);
  ok('E16', r.tr === '0s' && r.an === 'none', JSON.stringify(r));
});

const total = results.length;
console.log(`\n${total - reds.length}/${total} 綠`);
console.log(`REDS=${reds.join(',')}`);
kill();
process.exit(reds.length ? 1 : 0);
