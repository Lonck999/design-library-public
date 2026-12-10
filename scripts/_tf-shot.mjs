import { spawn } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const port = 9800 + Math.floor(Math.random() * 150);
const sleep = ms => new Promise(r => setTimeout(r, ms));

const PAGES = [
  ['examples/home.html', 'preview-home.png'],
  ['examples/ui-kit.html', 'preview-ui-kit.png'],
];
const OUT = path.join(ROOT, 'bundles/typeset-flow/assets');
fs.mkdirSync(OUT, { recursive: true });

const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
  `--remote-debugging-port=${port}`, `--user-data-dir=/tmp/shot-${Date.now()}`,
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

  for (const [page, outName] of PAGES) {
    const file = path.join(ROOT, 'bundles/typeset-flow', page);
    if (!fs.existsSync(file)) { console.error('缺頁', file); process.exit(1); }
    await send('Page.navigate', { url: 'file://' + file }, sessionId);
    await sleep(2500);

    // 確認不是錯誤頁
    const g = JSON.parse((await send('Runtime.evaluate', {
      expression: 'JSON.stringify({u:location.href,n:document.querySelectorAll("*").length,f:document.fonts.check(\'20px "Source Serif 4"\')})',
      returnByValue: true
    }, sessionId)).result.value);
    if (g.u.startsWith('chrome-error://') || g.n < 20) {
      console.error('✗ 錯誤頁', page, g); process.exit(1);
    }
    if (!g.f) { console.error('✗ 字型沒載入', page); process.exit(1); }

    const { data } = await send('Page.captureScreenshot', {
      format: 'png', captureBeyondViewport: true
    }, sessionId);
    const dest = path.join(OUT, outName);
    fs.writeFileSync(dest, Buffer.from(data, 'base64'));
    console.log(`✓ ${outName}  ${(fs.statSync(dest).size / 1024).toFixed(0)}KB  (元素 ${g.n}, 字型已載入)`);
  }
  chrome.kill();
  process.exit(0);
})().catch(e => { console.error('FAIL', e.message); chrome.kill(); process.exit(1); });
