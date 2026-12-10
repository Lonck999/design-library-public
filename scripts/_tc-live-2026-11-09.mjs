#!/usr/bin/env node
/* _tc-live-2026-11-09.mjs — 對任一網址在真瀏覽器裡跑一段 JS 運算式並印出結果（tail-cast 原站實測用）
 * 用法：node scripts/_tc-live-2026-11-09.mjs <url> "<js 運算式>"
 * README「原站實測」的規則與變數值都是用這支讀的。 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os'; import path from 'node:path';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9350 + Math.floor(Math.random() * 90);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-dstip-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--headless=new', '--no-first-run', '--window-size=1280,900'], { stdio: 'ignore' });
let closed=false; const kill=()=>{ if(closed)return; closed=true; try{chrome.kill('SIGKILL')}catch{} try{rmSync(profile,{recursive:true,force:true})}catch{} };
process.on('exit', kill); for (const s of ['SIGINT','SIGTERM','SIGHUP']) process.on(s, ()=>{kill();process.exit(1)});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let w; for (let i=0;i<60;i++){ try{ const l=await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); const p=l.find(x=>x.type==='page'); if(p){w=p.webSocketDebuggerUrl;break} }catch{} await sleep(300); }
const sock=new WebSocket(w); await new Promise(r=>sock.addEventListener('open',r));
let id=0; const pend=new Map(); sock.addEventListener('message',e=>{const m=JSON.parse(e.data); if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id)}});
const send=(method,params={})=>new Promise(r=>{const i=++id;pend.set(i,r);sock.send(JSON.stringify({id:i,method,params}))});
const ev=async x=>{const r=await send('Runtime.evaluate',{expression:x,returnByValue:true,awaitPromise:true}); return r.result?.result?.value ?? r.result};
await send('Page.navigate',{url:process.argv[2]}); await sleep(7000);
console.log(JSON.stringify(await ev(process.argv[3]), null, 1));
kill(); process.exit(0);
