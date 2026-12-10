#!/usr/bin/env node
/* 2026-10-31 cjk-line-breaking 第 2 份 —— 候選站實測（CDP 版）
 *
 * 承 BACKLOG 2026-10-06「第 1 份沒有碰到的三個方向」：
 *   ① text-spacing-trim 型（行首行末全角標點擠掉半個字身）
 *   ② hanging-punctuation 型（標點掛出版心）
 *   ③ 中文 clreq 方向（漢字↔西文四分空 = text-autospace）
 * 10-06 的 _cand-textspace 是 fetch 版：CSS 由 JS 注入的站抓不到
 * （BACKLOG 10-27 記：sspai／douban／asahi／wantedly／speakerdeck）⇒ 本支改 CDP：
 *   - CSS.styleSheetAdded + CSS.getStyleSheetText 拿**所有**樣式表（含 JS 注入、跨網域）
 *   - 另量 computed：真的有多少元素的值不是初始值（G-27：線上要真的渲染）
 *
 * 🔴 G-20：預設值不算。初始值不靠記憶 —— 在 about:blank 量一個 <p> 的 computed 當基準。
 * 🔴 G-7：每張樣式表記來源 host，第一方／外站分開算。
 * 🔴 exit handler 必備（scripts/LESSONS.md §十三）。
 *
 * 用法：node scripts/_cand-cjkspace-2026-10-31.mjs <url> [...]
 */
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const SITES = process.argv.slice(2);
const PORT = 9333 + Math.floor(Math.random() * 300);
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const profile = await mkdtemp(path.join(tmpdir(), 'cjkspace-'));
const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--headless=new', '--no-first-run', '--disable-gpu', '--hide-scrollbars',
  '--window-size=1440,900', '--lang=ja',
], { stdio: 'ignore' });
let cleaned = false;
const cleanup = () => { if (cleaned) return; cleaned = true; try { chrome.kill('SIGKILL'); } catch {} rm(profile, { recursive: true, force: true }).catch(() => {}); };
process.on('exit', cleanup);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP', 'uncaughtException']) process.on(s, (e) => { if (e?.stack) console.error(e.stack); cleanup(); process.exit(1); });

async function wsUrl() {
  for (let i = 0; i < 60; i++) {
    try { const j = await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json(); if (j.webSocketDebuggerUrl) return j.webSocketDebuggerUrl; } catch {}
    await new Promise(r => setTimeout(r, 300));
  }
  throw new Error('Chrome 沒起來');
}
const ws = new globalThis.WebSocket(await wsUrl());
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0; const waiting = new Map(); const listeners = [];
ws.onmessage = e => {
  const m = JSON.parse(e.data);
  if (m.id && waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); }
  else if (m.method) listeners.forEach(f => f(m));
};
const send = (method, params = {}, sessionId) => new Promise(res => {
  const mid = ++id; waiting.set(mid, res);
  ws.send(JSON.stringify({ id: mid, method, params, sessionId }));
});
const withTimeout = (p, ms) => Promise.race([p, new Promise(r => setTimeout(() => r({ timeout: true }), ms))]);

const mask = c => c.replace(/\/\*[\s\S]*?\*\//g, ' ');
const BAD = ['unset', 'initial', 'revert', 'inherit', 'revert-layer'];
const decl = (t, prop) => {
  const re = new RegExp(`(?:^|[;{\\s])(?:${prop})\\s*:\\s*([^;}!]+)`, 'gi');
  const vals = new Map();
  for (const m of t.matchAll(re)) {
    const v = m[1].trim().toLowerCase().replace(/\s+/g, ' ').slice(0, 40);
    if (BAD.includes(v)) continue;
    vals.set(v, (vals.get(v) || 0) + 1);
  }
  return vals;
};
const fmt = vals => [...vals.entries()].sort((a, b) => b[1] - a[1]).map(([v, c]) => `${v}×${c}`).join(' | ') || '—';

const COMPUTED = `(() => {
  const props = ['textSpacingTrim','textAutospace','hangingPunctuation','lineBreak','wordBreak','textWrapStyle','fontVariantEastAsian','fontFeatureSettings'];
  const base = (() => { const p = document.createElement('p'); p.lang='ja'; document.body.appendChild(p);
    const cs = getComputedStyle(p); const o = {}; props.forEach(k => o[k] = cs[k]); p.remove(); return o; })();
  const els = [...document.querySelectorAll('body *')].filter(e => e.childNodes.length && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()));
  const out = {}; props.forEach(k => out[k] = {});
  for (const e of els) { const cs = getComputedStyle(e);
    for (const k of props) { const v = cs[k]; if (v === undefined) continue; out[k][v] = (out[k][v] || 0) + 1; } }
  const langs = {}; document.querySelectorAll('[lang]').forEach(e => { const l = e.getAttribute('lang'); langs[l] = (langs[l]||0)+1; });
  return { base, out, textEls: els.length, htmlLang: document.documentElement.lang, langs, title: document.title, href: location.href,
    nEls: document.querySelectorAll('*').length };
})()`;

const rank = [];
for (const url of SITES) {
  const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank' });
  const { result: { sessionId } } = await send('Target.attachToTarget', { targetId, flatten: true });
  const S = (m, p) => send(m, p, sessionId);
  const sheets = new Map();
  const on = m => { if (m.sessionId === sessionId && m.method === 'CSS.styleSheetAdded') sheets.set(m.params.header.styleSheetId, m.params.header); };
  listeners.push(on);
  try {
    await S('Page.enable'); await S('DOM.enable'); await S('CSS.enable');
    await S('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
    const nav = await withTimeout(S('Page.navigate', { url }), 25000);
    if (nav.timeout) throw new Error('navigate timeout');
    if (nav.result?.errorText) throw new Error(nav.result.errorText);
    await new Promise(r => setTimeout(r, 7000));
    const ev = await withTimeout(S('Runtime.evaluate', { expression: COMPUTED, returnByValue: true }), 20000);
    const c = ev.result?.result?.value;
    if (!c) throw new Error('evaluate 失敗 ' + JSON.stringify(ev.result?.exceptionDetails?.exception?.description || ev).slice(0, 200));
    const pageHost = new URL(c.href).hostname.replace(/^www\./, '');
    const root = pageHost.split('.').slice(-2).join('.');
    let fp = '', off = '', fpB = 0, offB = 0; const offHosts = new Set();
    for (const [sid, h] of sheets) {
      const r = await withTimeout(S('CSS.getStyleSheetText', { styleSheetId: sid }), 8000);
      const txt = r.result?.text || '';
      let host = '';
      try { host = h.sourceURL ? new URL(h.sourceURL).hostname : ''; } catch {}
      const first = !host || host.endsWith(root) || /jsdelivr|unpkg/.test(host);
      if (first) { fp += '\n' + txt; fpB += txt.length; } else { off += '\n' + txt; offB += txt.length; offHosts.add(host); }
    }
    const t = mask(fp);
    const D = {
      'text-spacing-trim': decl(t, 'text-spacing-trim'),
      'text-autospace': decl(t, 'text-autospace'),
      'text-spacing': decl(t, 'text-spacing'),
      'hanging-punctuation': decl(t, 'hanging-punctuation'),
      'line-break': decl(t, 'line-break'),
      'word-break': decl(t, 'word-break'),
      'text-wrap(-style)': decl(t, 'text-wrap(?:-style)?'),
      'font-variant-east-asian': decl(t, 'font-variant-east-asian'),
    };
    const palt = (t.match(/["'](palt|halt|vpal|vhal|pwid|hwid|chws|vchw)["']/g) || []).length;
    const lang = (t.match(/:lang\(/g) || []).length;
    const sum = m => [...m.values()].reduce((a, b) => a + b, 0);
    const core = sum(D['text-spacing-trim']) + sum(D['text-autospace']) + sum(D['text-spacing']) + sum(D['hanging-punctuation']) + (t.match(/["']chws["']/g) || []).length;
    // computed：非基準值的元素數
    const nonBase = {};
    for (const [k, m] of Object.entries(c.out)) {
      nonBase[k] = Object.entries(m).filter(([v]) => v !== c.base[k]).map(([v, n]) => `${v}×${n}`).join(' | ') || '—';
    }
    console.log(`\n${'='.repeat(74)}\n${c.href}  「${(c.title || '').slice(0, 40)}」 lang=${c.htmlLang} 元素=${c.nEls} 文字元素=${c.textEls}`);
    console.log(`  CSS 第一方 ${(fpB / 1024).toFixed(0)}KB / 外站 ${(offB / 1024).toFixed(0)}KB ${offHosts.size ? '⚠ ' + [...offHosts].slice(0, 5).join(',') : '✅'}  樣式表 ${sheets.size}`);
    for (const [k, m] of Object.entries(D)) if (m.size) console.log(`  ${k.padEnd(24)} ${fmt(m)}`);
    console.log(`  palt/halt/chws 等 ${palt}   :lang() ${lang}   [lang] 屬性 ${JSON.stringify(c.langs).slice(0, 80)}`);
    console.log(`  computed 基準 ${JSON.stringify(c.base)}`);
    for (const [k, v] of Object.entries(nonBase)) if (v !== '—') console.log(`  computed≠基準 ${k.padEnd(22)} ${v.slice(0, 120)}`);
    console.log(`  → 🔴core(①②③宣告)=${core}`);
    rank.push({ url: c.href, core, palt, lang, fpKB: Math.round(fpB / 1024), offKB: Math.round(offB / 1024) });
  } catch (e) {
    console.log(`\n${'='.repeat(74)}\n${url}\n  ✗ ${e.message}`);
    rank.push({ url, core: -1, err: e.message });
  } finally {
    listeners.splice(listeners.indexOf(on), 1);
    await send('Target.closeTarget', { targetId });
  }
}
console.log(`\n${'#'.repeat(74)}\n排名（core = text-spacing-trim / text-autospace / text-spacing / hanging-punctuation / chws 的真宣告數）`);
rank.sort((a, b) => b.core - a.core).forEach((r, i) => console.log(
  `${String(i + 1).padStart(2)}. core=${String(r.core).padStart(3)} ${r.err ? '✗ ' + r.err : `palt=${r.palt} :lang=${r.lang} 1st=${r.fpKB}KB off=${r.offKB}KB`} ${r.url}`));
cleanup();
process.exit(0);
