#!/usr/bin/env node
/* 2026-10-31 dads（design.digital.go.jp）CJK 字間規則逐條展開
 * 回答：①那幾條宣告掛在哪些選擇器上（系統 or 試用）②UA 初始值是多少（about:blank 量，不靠記憶）
 *       ③線上 computed：帶 trim-start 的元素是哪些 tag／class
 * 用法：node scripts/_dads-rules-2026-10-31.mjs [url]
 */
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const URL_ = process.argv[2] || 'https://api.example.com/dads/';
const PORT = 9333 + Math.floor(Math.random() * 300);
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const profile = await mkdtemp(path.join(tmpdir(), 'dads-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--headless=new', '--no-first-run', '--disable-gpu', '--hide-scrollbars', '--window-size=1440,900'], { stdio: 'ignore' });
let cleaned = false;
const cleanup = () => { if (cleaned) return; cleaned = true; try { chrome.kill('SIGKILL'); } catch {} rm(profile, { recursive: true, force: true }).catch(() => {}); };
process.on('exit', cleanup);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP', 'uncaughtException']) process.on(s, e => { if (e?.stack) console.error(e.stack); cleanup(); process.exit(1); });
let ws;
for (let i = 0; i < 60 && !ws; i++) { try { const j = await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json(); ws = new WebSocket(j.webSocketDebuggerUrl); } catch { await new Promise(r => setTimeout(r, 300)); } }
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0; const waiting = new Map(); const sheets = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data);
  if (m.id && waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); }
  else if (m.method === 'CSS.styleSheetAdded') sheets.set(m.params.header.styleSheetId, m.params.header); };
const send = (method, params = {}, sessionId) => new Promise(res => { const mid = ++id; waiting.set(mid, res); ws.send(JSON.stringify({ id: mid, method, params, sessionId })); });
const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank' });
const { result: { sessionId } } = await send('Target.attachToTarget', { targetId, flatten: true });
const S = (m, p) => send(m, p, sessionId);
const ev = async x => (await S('Runtime.evaluate', { expression: x, returnByValue: true })).result?.result?.value;
await S('Page.enable'); await S('DOM.enable'); await S('CSS.enable');

const PROPS = ['textSpacingTrim', 'textAutospace', 'hangingPunctuation', 'lineBreak', 'wordBreak', 'textWrapStyle', 'fontFeatureSettings', 'fontKerning'];
console.log('UA 初始值（about:blank 的 <p>）:', await ev(`(()=>{const p=document.createElement('p');document.body.appendChild(p);const c=getComputedStyle(p);return Object.fromEntries(${JSON.stringify(PROPS)}.map(k=>[k,c[k]]))})()`));

await S('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
await S('Page.navigate', { url: URL_ });
await new Promise(r => setTimeout(r, 7000));

const RE = /(text-spacing-trim|text-autospace|text-spacing|hanging-punctuation|line-break|word-break|overflow-wrap|text-wrap(?:-style|-mode)?|font-feature-settings|font-kerning|letter-spacing|font-variant-east-asian)\s*:/i;
for (const [sid, h] of sheets) {
  const txt = (await S('CSS.getStyleSheetText', { styleSheetId: sid })).result?.text || '';
  const clean = txt.replace(/\/\*[\s\S]*?\*\//g, '');
  const hits = [];
  // 粗略切規則：selector { body }（含 @media 外層也會被包進 selector 字串，足夠辨識）
  for (const m of clean.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const body = m[2];
    const decls = body.split(';').filter(d => RE.test(d)).map(d => d.trim());
    if (decls.length) hits.push(`${m[1].trim().replace(/\s+/g, ' ').slice(0, 110)}  { ${decls.join('; ')} }`);
  }
  if (hits.length) { console.log(`\n── ${h.sourceURL || '(inline)'}  ${txt.length}B  命中 ${hits.length}（顯示 ${Math.min(hits.length, 80)}／${hits.length}${hits.length > 80 ? ' ⚠ 被截斷' : ''}）`); hits.slice(0, 80).forEach(x => console.log('  ' + x)); }
}
console.log('\n── computed 分佈（文字元素）');
console.log(JSON.stringify(await ev(`(()=>{
  const props=${JSON.stringify(PROPS)};
  const els=[...document.querySelectorAll('body *')].filter(e=>[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()));
  const out={}; for(const k of props){const m={}; for(const e of els){const v=getComputedStyle(e)[k]; const tag=e.tagName.toLowerCase(); (m[v] ||= {}); m[v][tag]=(m[v][tag]||0)+1;} out[k]=m;}
  return {n:els.length, html:Object.fromEntries(props.map(k=>[k,getComputedStyle(document.documentElement)[k]])), body:Object.fromEntries(props.map(k=>[k,getComputedStyle(document.body)[k]])), out};
})()`), null, 1).slice(0, 6000));
cleanup(); process.exit(0);
