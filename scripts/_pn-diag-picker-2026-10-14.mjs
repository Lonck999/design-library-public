#!/usr/bin/env node
/* 一次性診斷：::-webkit-calendar-picker-indicator 的 filter 到底有沒有生效？
   「getComputedStyle 回 none」有兩種解釋，必須分開：
     ① 規則沒生效（真 bug）
     ② getComputedStyle 讀不到這個非標準偽元素（量測工具的限制）
   🔴 分辨方法：改用「畫面上的像素」當判準 —— 截圖比對 filter 有無的差異。 */
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import path from 'node:path';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9412;
const sleep = ms => new Promise(r => setTimeout(r, ms));

class CDP {
  constructor(){ this.id=0; this.pending=new Map(); }
  async launch(){
    this.profile=`/tmp/pn-diag-${Date.now()}`;
    this.proc=spawn(CHROME,['--headless=new','--disable-gpu','--no-sandbox',
      `--remote-debugging-port=${PORT}`,`--user-data-dir=${this.profile}`,
      '--no-first-run','--allow-file-access-from-files','--force-color-profile=srgb',
      '--window-size=600,300','about:blank'],{stdio:'ignore',detached:true});
    let ver;const t0=Date.now();
    while(Date.now()-t0<25000){ try{const r=await fetch(`http://127.0.0.1:${PORT}/json/version`);if(r.ok){ver=await r.json();break;}}catch{} await sleep(300);}
    if(!ver) throw new Error('逾時');
    const {WebSocket}=await import('ws').catch(()=>({WebSocket:globalThis.WebSocket}));
    this.ws=new WebSocket(ver.webSocketDebuggerUrl);
    await new Promise((res,rej)=>{this.ws.onopen=res;this.ws.onerror=()=>rej(new Error('ws'));});
    this.ws.onmessage=e=>{const m=JSON.parse(e.data);
      if(m.id&&this.pending.has(m.id)){const{res,rej}=this.pending.get(m.id);this.pending.delete(m.id);
        m.error?rej(new Error(JSON.stringify(m.error))):res(m.result);}};
  }
  send(method,params={},sessionId){return new Promise((res,rej)=>{const msg={id:++this.id,method,params};
    if(sessionId)msg.sessionId=sessionId;this.pending.set(msg.id,{res,rej});this.ws.send(JSON.stringify(msg));
    setTimeout(()=>{if(this.pending.has(msg.id)){this.pending.delete(msg.id);rej(new Error(method+' 逾時'));}},30000);});}
  async page(url){const{targetId}=await this.send('Target.createTarget',{url:'about:blank'});
    const{sessionId}=await this.send('Target.attachToTarget',{targetId,flatten:true});
    await this.send('Page.enable',{},sessionId);await this.send('Runtime.enable',{},sessionId);
    await this.send('Page.navigate',{url},sessionId);await sleep(1200);return sessionId;}
  async ev(s,e){const r=await this.send('Runtime.evaluate',{expression:e,returnByValue:true},s);
    if(r.exceptionDetails) throw new Error(r.exceptionDetails.text);return r.result.value;}
  async shot(s,file){const r=await this.send('Page.captureScreenshot',{format:'png'},s);
    writeFileSync(file,Buffer.from(r.data,'base64'));return file;}
  kill(){try{process.kill(-this.proc.pid,'SIGKILL');}catch{}}
}

/* 兩個頁面：一個有 filter、一個沒有。其他完全相同。 */
const mk = (withFilter) => `data:text/html,${encodeURIComponent(`<!DOCTYPE html>
<html><head><meta charset="utf-8"><style>
 body{margin:0;background:#13171f;padding:20px}
 input{font-size:16px;padding:8px;background:#1c212c;color:#e0e3e7;
       border:1px solid #2a3140;border-radius:4px}
 ${withFilter ? `input::-webkit-calendar-picker-indicator{filter:invert(0.75);cursor:pointer}` : ''}
</style></head><body><input type="date" value="2026-10-14"></body></html>`)}`;

const cdp = new CDP();
try {
  await cdp.launch();

  for (const [name, withF] of [['無 filter', false], ['有 filter', true]]) {
    const s = await cdp.page(mk(withF));
    const read = await cdp.ev(s, `(() => {
      const i = document.querySelector('input');
      const p = getComputedStyle(i, '::-webkit-calendar-picker-indicator');
      return { filter: p.filter, cursor: p.cursor, len: p.length };
    })()`);
    const f = await cdp.shot(s, `/tmp/pn-diag-${withF ? 'with' : 'without'}.png`);
    console.log(`${name}: getComputedStyle → filter=${read.filter} cursor=${read.cursor} 屬性數=${read.len}`);
    console.log(`         截圖 ${f}`);
  }

  /* 🔴 真正的判準：兩張截圖的像素有沒有差 */
  const { execSync } = await import('node:child_process');
  const hash = (p) => execSync(`shasum -a 256 "${p}" | cut -d' ' -f1`).toString().trim();
  const h1 = hash('/tmp/pn-diag-without.png');
  const h2 = hash('/tmp/pn-diag-with.png');
  console.log(`\n無 filter 截圖 sha256: ${h1}`);
  console.log(`有 filter 截圖 sha256: ${h2}`);
  console.log(h1 === h2
    ? '\n🔴 像素完全相同 ⇒ filter 規則「真的沒有生效」（不是讀不到）'
    : '\n✅ 像素不同 ⇒ filter 規則確實生效，只是 getComputedStyle 讀不到這個偽元素');
} finally { cdp.kill(); }
