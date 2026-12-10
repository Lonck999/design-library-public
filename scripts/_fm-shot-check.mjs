/**
 * _fm-shot-check.mjs — 驗證截圖不是空白／錯誤頁（「成功訊息不是證據」）
 * 讀 PNG 實際像素分佈：全白或全黑代表沒渲染成功。
 */
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9700 + Math.floor(Math.random() * 200);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, '--headless=new', '--disable-gpu', '--no-first-run', '--allow-file-access-from-files', '--user-data-dir=/tmp/fm-shotchk', 'about:blank'], { stdio: 'ignore' });
await sleep(1800);
const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
const sock = new WebSocket(list.find(t => t.type === 'page').webSocketDebuggerUrl);
await new Promise(r => sock.addEventListener('open', r));
let id = 0; const pending = new Map();
sock.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
const send = (m, p = {}) => new Promise(res => { const i = ++id; pending.set(i, res); sock.send(JSON.stringify({ id: i, method: m, params: p })); });
await send('Page.enable');

for (const f of ['preview-ui-kit.png', 'preview-home.png', 'preview-home-narrow.png']) {
  const url = 'file://' + path.join(ROOT, 'bundles/fluid-measure/assets', f);
  await send('Page.navigate', { url });
  await sleep(1500);
  const r = await send('Runtime.evaluate', { returnByValue: true, awaitPromise: true, expression: `
    (async () => {
      const img = document.querySelector('img');
      await img.decode();
      const c = document.createElement('canvas');
      c.width = img.naturalWidth; c.height = img.naturalHeight;
      const cx = c.getContext('2d'); cx.drawImage(img, 0, 0);
      const d = cx.getImageData(0, 0, c.width, c.height).data;
      const freq = {}; let n = 0;
      for (let i = 0; i < d.length; i += 4 * 97) {
        const k = (d[i]>>4)+','+(d[i+1]>>4)+','+(d[i+2]>>4);
        freq[k] = (freq[k]||0)+1; n++;
      }
      const top = Object.entries(freq).sort((a,b)=>b[1]-a[1]).slice(0,4);
      return { w: c.width, h: c.height, distinct: Object.keys(freq).length,
               topShare: +(top[0][1]/n*100).toFixed(1), top: top.map(t=>t[0]+' '+(+(t[1]/n*100).toFixed(1))+'%') };
    })()` });
  const v = r.result?.result?.value;
  const ok = v && v.distinct > 8 && v.topShare < 99;
  console.log(`${ok ? '✓' : '✗'} ${f}  ${v.w}x${v.h}  色塊 ${v.distinct} 種  最大佔比 ${v.topShare}%`);
  console.log(`    ${v.top.join(' | ')}`);
}
sock.close(); chrome.kill(); process.exit(0);
