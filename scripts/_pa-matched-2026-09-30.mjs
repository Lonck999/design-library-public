#!/usr/bin/env node
/**
 * _pa-matched-2026-09-30.mjs — 直接問瀏覽器「這個 @media forced-colors 區塊
 * 有沒有套用到這個元素」，不再從 computed 的差異去推論。
 *
 * 🔴 今晚兩把尺都不夠乾淨，這是第三把：
 *   尺 1（_cand-pref2）：量「forced 模式下 computed 有沒有變」
 *        → 四站全 ✅。假的：forced-colors 是瀏覽器強制接管，網站沒寫也會變。
 *   尺 2（_pa-decide）：量「偽元素有沒有邊框」
 *        → NHS 3 / 控制 0，看起來分得開。但**兩個模式下都是 3** ——
 *          代表邊框本來就在，瀏覽器只是替它換色。跨站比較不能當證據，
 *          因為兩站的基準設計本來就不同。
 *   尺 3（本支）：CDP `CSS.getMatchedStylesForNode` 直接回傳
 *          「這個元素命中了哪些規則、各屬於哪個 @media」。
 *        → 命中 forced-colors 區塊＝作者規則確實作用在這個元素上。**這是觀察不是推論。**
 *
 * 🔴 負向控制仍保留：控制站應該 0 個命中。
 */
import { spawn } from 'node:child_process';
import { writeFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const ARGV = process.argv.slice(2);
const TARGETS = ARGV.length ? ARGV : [
  'https://api.example.com/',
  'https://api.example.com/design-system/styles/colour',
  'https://api.example.com/',   // 🔴 負向控制（最後一個）
];

const PORT = 9333 + Math.floor(Math.random() * 300);
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const profile = await mkdtemp(path.join(tmpdir(), 'pa-match-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--headless=new', '--no-first-run', '--disable-gpu', '--hide-scrollbars', '--window-size=1440,900'], { stdio: 'ignore' });
let cleaned = false;
const cleanup = () => { if (cleaned) return; cleaned = true;
  try { chrome.kill('SIGKILL'); } catch {} rm(profile, { recursive: true, force: true }).catch(() => {}); };
process.on('exit', cleanup);
for (const s of ['SIGINT','SIGTERM','SIGHUP','uncaughtException']) process.on(s, () => { cleanup(); process.exit(1); });

async function wsUrl() {
  for (let i = 0; i < 60; i++) {
    try { const j = await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json();
      if (j.webSocketDebuggerUrl) return j.webSocketDebuggerUrl; } catch {}
    await new Promise(r => setTimeout(r, 300));
  } throw new Error('Chrome 沒起來');
}
const ws = new globalThis.WebSocket(await wsUrl());
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0; const waiting = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); } };
const send = (method, params = {}, sid) => new Promise(res => { const mid = ++id; waiting.set(mid, res);
  ws.send(JSON.stringify({ id: mid, method, params, sessionId: sid })); });
const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank' });
const { result: { sessionId } } = await send('Target.attachToTarget', { targetId, flatten: true });
const S = (m, p) => send(m, p, sessionId);
await S('Page.enable'); await S('Runtime.enable'); await S('DOM.enable'); await S('CSS.enable'); await S('Log.enable');
const evalJs = async e => (await S('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }))?.result?.result?.value;

const rows = [];
for (const url of TARGETS) {
  const isCtrl = TARGETS.length > 1 && url === TARGETS[TARGETS.length - 1];
  console.log(`\n${'='.repeat(70)}\n${isCtrl ? '🔴 負向控制  ' : '候選  '}${url}`);

  await S('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }] });
  await S('Page.navigate', { url });
  await new Promise(r => setTimeout(r, 7000));

  const okForced = await evalJs(`matchMedia('(forced-colors: active)').matches`);
  if (!okForced) { console.log('  🔴 forced-colors 模擬沒生效，本輪作廢'); rows.push({ url, isCtrl, error: 'emulation off' }); continue; }

  // 挑要檢查的元素：可見的按鈕／連結／輸入框／label
  const { result: { root } } = await S('DOM.getDocument', { depth: -1, pierce: true });
  const sels = ['button', 'a[href]', 'input', 'label', 'summary', '[role=button]'];
  const nodeIds = [];
  for (const sel of sels) {
    const r = await S('DOM.querySelectorAll', { nodeId: root.nodeId, selector: sel });
    for (const nid of (r.result?.nodeIds || []).slice(0, 12)) nodeIds.push({ nid, sel });
  }

  let checked = 0, hitNodes = 0;
  const hits = new Map();          // 規則文字 → 命中次數
  const sysColorHits = new Map();  // 系統色關鍵字 → 次數
  for (const { nid } of nodeIds.slice(0, 60)) {
    const r = await S('CSS.getMatchedStylesForNode', { nodeId: nid });
    if (!r.result?.matchedCSSRules) continue;
    checked++;
    let nodeHit = false;
    for (const m of r.result.matchedCSSRules) {
      const rule = m.rule;
      const media = (rule.media || []).map(x => x.text || '').join(' ; ');
      if (!/forced-colors\s*:\s*active/i.test(media)) continue;
      nodeHit = true;
      const decls = (rule.style?.cssProperties || [])
        .filter(p => p.text && !p.disabled)
        .map(p => `${p.name}: ${p.value}`);
      const key = `${rule.selectorList?.text?.slice(0, 70)}  {${decls.join('; ').slice(0, 110)}}`;
      hits.set(key, (hits.get(key) || 0) + 1);
      for (const d of decls) {
        const sc = d.match(/\b(CanvasText|Canvas|LinkText|VisitedText|ButtonText|ButtonFace|ButtonBorder|Highlight|HighlightText|Field|FieldText|GrayText|AccentColor|Mark)\b/);
        if (sc) sysColorHits.set(sc[1], (sysColorHits.get(sc[1]) || 0) + 1);
      }
    }
    if (nodeHit) hitNodes++;
  }

  console.log(`  檢查元素 ${checked} 個 → 命中 @media forced-colors 規則的有 ${hitNodes} 個  ${hitNodes > 0 ? '✅ 作者規則確實生效' : '🔴 一個都沒有'}`);
  console.log(`  不同的規則 ${hits.size} 條；用到的系統色關鍵字：${[...sysColorHits.entries()].map(([k, v]) => `${k}×${v}`).join(', ') || '（無）'}`);
  for (const [k, v] of [...hits.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10)) console.log(`      ×${v}  ${k}`);

  rows.push({ url, isCtrl, checked, hitNodes, ruleCount: hits.size,
    rules: [...hits.entries()].map(([k, v]) => ({ rule: k, n: v })),
    sysColors: Object.fromEntries(sysColorHits) });
}
cleanup();
await writeFile(new URL('./_pa-matched-2026-09-30.json', import.meta.url), JSON.stringify({ at: new Date().toISOString(), rows }, null, 2));

console.log(`\n${'='.repeat(70)}\n判定（命中數＝作者規則真的作用在元素上，不是推論）`);
for (const r of rows) {
  if (r.error) { console.log(`  ${r.isCtrl ? '控制' : '候選'} ${r.url.slice(0,48).padEnd(50)} ${r.error}`); continue; }
  console.log(`  ${r.isCtrl ? '控制' : '候選'} ${r.url.slice(0,48).padEnd(50)} 命中節點 ${String(r.hitNodes).padStart(3)}/${r.checked}  規則 ${r.ruleCount} 條`);
}
const ctrl = rows.find(r => r.isCtrl && !r.error);
const cands = rows.filter(r => !r.isCtrl && !r.error);
if (ctrl) {
  const sep = cands.some(c => c.hitNodes > 0) && ctrl.hitNodes === 0;
  console.log(`\n  🔴 鑑別力：${sep ? '✅ 候選有命中、控制為 0 —— 量到的是作者行為'
    : ctrl.hitNodes > 0 ? '⚠️ 控制也命中，控制站選錯了（它其實有寫）'
    : '⚠️ 候選也沒命中，不能宣稱這站有做'}`);
}
console.log('\n→ scripts/_pa-matched-2026-09-30.json');
