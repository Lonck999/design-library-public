/**
 * _ts-atrule-probe.mjs — 查 @view-transition 規則為什麼掃不到
 *
 * G-11：連續猜之前先觀察。這支不修東西，只印出真相：
 *   - 每一張 styleSheet 能不能讀 cssRules（file:// 可能丟 SecurityError）
 *   - 規則樹裡到底有什麼型別
 *   - @view-transition 包在 @media 裡的話，它的 constructor 名稱是什麼
 */
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const HOME = 'file://' + path.join(ROOT, 'bundles/transit-sequence/examples/home.html');

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const port = 9211 + Math.floor(Math.random() * 60);
const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-sandbox',
  `--remote-debugging-port=${port}`, `--user-data-dir=/tmp/tsat-${port}`,
  '--no-first-run', '--disable-extensions', '--window-size=1440,900',
  '--allow-file-access-from-files', 'about:blank',
], { stdio: 'ignore' });
const cleanup = () => { try { chrome.kill('SIGKILL'); } catch {} };
process.on('exit', cleanup);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { cleanup(); process.exit(1); });
process.on('uncaughtException', e => { console.error('ERR', e.message); cleanup(); process.exit(1); });

let list = null;
for (let i = 0; i < 30; i++) {
  await sleep(1000);
  try { list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); break; }
  catch (e) { if (i === 29) { console.error('port:', e.message); cleanup(); process.exit(1); } }
}
const ws = new WebSocket(list.find(t => t.type === 'page').webSocketDebuggerUrl);
await new Promise(r => ws.addEventListener('open', r));
let id = 0; const pending = new Map();
ws.addEventListener('message', ev => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
});
const send = (method, params) => new Promise(res => {
  const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params }));
});
await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');

const PROBE = `
(() => {
  const out = { sheets: [], found: [], errors: [] };
  const walk = (rules, depth, sheetIdx) => {
    for (const r of rules) {
      const ctor = r.constructor.name;
      if (ctor.includes('ViewTransition') || /@view-transition/i.test(r.cssText || '')) {
        out.found.push({ sheetIdx, depth, ctor,
                         text: (r.cssText || '').slice(0, 80),
                         isInstance: typeof CSSViewTransitionRule !== 'undefined'
                                     && r instanceof CSSViewTransitionRule });
      }
      // 🔴 CSSImportRule 沒有 .cssRules，子規則在 .styleSheet.cssRules
      if (r.styleSheet && r.styleSheet.cssRules) {
        try { walk(r.styleSheet.cssRules, depth + 1, sheetIdx); }
        catch (e) { out.errors.push({ sheetIdx, depth, kind: 'import', err: String(e).slice(0, 60) }); }
      }
      if (r.cssRules) {
        try { walk(r.cssRules, depth + 1, sheetIdx); }
        catch (e) { out.errors.push({ sheetIdx, depth, err: String(e).slice(0, 60) }); }
      }
    }
  };

  document.styleSheets && [...document.styleSheets].forEach((s, i) => {
    let n = null, err = null;
    try { n = s.cssRules.length; } catch (e) { err = String(e).slice(0, 70); }
    out.sheets.push({ i, href: (s.href || 'inline').split('/').slice(-1)[0], rules: n, err });
    if (n !== null) { try { walk(s.cssRules, 0, i); } catch (e) { out.errors.push({ sheetIdx: i, err: String(e) }); } }
  });
  return JSON.stringify(out);
})()`;

await send('Page.navigate', { url: HOME });
await sleep(3000);
const r = JSON.parse((await send('Runtime.evaluate', { expression: PROBE, returnByValue: true }))
  .result.result.value);

console.log('樣式表清單：');
for (const s of r.sheets) {
  console.log(`  [${s.i}] ${String(s.href).padEnd(28)} rules=${s.rules ?? '—'}` +
    (s.err ? `  🔴 ${s.err}` : ''));
}
console.log(`\n掃到的 view-transition 相關規則：${r.found.length}`);
for (const f of r.found) {
  console.log(`  sheet[${f.sheetIdx}] depth=${f.depth} ctor=${f.ctor} instance=${f.isInstance}`);
  console.log(`      ${f.text}`);
}
console.log(`\n走訪錯誤：${r.errors.length}`);
for (const e of r.errors.slice(0, 5)) console.log(`  ${JSON.stringify(e)}`);
cleanup();
process.exit(0);
