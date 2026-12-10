#!/usr/bin/env node
/** 一次性：把 press-ledger 的兩個範例頁截圖進 assets/ */
import { spawn } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9372;
const sleep = ms => new Promise(r => setTimeout(r, ms));

class CDP {
  constructor(){ this.id=0; this.pending=new Map(); }
  async launch() {
    this.profile = `/tmp/dl-shot-${Date.now()}`;
    this.proc = spawn(CHROME, ['--headless=new','--disable-gpu','--no-sandbox',
      `--remote-debugging-port=${PORT}`, `--user-data-dir=${this.profile}`,
      '--no-first-run','--allow-file-access-from-files','--hide-scrollbars',
      '--window-size=1400,900','about:blank'], { stdio:'ignore', detached:true });
    const t0=Date.now(); let ver;
    while (Date.now()-t0 < 25000) {
      try { const r = await fetch(`http://127.0.0.1:${PORT}/json/version`); if (r.ok){ ver=await r.json(); break; } } catch {}
      await sleep(300);
    }
    if (!ver) throw new Error('Chrome 啟動逾時');
    this.ws = new WebSocket(ver.webSocketDebuggerUrl);
    await new Promise((res,rej)=>{ this.ws.onopen=res; this.ws.onerror=()=>rej(new Error('WS 失敗')); });
    this.ws.onmessage = e => {
      const m = JSON.parse(e.data);
      if (m.id && this.pending.has(m.id)) {
        const { res, rej } = this.pending.get(m.id); this.pending.delete(m.id);
        m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result);
      }
    };
  }
  send(method, params={}, sessionId) {
    return new Promise((res,rej)=>{
      const msg={id:++this.id,method,params}; if(sessionId) msg.sessionId=sessionId;
      this.pending.set(msg.id,{res,rej}); this.ws.send(JSON.stringify(msg));
      setTimeout(()=>{ if(this.pending.has(msg.id)){this.pending.delete(msg.id);rej(new Error(method+' 逾時'));} },45000);
    });
  }
  async newPage() {
    const { targetId } = await this.send('Target.createTarget',{url:'about:blank'});
    const { sessionId } = await this.send('Target.attachToTarget',{targetId,flatten:true});
    await this.send('Page.enable',{},sessionId);
    await this.send('Runtime.enable',{},sessionId);
    return sessionId;
  }
  kill(){ try{ process.kill(-this.proc.pid); }catch{} }
}

const cdp = new CDP();
await cdp.launch();

const jobs = [
  ['examples/ui-kit.html', 'assets/preview-ui-kit.png', 5200],
  ['examples/home.html',   'assets/preview-home.png',   4200],
  /* 窄視窗：證明欄數 36→26 之後版面仍成立 */
  ['examples/home.html',   'assets/preview-home-narrow.png', 2200, 420],
  ['examples/ui-kit.html', 'assets/preview-grid-narrow.png', 2600, 420]
];

for (const [src, out, h, w] of jobs) {
  const s = await cdp.newPage();
  const url = 'file://' + path.join(ROOT, 'bundles/atlas-thirtysix', src);
  await cdp.send('Emulation.setDeviceMetricsOverride',
    { width: w || 1400, height:h, deviceScaleFactor:1, mobile:false }, s);
  await cdp.send('Page.navigate',{url},s);
  await sleep(2500);
  const { data } = await cdp.send('Page.captureScreenshot',{format:'png'},s);
  await writeFile(path.join(ROOT,'bundles/atlas-thirtysix',out), Buffer.from(data,'base64'));
  console.log('✓', out);
}

cdp.kill();
process.exit(0);
