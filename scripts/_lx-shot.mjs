/**
 * latex-manuscript 的預覽截圖。
 *
 * 🔴 截圖前先做三道健檢，缺一道就可能存下一張「看起來沒問題」的壞圖：
 *   ① 不是 chrome-error 頁、元素數合理
 *   ② webfont 真的載入（不是 fallback）—— 這份 bundle 的識別度靠字型
 *   ③ 🔴 `smcp` 真的生效：量同一段文字在 small-caps 開／關時的寬度，
 *      一樣寬 = 特性沒作用（合成版與真 smcp 寬度不同）
 *
 * 深淺各拍一張，因為這份的深色是 class 切換（capture 抓不到）。
 */
import { spawn } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const BUNDLE = path.join(ROOT, 'bundles/latex-manuscript');
const OUT = path.join(BUNDLE, 'assets');
const port = 9910 + Math.floor(Math.random() * 80);
const sleep = ms => new Promise(r => setTimeout(r, ms));

const PAGES = [
  ['examples/home.html', 'preview-home.png', false],
  ['examples/ui-kit.html', 'preview-ui-kit.png', false],
  ['examples/home.html', 'preview-home-dark.png', true],
];

fs.mkdirSync(OUT, { recursive: true });

const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
  `--remote-debugging-port=${port}`, `--user-data-dir=/tmp/lx-shot-${Date.now()}`,
  '--no-first-run', '--allow-file-access-from-files',
  '--window-size=1440,1000', 'about:blank'
], { stdio: 'ignore' });

let ws, id = 0;
const pending = new Map();
const send = (m, p, s) => {
  const i = ++id;
  ws.send(JSON.stringify({ id: i, method: m, params: p, sessionId: s }));
  return new Promise((res, rej) => {
    pending.set(i, { res, rej });
    setTimeout(() => rej(new Error('timeout ' + m)), 30000);
  });
};

/* 🔴 smcp 生效檢查：同一串字，開 small-caps 與關 small-caps 的寬度必須不同。
   合成版（browser fake）也會變寬，所以這裡再加一條：
   真 smcp 的寬度變化幅度較小（字母被替換成專門設計的小型大寫字符）。
   → 判準只用「有沒有變化」，變化量寫進輸出供人看。 */
const SMCP_PROBE = `(() => {
  const mk = caps => {
    const s = document.createElement('span');
    s.textContent = 'Libertinus Manuscript';
    s.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;'
      + 'font-family:"Libertinus Serif";font-size:40px;font-variant-caps:' + caps;
    document.body.appendChild(s);
    const w = s.getBoundingClientRect().width;
    s.remove();
    return w;
  };
  const off = mk('normal'), on = mk('small-caps');
  return JSON.stringify({
    u: location.href,
    n: document.querySelectorAll('*').length,
    fontOk: document.fonts.check('20px "Libertinus Serif"'),
    smcpOff: Math.round(off * 100) / 100,
    smcpOn: Math.round(on * 100) / 100,
    smcpWorks: Math.abs(on - off) > 0.5
  });
})()`;

(async () => {
  await sleep(1200);
  const { webSocketDebuggerUrl } = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
  const { WebSocket } = await import('ws').catch(() => ({ WebSocket: globalThis.WebSocket }));
  ws = new WebSocket(webSocketDebuggerUrl);
  await new Promise(r => ws.on ? ws.on('open', r) : ws.addEventListener('open', r));
  const onMsg = raw => {
    const m = JSON.parse(raw.data !== undefined ? raw.data : raw);
    if (m.id && pending.has(m.id)) {
      const { res, rej } = pending.get(m.id); pending.delete(m.id);
      m.error ? rej(new Error(m.error.message)) : res(m.result);
    }
  };
  ws.on ? ws.on('message', onMsg) : ws.addEventListener('message', onMsg);

  const { targetInfos } = await send('Target.getTargets');
  const t = targetInfos.find(x => x.type === 'page');
  const { sessionId } = await send('Target.attachToTarget', { targetId: t.targetId, flatten: true });
  await send('Page.enable', {}, sessionId);
  await send('Runtime.enable', {}, sessionId);

  let failed = 0;
  for (const [page, outName, dark] of PAGES) {
    const file = path.join(BUNDLE, page);
    if (!fs.existsSync(file)) { console.error('✗ 缺頁', file); process.exit(1); }
    await send('Page.navigate', { url: 'file://' + file }, sessionId);
    await sleep(2600);

    if (dark) {
      await send('Runtime.evaluate', {
        expression: `document.querySelector('.lx-page').classList.add('lx-dark')`
      }, sessionId);
      await sleep(400);
    }

    const g = JSON.parse((await send('Runtime.evaluate',
      { expression: SMCP_PROBE, returnByValue: true }, sessionId)).result.value);

    if (g.u.startsWith('chrome-error://') || g.n < 20) {
      console.error('✗ 錯誤頁', page, g); failed++; continue;
    }
    if (!g.fontOk) { console.error('✗ 字型沒載入', page); failed++; continue; }
    if (!g.smcpWorks) {
      console.error(`✗ smcp 沒生效 ${page}（on=${g.smcpOn} off=${g.smcpOff} 寬度一樣）`);
      failed++; continue;
    }

    const { data } = await send('Page.captureScreenshot',
      { format: 'png', captureBeyondViewport: true }, sessionId);
    const dest = path.join(OUT, outName);
    fs.writeFileSync(dest, Buffer.from(data, 'base64'));
    console.log(`✓ ${outName}  ${(fs.statSync(dest).size / 1024).toFixed(0)}KB` +
      `  (元素 ${g.n}, smcp on=${g.smcpOn}px / off=${g.smcpOff}px)`);
  }
  chrome.kill();
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error('FAIL', e.message); chrome.kill(); process.exit(1); });
