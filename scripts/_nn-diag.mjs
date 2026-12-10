/**
 * _nn-diag.mjs — 觀察 A2 / B1 的實際狀態（不要連續猜原因）
 *
 * A2：進度條 transform 在 35% 與 65% 都是 identity → 動畫根本沒套上
 * B1：20% 時 12 個目錄游標全是 0
 *
 * 這支只印狀態，不做判斷。
 */
import { spawn } from 'node:child_process';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const PAGE = 'file://' + path.join(ROOT, 'bundles/neon-notebook/examples/article.html');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = ms => new Promise(r => setTimeout(r, ms));

const PORT = 9550 + Math.floor(Math.random() * 40);
const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`, '--headless=new', '--disable-gpu', '--hide-scrollbars',
  '--window-size=1440,900', '--no-first-run', '--allow-file-access-from-files',
  `--user-data-dir=/tmp/nn-diag-${PORT}`, 'about:blank'], { stdio: 'ignore' });
await sleep(2500);
const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
const sock = new WebSocket(list.find(t => t.type === 'page').webSocketDebuggerUrl);
await new Promise(r => sock.addEventListener('open', r));
let id = 0; const pending = new Map();
sock.addEventListener('message', e => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
});
const send = (m, p = {}) => new Promise(r => { const i = ++id; pending.set(i, r); sock.send(JSON.stringify({ id: i, method: m, params: p })); });
const ev = async expr => (await send('Runtime.evaluate', { expression: expr, returnByValue: true })).result.result.value;

await send('Page.enable'); await send('Runtime.enable');
await send('Page.navigate', { url: PAGE });
await sleep(2000);

console.log('=== A. 進度條 ===');
console.log(await ev(`(() => {
  const p = document.querySelector('.nn-progress');
  const host = document.querySelector('.nn-progress-host');
  const s = getComputedStyle(p);
  const hs = getComputedStyle(host);
  return JSON.stringify({
    progressClasses: p.className,
    isDescendantOfHost: host.contains(p),
    progress_animationName: s.animationName,
    progress_animationTimeline: s.animationTimeline,
    host_scrollTimelineName: hs.scrollTimelineName,
    host_overflow: hs.overflowY,
    host_scrollHeight: host.scrollHeight,
    host_clientHeight: host.clientHeight,
    host_isScroller: host.scrollHeight > host.clientHeight,
    docScrollable: document.documentElement.scrollHeight > innerHeight,
    animations: p.getAnimations().map(a => ({ name: a.animationName, timeline: a.timeline && a.timeline.constructor.name, playState: a.playState, currentTime: String(a.currentTime) })),
  }, null, 1);
})()`));

console.log('\n=== B. 目錄與錨點 ===');
console.log(await ev(`(() => {
  const anchors = [...document.querySelectorAll('.nn-anchor')];
  const info = anchors.map(a => ({
    tag: a.tagName, id: a.id,
    nthOfTypeMatch: (() => {
      for (let n = 1; n <= 12; n++) if (a.matches('.nn-anchor:nth-of-type(' + n + ')')) return n;
      return null;
    })(),
    viewTimelineName: getComputedStyle(a).viewTimelineName,
  }));
  const supportsOfS = (() => { try { document.querySelector(':nth-child(1 of .nn-anchor)'); return true; } catch(e) { return false; } })();
  const toc = [...document.querySelectorAll('.nn-toc__item')].map((a,i) => ({
    i: i+1, tl: getComputedStyle(a, '::before').animationTimeline,
    name: getComputedStyle(a, '::before').animationName,
  }));
  return JSON.stringify({ anchorCount: anchors.length, supportsOfS, info, toc }, null, 1);
})()`));

console.log('\n=== C. 捲到 20% 時哪些錨點在視窗裡 ===');
console.log(await ev(`(() => {
  const max = document.documentElement.scrollHeight - innerHeight;
  window.scrollTo(0, max * 0.2);
  return 'scrolled to ' + Math.round(window.scrollY) + ' / ' + Math.round(max);
})()`));
await sleep(800);
console.log(await ev(`(() => {
  return JSON.stringify([...document.querySelectorAll('.nn-anchor')].map(a => {
    const r = a.getBoundingClientRect();
    return { id: a.id, top: Math.round(r.top), inView: r.top < innerHeight && r.bottom > 0 };
  }), null, 1);
})()`));

sock.close(); chrome.kill(); process.exit(0);
