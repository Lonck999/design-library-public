/**
 * _fm-contrast.mjs — 驗證 fluid-measure 宣稱的每一組對比（G-23）
 * 用 canvas 取實際 sRGB 像素，不用正則（KNOWN-ISSUES 的 oklch/color() 缺陷仍 OPEN）。
 */
import { spawn } from 'node:child_process';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9700 + Math.floor(Math.random() * 200);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, '--headless=new', '--disable-gpu', '--no-first-run', '--user-data-dir=/tmp/fm-contrast', 'about:blank'], { stdio: 'ignore' });
await sleep(1600);
const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
const sock = new WebSocket(list.find(t => t.type === 'page').webSocketDebuggerUrl);
await new Promise(r => sock.addEventListener('open', r));
let id = 0; const pending = new Map();
sock.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
const send = (m, p = {}) => new Promise(res => { const i = ++id; pending.set(i, res); sock.send(JSON.stringify({ id: i, method: m, params: p })); });
await send('Page.enable');
await send('Page.navigate', { url: 'about:blank' });
await sleep(600);

const r = await send('Runtime.evaluate', { returnByValue: true, expression: `
(() => {
  const cv=document.createElement('canvas');cv.width=cv.height=1;
  const cx=cv.getContext('2d',{willReadFrequently:true});
  const hex=css=>{cx.clearRect(0,0,1,1);cx.fillStyle='#000';cx.fillStyle=css;cx.fillRect(0,0,1,1);
    const d=cx.getImageData(0,0,1,1).data;return [d[0],d[1],d[2]];};
  const lum=c=>{const a=c.map(v=>v/255).map(v=>v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4));
    return 0.2126*a[0]+0.7152*a[1]+0.0722*a[2];};
  const R=(x,y)=>{const l1=lum(hex(x)),l2=lum(hex(y));
    return +(((Math.max(l1,l2)+0.05)/(Math.min(l1,l2)+0.05)).toFixed(2));};

  const pairs = [
    ['深色：內文 #edece4 on 底 #181617', '#edece4', '#181617'],
    ['深色：內文 on 抬升面 #272426',     '#edece4', '#272426'],
    ['深色：次要字 #918f8b on 底',       '#918f8b', '#181617'],
    ['深色：次要字 #918f8b on 抬升面',   '#918f8b', '#272426'],
    ['深色：連結黃 #fdd000 on 底',       '#fdd000', '#181617'],
    ['深色：連結黃 #fdd000 on 抬升面',   '#fdd000', '#272426'],
    ['深色：code #ff4945 on 底',         '#ff4945', '#181617'],
    ['深色：code #ff4945 on 抬升面',     '#ff4945', '#272426'],
    ['主色鈕：深字 on 黃 #fdd000',       '#181617', '#fdd000'],
    ['主鈕(深模式)：深字 on 淺 #edece4',  '#181617', '#edece4'],
    ['淺色：內文 #181617 on 底 #edece4', '#181617', '#edece4'],
    ['淺色：內文 on 抬升面 #f4f3ef',     '#181617', '#f4f3ef'],
    ['淺色：次要字 #5f5e5b on 底',       '#5f5e5b', '#edece4'],
    ['淺色：次要字 #5f5e5b on 抬升面',   '#5f5e5b', '#f4f3ef'],
    ['淺色：連結紅 #c00000 on 底',       '#c00000', '#edece4'],
    ['淺色：連結紅 #c00000 on 抬升面',   '#c00000', '#f4f3ef'],
    ['✗排除：淺字 on 次色紅 #ff0000',    '#edece4', '#ff0000'],
    ['✗比較：舊次要 #858480 on 抬升面',  '#858480', '#272426'],
  ];
  return pairs.map(([label,fg,bg])=>({label, ratio:R(fg,bg), AA: R(fg,bg)>=4.5, AA_large: R(fg,bg)>=3}));
})()` });

const rows = r.result?.result?.value ?? [];
for (const x of rows) {
  const mark = x.label.startsWith('✗') ? (x.AA ? '意外達標?' : '確認不達標(已排除)')
             : (x.AA ? '✓ AA' : (x.AA_large ? '⚠ 僅大字' : '✗ 不足'));
  console.log(String(x.ratio).padStart(6), mark.padEnd(20), x.label);
}
const bad = rows.filter(x => !x.label.startsWith('✗') && !x.AA);
console.log(bad.length ? `\n🔴 ${bad.length} 組未達 AA，需修 token` : '\n✓ 所有宣稱可用的組合都達 WCAG AA 4.5:1');
sock.close(); chrome.kill(); process.exit(0);
