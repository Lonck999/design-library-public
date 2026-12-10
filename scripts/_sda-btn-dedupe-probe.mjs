#!/usr/bin/env node
/**
 * 第二問：37 個可見 .button 為什麼只收到 4 個樣本？
 *
 * capture.mjs 第 600-608 行對按鈕做**樣式簽章去重**
 * （bg|radius|borderWidth|color|paddingLeft|fontSize）。
 * 所以 4 有兩種可能：
 *   H3  去重後真的只有 4 種按鈕變體（資料是對的，warning 是假警報）
 *   H4  有更多變體但被別的關卡濾掉（第三方排除／host 找不到／slice(0,14)）
 *
 * 做法：在線上頁面用**同一組簽章**自己算一次 distinct 數，
 * 並印出每一種簽章的成員數與代表文字。
 */
import { spawn } from 'node:child_process';

const URL = 'https://api.example.com/';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9412;
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function waitCDP(port) {
  for (let i = 0; i < 50; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (r.ok) return (await r.json()).webSocketDebuggerUrl;
    } catch {}
    await sleep(200);
  }
  throw new Error('Chrome CDP 沒開起來');
}
function makeClient(ws) {
  let id = 0; const pending = new Map();
  ws.addEventListener('message', ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) {
      const { resolve, reject } = pending.get(m.id); pending.delete(m.id);
      m.error ? reject(new Error(m.error.message)) : resolve(m.result);
    }
  });
  return (method, params = {}, sessionId) => {
    const mid = ++id;
    return new Promise((resolve, reject) => {
      pending.set(mid, { resolve, reject });
      ws.send(JSON.stringify({ id: mid, method, params, sessionId }));
      setTimeout(() => { if (pending.has(mid)) { pending.delete(mid); reject(new Error(method + ' 逾時')); } }, 30000);
    });
  };
}

const userDir = `/tmp/sda-btn-${Date.now()}`;
const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${userDir}`,
  '--no-first-run', '--disable-extensions', '--window-size=1280,900', 'about:blank',
], { stdio: 'ignore' });

try {
  const wsUrl = await waitCDP(PORT);
  const ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => {
    ws.addEventListener('open', res, { once: true });
    ws.addEventListener('error', rej, { once: true });
  });
  const send = makeClient(ws);
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  await send('Page.enable', {}, sessionId);
  await send('Runtime.enable', {}, sessionId);
  await send('Emulation.setDeviceMetricsOverride',
    { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }, sessionId);
  await send('Page.navigate', { url: URL }, sessionId);
  await sleep(4000);

  const { result } = await send('Runtime.evaluate', {
    expression: `(() => {
      const els = [...document.querySelectorAll('a,button,.button,[role=button],input[type=submit]')];
      const vis = el => {
        const r = el.getBoundingClientRect(), s = getComputedStyle(el);
        return r.width > 1 && r.height > 1 && s.display !== 'none' &&
               s.visibility !== 'hidden' && parseFloat(s.opacity) > 0.05;
      };
      const looksBtn = el => {
        const s = getComputedStyle(el);
        const transparent = /rgba\\(0, 0, 0, 0\\)|transparent/.test(s.backgroundColor);
        return !transparent || parseFloat(s.borderTopWidth) > 0;
      };
      const cand = els.filter(e => vis(e) && looksBtn(e));
      const groups = new Map();
      for (const el of cand) {
        const s = getComputedStyle(el);
        const key = [s.backgroundColor, s.borderRadius, s.borderTopWidth,
                     s.color, s.paddingLeft, s.fontSize].join('|');
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push((el.textContent || '').trim().slice(0, 24));
      }
      return {
        allAnchorsAndButtons: els.length,
        visible: els.filter(vis).length,
        looksLikeButton: cand.length,
        distinctSignatures: groups.size,
        groups: [...groups.entries()].map(([k, v]) => ({ sig: k, n: v.length, sample: v.slice(0, 3) })),
      };
    })()`, returnByValue: true,
  }, sessionId);

  const d = result.value;
  console.log('a/button/.button 元素總數 :', d.allAnchorsAndButtons);
  console.log('其中可見                  :', d.visible);
  console.log('有底色或邊框（像按鈕）    :', d.looksLikeButton);
  console.log('去重後的樣式簽章數        :', d.distinctSignatures);
  console.log('\n各簽章：');
  d.groups.forEach((g, i) => {
    console.log(`  [${i}] ${g.n} 個 ── ${JSON.stringify(g.sample)}`);
    console.log(`       ${g.sig}`);
  });
  console.log('\n================ 判定 ================');
  console.log('H3（真的只有這麼多變體，warning 是去重造成的假警報）:',
    d.distinctSignatures <= 6 ? `✅ 成立（distinct=${d.distinctSignatures}）`
                              : `❌ 不成立（distinct=${d.distinctSignatures}，capture 只收到 4）`);
  ws.close();
} finally {
  chrome.kill();
}
