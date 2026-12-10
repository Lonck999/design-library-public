// 驗證 bundle 範例頁真的算繪出設計（不是「檔案存在」就算）
import { spawn } from 'node:child_process';
import http from 'node:http';
import { rmSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9600 + Math.floor(Math.random() * 300);
const profile = mkdtempSync(join(tmpdir(), 'ds-render-'));
const proc = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--headless=new', '--no-first-run', '--disable-gpu', '--window-size=1440,900', 'about:blank'],
  { stdio: 'ignore', detached: true });
const cleanup = () => { try { process.kill(-proc.pid, 'SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} };
process.on('exit', cleanup);
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { cleanup(); process.exit(1); });
const getJSON = u => new Promise((res, rej) => http.get(u, r => { let d = ''; r.on('data', c => d += c); r.on('end', () => { try { res(JSON.parse(d)); } catch (e) { rej(e); } }); }).on('error', rej));
let t; for (let i = 0; i < 60; i++) { try { const l = await getJSON(`http://127.0.0.1:${PORT}/json/list`); t = l.find(x => x.type === 'page' && x.webSocketDebuggerUrl); if (t) break; } catch {} await new Promise(r => setTimeout(r, 300)); }
const ws = new WebSocket(t.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0; const pend = new Map(); const logs = [];
ws.onmessage = e => {
  const m = JSON.parse(e.data);
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') logs.push(m.params.entry.text);
  if (pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
};
const send = (mm, p = {}) => new Promise(res => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method: mm, params: p })); });
await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');

const BASE = 'file://~/AIAgent/design-library/bundles/depth-stage/examples/';
let bad = 0;
for (const page of ['home.html', 'ui-kit.html']) {
  logs.length = 0;
  await send('Page.navigate', { url: BASE + page });
  await new Promise(r => setTimeout(r, 2500));
  const r = await send('Runtime.evaluate', { returnByValue: true, expression: `(() => {
    const gs = getComputedStyle, o = {};
    const body = document.body;
    o.bodyBg = gs(body).backgroundColor;
    o.bodyFont = gs(body).fontFamily.slice(0, 40);
    // token 有沒有解析出來（未定義的 var() 會讓值變空或回退）
    const rs = gs(document.documentElement);
    o.tokens = ['--ds-stage','--ds-surface','--ds-ink','--ds-accent','--ds-link-on-surface','--ds-shadow-inset']
      .map(k => k + '=' + (rs.getPropertyValue(k).trim() || '🔴未定義'));
    const btn = document.querySelector('.ds-btn');
    o.btn = btn ? { bg: gs(btn).backgroundColor, radius: gs(btn).borderRadius, shadow: gs(btn).boxShadow,
                    ff: gs(btn).fontFamily.slice(0,20), tt: gs(btn).textTransform, ls: gs(btn).letterSpacing } : null;
    const stage = document.querySelector('.ds-stage-far, .ds-intro');
    o.perspective = stage ? gs(stage).perspective : null;
    // 字型真的載入了嗎
    o.fontsLoaded = [...document.fonts].map(f => f.family + ' ' + f.status);
    // 版面有沒有塌（元素疊在一起 / 寬度 0）
    const els = [...document.querySelectorAll('.ds-panel, .ds-btn, .ds-grid-item')];
    const zero = els.filter(e => { const r = e.getBoundingClientRect(); return r.width < 2 || r.height < 2; });
    o.zeroSize = zero.length;
    o.zeroWho = zero.map(e => (e.tagName+'.'+[...e.classList].join('.')).slice(0,60)
      + ' hidden=' + e.hasAttribute('hidden')
      + ' display=' + gs(e).display
      + ' closestHidden=' + !!e.closest('[hidden]'));
    o.elCount = els.length;
    o.scrollH = document.documentElement.scrollHeight;
    return JSON.stringify(o);
  })()` });
  const v = JSON.parse(r.result.result.value);
  console.log(`\n### ${page}`);
  console.log('  body bg:', v.bodyBg, '| font:', v.bodyFont);
  console.log('  tokens:'); v.tokens.forEach(x => console.log('    ', x));
  console.log('  btn:', JSON.stringify(v.btn));
  console.log('  perspective:', v.perspective);
  console.log('  fonts:', v.fontsLoaded.join(' / ') || '（無 @font-face）');
  console.log(`  元素 ${v.elCount}，零尺寸 ${v.zeroSize}，頁高 ${v.scrollH}`);
  if (logs.length) { console.log('  🔴 console errors:'); logs.forEach(l => console.log('    ', l.slice(0, 140))); }
  if (v.tokens.some(x => x.includes('未定義'))) { console.log('  🔴 有 token 沒解析'); bad++; }
  if (v.zeroSize) {
    // 🔴 hidden 的 .ds-frame 本來就該是 0 —— 那是舞台切換的設計，不是壞掉
    const real = (v.zeroWho || []).filter(w => !/hidden=true|closestHidden=true|display=none/.test(w));
    console.log('  零尺寸明細：'); (v.zeroWho||[]).forEach(w => console.log('    ', w));
    if (real.length) { console.log('  🔴 有非預期的零尺寸元素'); bad++; }
    else console.log('  ✓ 全部是 hidden 的切換頁，屬預期');
  }
  if (v.scrollH < 500) { console.log('  🔴 頁面過短'); bad++; }
  if (logs.length) bad++;
}
console.log(bad ? `\n🔴 ${bad} 項問題` : '\n✓ 兩頁都正常算繪');
ws.close(); cleanup(); process.exit(bad ? 1 : 0);
