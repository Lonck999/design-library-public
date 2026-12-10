#!/usr/bin/env node
/* 2026-10-31 問 CDP：dads 上 text-spacing-trim / line-break 的 computed 值是哪條規則給的
 * 起因：_dads-rules 的正則只找到 1 條 trim-start（back-link），但 computed 有 141 個元素是 trim-start。
 * 🔴 不猜（G-11）：用 CSS.getMatchedStylesForNode 直接問瀏覽器。
 */
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
const URL_ = process.argv[2] || 'https://api.example.com/dads/';
const SEL = (process.argv[3] || 'main li,main p,main dt,main h2,main h3,main a').split(',');
const PORT = 9333 + Math.floor(Math.random() * 300);
const profile = await mkdtemp(path.join(tmpdir(), 'dadsm-'));
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--headless=new', '--no-first-run', '--disable-gpu', '--window-size=1440,900'], { stdio: 'ignore' });
let cleaned = false;
const cleanup = () => { if (cleaned) return; cleaned = true; try { chrome.kill('SIGKILL'); } catch {} rm(profile, { recursive: true, force: true }).catch(() => {}); };
process.on('exit', cleanup);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP', 'uncaughtException']) process.on(s, e => { if (e?.stack) console.error(e.stack); cleanup(); process.exit(1); });
let ws;
for (let i = 0; i < 60 && !ws; i++) { try { const j = await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json(); ws = new WebSocket(j.webSocketDebuggerUrl); } catch { await new Promise(r => setTimeout(r, 300)); } }
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0; const waiting = new Map(); const sheets = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); } else if (m.method === 'CSS.styleSheetAdded') sheets.set(m.params.header.styleSheetId, m.params.header); };
const send = (method, params = {}, sessionId) => new Promise(res => { const mid = ++id; waiting.set(mid, res); ws.send(JSON.stringify({ id: mid, method, params, sessionId })); });
const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank' });
const { result: { sessionId } } = await send('Target.attachToTarget', { targetId, flatten: true });
const S = (m, p) => send(m, p, sessionId);
await S('Page.enable'); await S('DOM.enable'); await S('CSS.enable');
await S('Page.navigate', { url: URL_ });
await new Promise(r => setTimeout(r, 7000));
const { result: { root } } = await S('DOM.getDocument', { depth: -1 });
const WANT = /^(text-spacing-trim|text-autospace|line-break|word-break|hanging-punctuation|text-wrap|text-wrap-style|letter-spacing|overflow-wrap|font-feature-settings)$/;
const seen = new Set();
for (const sel of SEL) {
  const r = await S('DOM.querySelector', { nodeId: root.nodeId, selector: sel.trim() });
  const nodeId = r.result?.nodeId; if (!nodeId) { console.log(`(${sel} 不存在)`); continue; }
  const m = (await S('CSS.getMatchedStylesForNode', { nodeId })).result;
  const report = (rules, label) => {
    for (const rm of rules || []) {
      const rule = rm.rule; const props = (rule.style.cssProperties || []).filter(p => WANT.test(p.name) && !p.disabled && p.text);
      if (!props.length) continue;
      const key = label + rule.selectorList.text + props.map(p => p.name + p.value).join();
      if (seen.has(key)) continue; seen.add(key);
      const src = sheets.get(rule.styleSheetId)?.sourceURL || rule.origin;
      const layers = (rule.layers || []).map(l => l.text).join('>');
      const media = (rule.media || []).map(x => x.text).join(' & ');
      const nest = (rule.nestingSelectors || []).join(' > ');
      console.log(`[${sel}${label}] ${rule.selectorList.text}${nest ? '  (nested in ' + nest + ')' : ''}${layers ? '  @layer ' + layers : ''}${media ? '  @media ' + media : ''}\n    ${props.map(p => `${p.name}: ${p.value}`).join('; ')}   ← ${src.split('/').pop()}`);
    }
  };
  report(m.matchedCSSRules, '');
  (m.inherited || []).forEach((inh, i) => report(inh.matchedCSSRules, ` 繼承#${i + 1}`));
}
cleanup(); process.exit(0);
