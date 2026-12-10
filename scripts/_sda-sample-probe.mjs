#!/usr/bin/env node
/**
 * 一次性診斷：scroll-driven-animations 為什麼 buttons 4/39、cards 0/18。
 *
 * G-7：sampleHealth 有 warning 就要停下來查清楚原因，不能往下做。
 * 這支要證偽兩個假設，不是要證實：
 *   H1  .card 的 `animation: appear` 起始 opacity:0，捲動前被 vis() 濾掉；
 *       捲動後 view() timeline 推進，opacity 才變 1。
 *   H2  .card 預設態無 background / border / shadow（只有 :hover 才有），
 *       所以即使可見也過不了 capture.mjs 的卡片「上色」濾網（第 662-663 行）。
 *
 * 用線上頁面量，因為 view() timeline 需要真實捲動容器。
 * 依 repo 既有做法用裸 CDP，不引入 npm 相依。
 */
import { spawn } from 'node:child_process';

const URL = 'https://api.example.com/';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9411;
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
  let id = 0;
  const pending = new Map();
  ws.addEventListener('message', ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) {
      const { resolve, reject } = pending.get(m.id);
      pending.delete(m.id);
      m.error ? reject(new Error(m.error.message)) : resolve(m.result);
    }
  });
  return (method, params = {}, sessionId) => {
    const mid = ++id;
    return new Promise((resolve, reject) => {
      pending.set(mid, { resolve, reject });
      ws.send(JSON.stringify({ id: mid, method, params, sessionId }));
      setTimeout(() => {
        if (pending.has(mid)) { pending.delete(mid); reject(new Error(`${method} 逾時`)); }
      }, 30000);
    });
  };
}

const userDir = `/tmp/sda-probe-${Date.now()}`;
const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${userDir}`,
  '--no-first-run', '--disable-extensions',
  '--window-size=1280,900', 'about:blank',
], { stdio: 'ignore' });

const MEASURE = `(() => {
  const cards = [...document.querySelectorAll('.card')];
  const btns  = [...document.querySelectorAll('.button')];
  const vis = el => {
    const r = el.getBoundingClientRect(), s = getComputedStyle(el);
    return r.width > 1 && r.height > 1 && s.display !== 'none' &&
           s.visibility !== 'hidden' && parseFloat(s.opacity) > 0.05;
  };
  const paint = el => {
    const r = el.getBoundingClientRect(), s = getComputedStyle(el);
    const transparent = /rgba\\(0, 0, 0, 0\\)|transparent/.test(s.backgroundColor);
    return r.width > 120 && r.height > 60 &&
           (!transparent || parseFloat(s.borderTopWidth) > 0 || s.boxShadow !== 'none');
  };
  return {
    cardTotal: cards.length,
    cardVisible: cards.filter(vis).length,
    cardPassPaint: cards.filter(paint).length,
    cardPassBoth: cards.filter(e => vis(e) && paint(e)).length,
    btnTotal: btns.length,
    btnVisible: btns.filter(vis).length,
    sampleCard: cards.slice(0, 3).map(el => {
      const s = getComputedStyle(el);
      return { opacity: s.opacity, bg: s.backgroundColor,
               border: s.borderTopWidth + ' ' + s.borderTopStyle, shadow: s.boxShadow };
    }),
  };
})()`;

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

  const snap = async label => {
    const { result } = await send('Runtime.evaluate',
      { expression: MEASURE, returnByValue: true }, sessionId);
    const d = result.value;
    console.log(`\n【${label}】`);
    console.log('  .card 總數            :', d.cardTotal);
    console.log('  通過 vis()（可見）    :', d.cardVisible);
    console.log('  通過尺寸+上色濾網     :', d.cardPassPaint);
    console.log('  兩關都過（會被收樣）  :', d.cardPassBoth);
    console.log('  .button 總數 / 可見   :', d.btnTotal, '/', d.btnVisible);
    d.sampleCard.forEach((c, i) =>
      console.log(`    card[${i}] opacity=${c.opacity} bg=${c.bg} border=${c.border} shadow=${c.shadow}`));
    return d;
  };

  const a = await snap('捲動前（capture.mjs 當時的狀態）');

  await send('Runtime.evaluate', {
    expression: `(async () => {
      const step = window.innerHeight * 0.5;
      for (let y = 0; y < document.body.scrollHeight; y += step) {
        window.scrollTo(0, y); await new Promise(r => setTimeout(r, 150));
      }
      window.scrollTo(0, document.body.scrollHeight);
      await new Promise(r => setTimeout(r, 600));
    })()`,
    awaitPromise: true, returnByValue: true,
  }, sessionId);
  const b = await snap('逐段捲到底之後');

  await send('Runtime.evaluate', {
    expression: `(() => { const s=document.createElement('style');
      s.textContent='.card{animation:none !important;opacity:1 !important;clip-path:none !important;translate:none !important;}';
      document.head.appendChild(s); })()`,
    returnByValue: true,
  }, sessionId);
  await sleep(400);
  const c = await snap('強制 animation:none; opacity:1（隔離 H2）');

  console.log('\n================ 判定 ================');
  console.log('H1（動畫起始 opacity:0 擋住取樣）:',
    b.cardVisible > a.cardVisible
      ? `✅ 成立（可見數 ${a.cardVisible} → ${b.cardVisible}）`
      : `❌ 不成立（${a.cardVisible} → ${b.cardVisible}）`);
  console.log('H2（.card 預設態無 bg/border/shadow，過不了上色濾網）:',
    c.cardPassPaint === 0
      ? '✅ 成立（全部強制可見後，仍 0 張通過上色濾網）'
      : `❌ 不成立（${c.cardPassPaint} 張通過）`);
  ws.close();
} finally {
  chrome.kill();
}
