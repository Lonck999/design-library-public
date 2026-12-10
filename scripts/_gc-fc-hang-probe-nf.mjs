#!/usr/bin/env node
/* _gc-fc-hang-probe.mjs —（nf 版：不開 forced-colors，對照組）forced-colors 下哪個 HTML 會讓頁面卡死（二分）。用法：node _tmp-gc-hang.mjs file1.html file2.html ... */
import { spawn } from 'node:child_process';
const PORT = 9850 + Math.floor(Math.random() * 100);
const c = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [`--remote-debugging-port=${PORT}`, `--user-data-dir=/tmp/_tmp-gchang-prof-${PORT}`, '--headless=new', '--allow-file-access-from-files', '--window-size=1440,900'], { stdio: 'ignore' });
process.on('exit', () => { try { c.kill('SIGKILL'); } catch {} });
let ws; for (let i = 0; i < 60; i++) { try { ws = (await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json()).webSocketDebuggerUrl; break; } catch { await new Promise(r => setTimeout(r, 250)); } }
const s = new WebSocket(ws); await new Promise(r => s.onopen = r); let id = 0; const P = new Map();
s.onmessage = e => { const m = JSON.parse(e.data); if (P.has(m.id)) { P.get(m.id)(m); P.delete(m.id); } };
const send = (m, p = {}, sid) => new Promise((r) => { const i = ++id; const t = setTimeout(() => { P.delete(i); r({ timeout: true }); }, 6000); P.set(i, (x) => { clearTimeout(t); r(x); }); s.send(JSON.stringify({ id: i, method: m, params: p, ...(sid ? { sessionId: sid } : {}) })); });
for (const f of process.argv.slice(2)) {
  const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank' });
  const { result: { sessionId } } = await send('Target.attachToTarget', { targetId, flatten: true });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] }, sessionId);
  await send('Page.navigate', { url: 'file://' + f }, sessionId);
  await new Promise(r => setTimeout(r, 1500));
  const r = await send('Runtime.evaluate', { expression: 'document.title', returnByValue: true }, sessionId);
  console.log(r.timeout ? '卡死' : 'OK  ', f);
  send('Target.closeTarget', { targetId });
}
process.exit(0);
