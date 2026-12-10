#!/usr/bin/env node
/* _rr-orig-2026-11-26.mjs — height-gated 第 2 份（room-rung／headroom-rung）原站實測
 * 來源：patternfly.org/components/page/react-demos/sticky-section-breadcrumb-with-breakpoints
 *
 * 量（每個視窗）：
 *   bc.pos／z／shadow／borderB   breadcrumb（.pf-m-sticky-top-on-md-height）的 computed 值
 *   scroller                     breadcrumb 最近的捲動祖先（overflow-y auto/scroll 且 scrollHeight>clientHeight）
 *   stuck                        捲動祖先捲 400px 後，breadcrumb rect.top − 捲動祖先 rect.top ＝ computed top（0）？（G-224⑤：sticky 的定義）
 *   pageCls                      .pf-v6-c-page 上的 pf-m-height-breakpoint-* / pf-m-breakpoint-*（React resize observer 寫的）
 *   scrollerH                    捲動祖先的 clientHeight（＝真正給 sticky 的高度預算）
 * 🔴 --self-test：data: 頁（scroller 內一個 @media (min-height:640px) sticky）⇒ 900 高 stuck=true、560 高 stuck=false
 * 輸出：captures/room-rung/_rr-orig.json（--self-test 不寫檔）
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9600 + Math.floor(Math.random() * 150);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-rr-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--headless=new', '--no-first-run', '--window-size=1440,900', '--hide-scrollbars'], { stdio: 'ignore' });
let closed = false;
const kill = () => { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} };
process.on('exit', kill);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { kill(); process.exit(1); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function ws() {
  for (let i = 0; i < 60; i++) {
    try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); const p = l.find(x => x.type === 'page'); if (p) return p.webSocketDebuggerUrl; } catch {}
    await sleep(300);
  }
  throw new Error('no chrome');
}
const sock = new WebSocket(await ws());
await new Promise(r => sock.addEventListener('open', r));
let id = 0; const pend = new Map();
sock.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); return r.result?.result?.value ?? r.result; };

const MEASURE = sel => String.raw`(async () => {
  const bc = document.querySelector(${JSON.stringify(sel)});
  if (!bc) return { err: 'no target' };
  let sc = bc.parentElement;
  while (sc && sc !== document.documentElement) {
    const o = getComputedStyle(sc).overflowY;
    if ((o === 'auto' || o === 'scroll') && sc.scrollHeight > sc.clientHeight) break;
    sc = sc.parentElement;
  }
  const isDoc = !sc || sc === document.documentElement;
  const scroller = isDoc ? document.scrollingElement : sc;
  scroller.scrollTop = 0; await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  const cs = getComputedStyle(bc);
  const top0 = bc.getBoundingClientRect().top - (isDoc ? 0 : scroller.getBoundingClientRect().top);
  scroller.scrollTop = 400; await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  const moved = scroller.scrollTop;
  const top1 = bc.getBoundingClientRect().top - (isDoc ? 0 : scroller.getBoundingClientRect().top);
  const ctop = parseFloat(cs.insetBlockStart) || 0;
  scroller.scrollTop = 0;
  const page = document.querySelector('.pf-v6-c-page');
  return {
    ih: innerHeight, iw: document.documentElement.clientWidth,
    pos: cs.position, top: cs.insetBlockStart, z: cs.zIndex, shadow: cs.boxShadow, borderB: cs.borderBottomWidth + ' ' + cs.borderBottomColor, bg: cs.backgroundColor,
    padB: cs.paddingBlockEnd, h: Math.round(bc.getBoundingClientRect().height),
    scroller: isDoc ? 'document' : (scroller.className || scroller.tagName).toString().slice(0, 60), scrollerH: scroller.clientHeight,
    moved, top0: Math.round(top0), top1: Math.round(top1), stuck: moved >= 300 && Math.abs(top1 - ctop) < 1,
    pageCls: page ? [...page.classList].filter(c => /breakpoint/.test(c)) : [],
    mq: { md: matchMedia('(min-height: 40rem)').matches, lg: matchMedia('(min-height: 48rem)').matches },
  };
})()`;

async function at(url, sel, w, h, settle) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 });
  await send('Page.navigate', { url });
  await sleep(settle);
  return ev(MEASURE(sel));
}

await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });

if (process.argv.includes('--self-test')) {
  const html = `<style>body{margin:0}.m{height:100vh;overflow:auto}.b{height:40px;background:#ccc}@media (min-height:640px){.b{position:sticky;top:0}}.f{height:3000px}</style><div class=m><div class=b>bc</div><div class=f></div></div>`;
  const url = 'data:text/html,' + encodeURIComponent(html);
  const T = await at(url, '.b', 1000, 900, 400), S = await at(url, '.b', 1000, 560, 400);
  const ok = T.stuck === true && S.stuck === false && T.scroller !== 'document';
  console.log(`${ok ? '✓' : '✗'} self-test  900: stuck=${T.stuck} scroller=${T.scroller}  560: stuck=${S.stuck}`);
  kill(); process.exit(ok ? 0 : 1);
}

const URL_ = 'https://api.example.com/components/page/react-demos/sticky-section-breadcrumb-with-breakpoints';
const SEL = '.pf-v6-c-page__main-breadcrumb';

/* --dump：1440×900 各區塊的視覺 computed（寫 bundle 用的色／字／圓角來源），含 ::before（PF6 卡片邊框畫在 ::before） */
if (process.argv.includes('--dump')) {
  const DW = +(process.argv[process.argv.indexOf('--dump') + 1] || 1440) || 1440;   // --dump [寬]，預設 1440
  await send('Emulation.setDeviceMetricsOverride', { width: DW, height: 900, deviceScaleFactor: 1, mobile: DW < 600 });
  await send('Page.navigate', { url: URL_ }); await sleep(6000);
  const D = await ev(String.raw`(() => {
    const P = ['backgroundColor','color','borderTop','borderBottom','borderRadius','padding','fontSize','fontWeight','lineHeight','fontFamily','boxShadow','height','width','gap','textDecorationLine','rowGap','columnGap','gridTemplateColumns'];
    const pick = (el, pseudo) => { if (!el) return null; const cs = getComputedStyle(el, pseudo); const o = {}; P.forEach(p => o[p] = cs[p]); o.rect = el.getBoundingClientRect().toJSON(); return o; };
    const q = s => document.querySelector(s);
    return {
      html: pick(document.documentElement), body: pick(document.body), page: pick(q('.pf-v6-c-page')),
      masthead: pick(q('.pf-v6-c-masthead')), sidebar: pick(q('.pf-v6-c-page__sidebar')),
      navLink: pick(q('.pf-v6-c-nav__link')), navLinkCurrent: pick(q('.pf-v6-c-nav__link.pf-m-current')),
      mainContainer: pick(q('.pf-v6-c-page__main-container')), main: pick(q('.pf-v6-c-page__main')),
      breadcrumb: pick(q('.pf-v6-c-page__main-breadcrumb')), bcLink: pick(q('.pf-v6-c-breadcrumb__link')), bcItem: pick(q('.pf-v6-c-breadcrumb__item')),
      bcDivider: pick(q('.pf-v6-c-breadcrumb__item-divider')),
      section: pick(q('.pf-v6-c-page__main-section')), h1: pick(q('h1')), sub: pick(q('.pf-v6-c-page__main-section p, .pf-v6-c-content p')),
      gallery: pick(q('.pf-v6-l-gallery')), card: pick(q('.pf-v6-c-card')), cardBefore: pick(q('.pf-v6-c-card'), '::before'),
      cardTitle: pick(q('.pf-v6-c-card__title, .pf-v6-c-card__body')),
      mastheadBtn: pick(q('.pf-v6-c-masthead .pf-v6-c-button')), toggle: pick(q('.pf-v6-c-menu-toggle')),
      vars: Object.fromEntries(['--pf-t--global--background--color--primary--default','--pf-t--global--background--color--secondary--default','--pf-t--global--text--color--regular','--pf-t--global--text--color--subtle','--pf-t--global--text--color--link--default','--pf-t--global--border--color--default','--pf-t--global--box-shadow--md--bottom','--pf-t--global--box-shadow--md--top','--pf-t--global--z-index--md','--pf-v6-c-page--section--m-sticky-top--ZIndex','--pf-v6-c-page--section--m-sticky-top--BoxShadow','--pf-v6-c-page--section--m-sticky-bottom--BoxShadow','--pf-v6-c-page__main-breadcrumb--m-sticky-top--PaddingBlockEnd','--pf-t--global--breakpoint--height--md','--pf-t--global--breakpoint--height--lg','--pf-t--global--breakpoint--height--xl','--pf-t--global--breakpoint--height--2xl','--pf-t--global--breakpoint--height--sm','--pf-t--global--focus-ring--color--default','--pf-t--global--color--brand--default'].map(k => [k, getComputedStyle(document.documentElement).getPropertyValue(k).trim()])),
    };
  })()`);
  writeFileSync(`captures/room-rung/_rr-dump${DW === 1440 ? '' : '-' + DW}.json`, JSON.stringify(D, null, 2));
  console.log(JSON.stringify(D, (k, v) => k === 'rect' ? `${Math.round(v.x)},${Math.round(v.y)} ${Math.round(v.width)}×${Math.round(v.height)}` : v, 1).slice(0, 12000));
  kill(); process.exit(0);
}
const VIEWS = [[1440, 900], [1440, 768], [1440, 767], [1440, 641], [1440, 640], [1440, 639], [1440, 560], [1024, 640], [1024, 639], [390, 844], [390, 639], [844, 390]];
const out = { url: URL_, sel: SEL, measuredAt: new Date().toISOString(), views: {} };
for (const [w, h] of VIEWS) {
  const r = await at(URL_, SEL, w, h, 6000);
  out.views[`${w}x${h}`] = r;
  console.log(`${String(w + '×' + h).padEnd(9)} pos=${r.pos} stuck=${r.stuck} top0=${r.top0} top1=${r.top1} moved=${r.moved} scroller=${r.scroller}(${r.scrollerH}) z=${r.z} shadow=${(r.shadow || '').slice(0, 50)} border=${r.borderB} padB=${r.padB} page=${(r.pageCls || []).join(' ')} mq=${JSON.stringify(r.mq)}${r.err ? ' ERR ' + r.err : ''}`);
}
writeFileSync('captures/room-rung/_rr-orig.json', JSON.stringify(out, null, 2));
kill();
