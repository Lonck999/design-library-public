#!/usr/bin/env node
/* _ft-claims-2026-11-14.mjs — flyover-tier 主張驗證（真瀏覽器，開 bundles/<b>/examples/ui-kit.html）
 * 每條量「壞掉長什麼樣」；像素主張一律配反事實（G-212④）；顏色一律畫到 canvas 讀（G-212③）。
 *   ① 十階 computed 等於原站（default 1／popout 1000／…／flyover 1500），flyover 是段二最高、間距非等距
 *   ② 元件 CSS（components/layout.css）沒有 z-index 數字字面值；每個 z-index 都是 var(--ft-z-*) 或 var(--ft*-zIndex, var(--ft-z-*))
 *   ③ 左格：選單 z = flyover ＞ dialog z = modal ＞ scrim ＞ header；elementFromPoint 在選單與 dialog 重疊處、與越過 dialog 下緣處都拿到選單
 *   ④ scrim z = drawer − 1（推導），且 appHeader < scrim < drawer < modal
 *   ⑤ 別名：右格選單 z = popout（實例別名生效），左格 = flyover；在左格選單上設 --ftOverlay-zIndex:42 → 42、移除 → 回 flyover；
 *      🔴 祖先（舞台）設別名 → 選單跟著變（只讀不宣告才會繼承；實例層的 inline 別名本來就贏 class 規則，量不出「元件自己宣告」那種壞法）
 *   ⑥ 像素：放大清單左欄「選取格下緣」那 1px 是 accent 色；右欄（default＝auto）同一點不是（被下一格 hover 底蓋掉）
 *   ⑦ 放大區兩欄 computed：左欄選取格 z = default、右欄 auto
 *   ⑧ tooltip z = flyover ＞ toast z = notification，且兩者真的重疊、重疊處 elementFromPoint 拿到 tooltip
 *   ⑨ 巢狀 provider：暗色格的 --ft-bg 與外層不同，但 --ft-z-flyover 相同；暗色格內實心鈕與文字對比 ≥ 4.5
 *   ⑩ token 宣告在 provider 不在 :root：:root（html）上讀不到 --ft-z-flyover；在 html 上設 --ft-z-flyover:7 → 選單 z 不變
 *   ⑪ 元件 JS：輸出不帶 style 的 z-index；zAlias 給數字或不存在的階會 throw
 *   ⑫ 實心鈕白字對比 ≥ 4.5（淺色）
 * 最後一行 REDS=,n,n,（負向控制只讀這行）
 * 用法：node scripts/_ft-claims-2026-11-14.mjs [bundle]
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const B = process.argv[2] || 'flyover-tier';
const BD = path.join(ROOT, 'bundles', B);
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9450 + Math.floor(Math.random() * 140);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-ftc-'));
let server;
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--headless=new', '--no-first-run', '--window-size=1280,1000', '--hide-scrollbars', '--force-device-scale-factor=1'], { stdio: 'ignore' });
let closed = false;
const kill = () => { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} try { server && server.close(); } catch {} };
process.on('exit', kill);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { kill(); process.exit(1); });

const results = [];
const claim = (n, ok, msg) => { results.push({ n, ok }); console.log(`${ok ? '✓' : '✗'} ${'①②③④⑤⑥⑦⑧⑨⑩⑪⑫'[n - 1]} ${msg}`); };

/* ⑪ 字串層 */
{
  const FT = createRequire(import.meta.url)(path.join(BD, 'components/components.bundle.js'));
  const outs = [FT.Header({ actions: ['a'] }), FT.List({ selected: 0 }), FT.Overlay({ open: true }), FT.Overlay({ open: true, zAlias: 'popout' }), FT.Tooltip({ text: 'x' }), FT.Dialog({}), FT.Drawer({}), FT.Toast('x'), FT.Ladder()].join('');
  const bad = outs.match(/style="[^"]*z-index\s*:[^"]*"/g) || [];
  let throws = 0; for (const z of ['1001', 'myTier', '--ft-z-nope']) { try { FT.Overlay({ zAlias: z }); } catch { throws++; } }
  claim(11, bad.length === 0 && throws === 3, `元件輸出 inline z-index：${bad.length} 處；非法 zAlias throw ${throws}/3`);
}
/* ② 字串層 */
{
  const css = readFileSync(path.join(BD, 'components/layout.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const all = css.match(/z-index\s*:\s*[^;}]+/g) || [];
  const ok = /^z-index\s*:\s*(var\(--ft-z-[\w]+\)|var\(--ft\w+-zIndex,\s*var\(--ft-z-[\w]+\)\))\s*$/;
  const bad = all.filter(x => !ok.test(x.trim()));
  claim(2, all.length >= 8 && bad.length === 0, `元件 CSS z-index 宣告 ${all.length} 處，不走 token 的 ${bad.length} 處 ${bad.slice(0, 3).join(' ｜ ')}`);
}

server = http.createServer((req, res) => {
  const p = path.join(BD, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(BD)) { res.writeHead(403); return res.end(); }
  try { const b = readFileSync(p); const ext = path.extname(p); res.writeHead(200, { 'content-type': { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript' }[ext] || 'application/octet-stream' }); res.end(b); }
  catch { res.writeHead(404); res.end(); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const HTTP = server.address().port;
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function ws() { for (let i = 0; i < 60; i++) { try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); const p = l.find(x => x.type === 'page'); if (p) return p.webSocketDebuggerUrl; } catch {} await sleep(300); } throw new Error('no chrome'); }
const sock = new WebSocket(await ws());
await new Promise(r => sock.addEventListener('open', r));
let id = 0; const pend = new Map();
sock.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 400)); return r.result?.result?.value; };
async function pxs(points) {
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  return ev(`new Promise(r => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0);
    r(${JSON.stringify(points)}.map(([x, y]) => [...g.getImageData(Math.floor(x), Math.floor(y), 1, 1).data].slice(0, 3))); }; i.src = 'data:image/png;base64,${shot.result.data}'; })`);
}
const toRGB = `(c => { const k = document.createElement('canvas'); k.width = k.height = 1; const g = k.getContext('2d'); g.fillStyle = '#000'; g.fillStyle = c; g.fillRect(0, 0, 1, 1); return [...g.getImageData(0, 0, 1, 1).data].slice(0, 3); })`;
const LUM = `(c => { const v = c.map(x => { x /= 255; return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; })`;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }, { name: 'prefers-reduced-motion', value: 'reduce' }] });
await send('Page.navigate', { url: `http://127.0.0.1:${HTTP}/examples/ui-kit.html` });
await sleep(1500);

const NAMES = ['default', 'popout', 'docked', 'appHeader', 'drawer', 'modal', 'notification', 'dragObject', 'contextMenu', 'flyover', 'scrim'];
/* 量 token 的實際 z：開一個 position:absolute 的探針吃 var()，連 calc 推導值一起解析 */
const T = await ev(`(() => { const i = document.createElement('i'); i.style.position = 'absolute'; document.body.append(i); const o = {};
  for (const n of ${JSON.stringify(NAMES)}) { i.style.zIndex = 'var(--ft-z-' + n + ')'; o[n] = getComputedStyle(i).zIndex; } i.remove(); return o; })()`);
/* ① */
{
  const want = { default: 1, popout: 1000, docked: 1050, appHeader: 1100, drawer: 1200, modal: 1300, notification: 1400, dragObject: 1420, contextMenu: 1450, flyover: 1500 };
  const bad = Object.entries(want).filter(([k, v]) => +T[k] !== v).map(([k]) => k + '=' + T[k]);
  const seg2 = ['popout', 'docked', 'appHeader', 'drawer', 'modal', 'notification', 'dragObject', 'contextMenu', 'flyover'].map(k => +T[k]);
  const gaps = new Set(seg2.slice(1).map((v, i) => v - seg2[i]));
  const top = Math.max(...seg2) === +T.flyover;
  claim(1, bad.length === 0 && top && gaps.size >= 3, `十階 ${bad.length ? '錯 ' + bad.join(',') : '10/10 對'}；flyover ${top ? '是' : '🔴不是'}最高；相異間距 ${[...gaps].join('/')}`);
}

/* ③ ⑤ ⑩ 左右兩格 */
{
  await ev(`document.getElementById('stage-on').scrollIntoView({ block: 'center' }); true`); await sleep(200);
  const r = await ev(`(() => { const o = {}; for (const id of ['stage-on', 'stage-off']) { const st = document.getElementById(id);
      const ov = st.querySelector('.ft-overlay'), dl = st.querySelector('.ft-dialog'), sc = st.querySelector('.ft-scrim'), hd = st.querySelector('.ft-header');
      const a = ov.getBoundingClientRect(), d = dl.getBoundingClientRect();
      const p1 = [(Math.max(a.left, d.left) + Math.min(a.right, d.right)) / 2, (Math.max(a.top, d.top) + Math.min(a.bottom, d.bottom)) / 2];  /* 選單∩dialog */
      const p2 = [(a.left + a.right) / 2, (Math.max(a.top, d.bottom) + a.bottom) / 2];                                                       /* 選單越過 dialog 下緣 */
      const hit = p => { const h = document.elementFromPoint(p[0], p[1]); return ov.contains(h) ? 'menu' : dl.contains(h) ? 'dialog' : (h && (h.className || h.tagName)); };
      o[id] = { ov: getComputedStyle(ov).zIndex, dl: getComputedStyle(dl).zIndex, sc: getComputedStyle(sc).zIndex, hd: getComputedStyle(hd).zIndex,
        overlapDlg: a.top < d.bottom && a.bottom > d.top && a.left < d.right && a.right > d.left, past: a.bottom > d.bottom + 8, h1: hit(p1), h2: hit(p2) }; }
    const ov = document.querySelector('#stage-on .ft-overlay'); ov.style.setProperty('--ftOverlay-zIndex', '42'); const z42 = getComputedStyle(ov).zIndex;
    ov.style.removeProperty('--ftOverlay-zIndex'); const zBack = getComputedStyle(ov).zIndex;
    /* 祖先設別名（「這一區的浮層都壓到 popout」）：別名只讀不宣告時會繼承下來；元件自己宣告別名就會擋掉 */
    const stg = document.getElementById('stage-on'); stg.style.setProperty('--ftOverlay-zIndex', 'var(--ft-z-popout)'); const zAnc = getComputedStyle(ov).zIndex; stg.style.removeProperty('--ftOverlay-zIndex');
    const rootHas = getComputedStyle(document.documentElement).getPropertyValue('--ft-z-flyover').trim();
    document.documentElement.style.setProperty('--ft-z-flyover', '7'); const zRoot7 = getComputedStyle(ov).zIndex; document.documentElement.style.removeProperty('--ft-z-flyover');
    document.body.style.setProperty('--ft-z-flyover', '7'); const zProv7 = getComputedStyle(ov).zIndex; document.body.style.removeProperty('--ft-z-flyover');
    return { ...o, z42, zBack, zAnc, rootHas, zRoot7, zProv7 }; })()`);
  const L = r['stage-on'], R = r['stage-off'];
  claim(3, L.ov === T.flyover && L.dl === T.modal && +L.ov > +L.dl && +L.dl > +L.sc && +L.sc > +L.hd && L.overlapDlg && L.past && L.h1 === 'menu' && L.h2 === 'menu',
    `左格 選單 ${L.ov} ＞ dialog ${L.dl} ＞ scrim ${L.sc} ＞ header ${L.hd}；重疊 ${L.overlapDlg}、越過下緣 ${L.past}；命中 ${L.h1}／${L.h2}`);
  claim(5, R.ov === T.popout && L.ov === T.flyover && r.z42 === '42' && r.zBack === T.flyover && r.zAnc === T.popout && R.h1 !== 'menu',
    `右格選單 ${R.ov}（命中 ${R.h1}）；左格 ${L.ov}；實例設別名 42 → ${r.z42}、移除 → ${r.zBack}；祖先設別名 popout → ${r.zAnc}`);
  claim(10, r.rootHas === '' && r.zRoot7 === T.flyover && r.zProv7 === '7', `html 上 --ft-z-flyover「${r.rootHas}」；html 設 7 → 選單 ${r.zRoot7}；provider(body) 設 7 → ${r.zProv7}`);
}
/* ④ */
claim(4, +T.scrim === +T.drawer - 1 && +T.appHeader < +T.scrim && +T.scrim < +T.drawer && +T.drawer < +T.modal, `scrim ${T.scrim} ＝ drawer ${T.drawer} − 1；appHeader ${T.appHeader} < scrim < drawer < modal ${T.modal}`);

/* ⑥ ⑦ 放大清單 */
{
  await ev(`document.getElementById('zoom-on').scrollIntoView({ block: 'center' }); true`); await sleep(200);
  const z = await ev(`(() => { const f = id => { const r = document.getElementById(id); const sel = r.querySelector('.ft-option[aria-selected=true]'); const a = sel.getBoundingClientRect();
      return { z: getComputedStyle(sel).zIndex, accent: ${toRGB}(getComputedStyle(r).getPropertyValue('--ft-accent').trim()), hover: ${toRGB}(getComputedStyle(r).getPropertyValue('--ft-hover').trim()), x: (a.left + a.right) / 2, y: a.bottom + 1.2 }; };
    return { on: f('zoom-on'), off: f('zoom-off') }; })()`);
  claim(7, z.on.z === T.default && z.off.z === 'auto', `左欄選取格 z ${z.on.z}；右欄 ${z.off.z}`);
  const [pa, pb] = await pxs([[z.on.x, z.on.y], [z.off.x, z.off.y]]);
  claim(6, dist(pa, z.on.accent) < 40 && dist(pb, z.off.accent) > 60,
    `選取格下緣外 1px：左欄 ${pa}（距 accent ${dist(pa, z.on.accent).toFixed(0)}）；右欄 ${pb}（距 accent ${dist(pb, z.off.accent).toFixed(0)}，距 hover ${dist(pb, z.off.hover).toFixed(0)}）`);
}

/* ⑧ tooltip 蓋 toast */
{
  await ev(`document.getElementById('stage-toast').scrollIntoView({ block: 'center' }); true`); await sleep(200);
  const r = await ev(`(() => { const st = document.getElementById('stage-toast'); const tt = st.querySelector('.ft-tooltip'), to = st.querySelector('.ft-toast'); const a = tt.getBoundingClientRect(), b = to.getBoundingClientRect();
    const x0 = Math.max(a.left, b.left), x1 = Math.min(a.right, b.right), y0 = Math.max(a.top, b.top), y1 = Math.min(a.bottom, b.bottom);
    const area = Math.max(0, x1 - x0) * Math.max(0, y1 - y0); const h = area > 0 ? document.elementFromPoint((x0 + x1) / 2, (y0 + y1) / 2) : null;
    return { tz: getComputedStyle(tt).zIndex, oz: getComputedStyle(to).zIndex, area: Math.round(area), hit: h ? (tt.contains(h) ? 'tooltip' : to.contains(h) ? 'toast' : h.className) : null }; })()`);
  claim(8, r.tz === T.flyover && r.oz === T.notification && r.area >= 200 && r.hit === 'tooltip', `tooltip ${r.tz} ＞ toast ${r.oz}；重疊 ${r.area}px²，命中 ${r.hit}`);
}

/* ⑨ ⑫ 主題與對比 */
{
  const r = await ev(`(() => { const L = ${LUM}; const cr = (f, g) => { const a = L(f), b = L(g); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05); };
    const dk = document.getElementById('dark'); const csD = getComputedStyle(dk), csB = getComputedStyle(document.body);
    const sD = dk.querySelector('.ft-btn--solid'), tD = dk.querySelector('.ft-option'); const sL = document.querySelector('#stage-on .ft-btn--solid');
    const bgOf = e => { while (e) { const c = getComputedStyle(e).backgroundColor; if (!/rgba\\(0, 0, 0, 0\\)|transparent/.test(c)) return c; e = e.parentElement; } return 'white'; };
    return { bgD: csD.getPropertyValue('--ft-bg').trim(), bgB: csB.getPropertyValue('--ft-bg').trim(), flyD: csD.getPropertyValue('--ft-z-flyover').trim(), flyB: csB.getPropertyValue('--ft-z-flyover').trim(),
      solidD: cr(${toRGB}(getComputedStyle(sD).color), ${toRGB}(getComputedStyle(sD).backgroundColor)), textD: cr(${toRGB}(getComputedStyle(tD).color), ${toRGB}(bgOf(tD))),
      solidL: cr(${toRGB}(getComputedStyle(sL).color), ${toRGB}(getComputedStyle(sL).backgroundColor)) }; })()`);
  claim(9, r.bgD !== r.bgB && r.flyD === r.flyB && r.flyD === T.flyover && r.solidD >= 4.5 && r.textD >= 4.5, `暗色格 --ft-bg ${r.bgD} vs 外層 ${r.bgB}；flyover ${r.flyD}／${r.flyB}；暗色 實心鈕 ${r.solidD.toFixed(2)}、清單字 ${r.textD.toFixed(2)}`);
  claim(12, r.solidL >= 4.5, `淺色實心鈕對比 ${r.solidL.toFixed(2)}`);
}

const reds = results.filter(r => !r.ok).map(r => r.n).sort((a, b) => a - b);
console.log(`\n${results.length - reds.length}/${results.length}`);
console.log(`REDS=,${reds.join(',')}${reds.length ? ',' : ''}`);
sock.close(); kill(); process.exit(0);
