#!/usr/bin/env node
/**
 * _pa-btn-why-2026-09-30.mjs — NHS 三個頁面按鈕全部抽到 0 顆，先看到現象再改（G-11 第 1 條）
 *
 * 不猜原因。開真瀏覽器，把 capture.mjs 的四道關卡逐一重跑，
 * 印出「每一顆 nhsuk-button 是卡在哪一關」：
 *   ① 選到了嗎（btnSel 命中）
 *   ② vis()：寬高 >1、display、visibility、opacity
 *   ③ isThirdParty()：closest(THIRD_PARTY_SEL)
 *   ④ looksLikeButton()：底色／邊框／padding／尺寸／文字長度
 */
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const URL_ = process.argv[2] || 'https://api.example.com/design-system/components/care-cards';
const PORT = 9333 + Math.floor(Math.random() * 300);
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const profile = await mkdtemp(path.join(tmpdir(), 'pa-btn-'));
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
await S('Page.enable'); await S('Runtime.enable'); await S('Log.enable');
await S('Page.navigate', { url: URL_ });
await new Promise(r => setTimeout(r, 7000));

const EXPR = String.raw`(() => {
  const isTransparent = c => !c || c === 'transparent' || /rgba\(\s*0\s*,\s*0\s*,\s*0\s*,\s*0\s*\)/.test(c);
  const vis = el => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el);
    return r.width > 1 && r.height > 1 && s.display !== 'none' && s.visibility !== 'hidden' && parseFloat(s.opacity) > 0.05; };
  const THIRD = ['[class*="mkto" i]','[class*="chat" i]','[id*="chat" i]','[class*="cookie" i]','[id*="cookie" i]',
                 '[class*="consent" i]','[class*="gdpr" i]','[class*="onetrust" i]','[class*="banner" i]'].join(',');
  const looksLikeButton = (el, s, r) => {
    const hasBg = !isTransparent(s.backgroundColor) || (s.backgroundImage && s.backgroundImage !== 'none');
    const hasBorder = parseFloat(s.borderTopWidth) > 0 && !isTransparent(s.borderTopColor);
    const ring = s.boxShadow && s.boxShadow !== 'none' && /0px 0px 0px 1px|inset/.test(s.boxShadow);
    const padX = parseFloat(s.paddingLeft) + parseFloat(s.paddingRight);
    const padY = parseFloat(s.paddingTop) + parseFloat(s.paddingBottom);
    const hasPad = padX >= 12 || padY >= 8;
    const sane = r.width >= 32 && r.width <= 900 && r.height >= 18 && r.height <= 140;
    const txt = (el.textContent || '').trim();
    const shortText = txt.length > 0 && txt.length <= 40;
    return { hasBg, hasBorder, ring, hasPad, sane, shortText,
             padX, padY, w: Math.round(r.width), h: Math.round(r.height), txtLen: txt.length };
  };
  const out = [];
  /* 只看頂層文件（iframe 內的本來就抓不到，這裡要確認頂層的為何也是 0） */
  for (const el of document.querySelectorAll('.nhsuk-button, button, a[class*=button], [role=button]')) {
    const s = getComputedStyle(el), r = el.getBoundingClientRect();
    const inIframe = false;
    const third = el.closest(THIRD);
    out.push({
      cls: String(el.className || el.tagName).slice(0, 56),
      tag: el.tagName.toLowerCase(),
      visible: vis(el),
      rect: [Math.round(r.width), Math.round(r.height)],
      display: s.display, visibility: s.visibility, opacity: s.opacity,
      thirdParty: third ? String(third.className || third.tagName).slice(0, 44) : null,
      look: looksLikeButton(el, s, r),
      bg: s.backgroundColor, bw: s.borderTopWidth, bc: s.borderTopColor,
    });
  }
  return { n: out.length, iframes: document.querySelectorAll('iframe').length, out };
})()`;

const r = await S('Runtime.evaluate', { expression: EXPR, returnByValue: true, awaitPromise: true });
const v = r?.result?.result?.value;
cleanup();
if (!v) { console.log('取樣失敗', JSON.stringify(r).slice(0, 400)); process.exit(1); }

console.log(`${URL_}\n頂層按鈕候選 ${v.n} 個（iframe ${v.iframes} 個，其內容本來就抓不到）\n`);
const cnt = { notVisible: 0, thirdParty: 0, failLook: 0, pass: 0 };
for (const b of v.out) {
  const L = b.look;
  const lookOk = (L.hasBg || L.hasBorder || L.ring || L.hasPad) && L.sane && L.shortText;
  let verdict;
  if (!b.visible) { verdict = '🔴 ②不可見'; cnt.notVisible++; }
  else if (b.thirdParty) { verdict = `🔴 ③第三方(${b.thirdParty})`; cnt.thirdParty++; }
  else if (!lookOk) {
    const why = [!L.sane && `尺寸${L.w}x${L.h}`, !L.shortText && `文字${L.txtLen}字`,
                 !(L.hasBg||L.hasBorder||L.ring||L.hasPad) && '無底色/邊框/padding'].filter(Boolean).join(' ');
    verdict = `🔴 ④外觀不像(${why})`; cnt.failLook++;
  } else { verdict = '✅ 通過'; cnt.pass++; }
  console.log(`  ${verdict.padEnd(40)} <${b.tag} class="${b.cls}"> ${b.rect[0]}x${b.rect[1]} bg=${b.bg} border=${b.bw} ${b.bc}`);
}
console.log(`\n統計：不可見 ${cnt.notVisible} / 第三方 ${cnt.thirdParty} / 外觀不像 ${cnt.failLook} / 通過 ${cnt.pass}`);
