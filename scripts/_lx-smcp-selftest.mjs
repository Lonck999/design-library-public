/**
 * 🔴 負向對照：證明 _lx-shot.mjs 的 smcp 檢查真的能分辨「真 smcp」與「合成」。
 *
 * 為什麼需要這支：_lx-shot 的判準是「開 small-caps 前後寬度有沒有變」。
 * 但**瀏覽器合成的假小型大寫，寬度也會變** ——
 * 所以那個判準只有在 `font-synthesis-small-caps: none` 生效時才成立。
 *
 * 這支同時量四種情況，證明判準有鑑別力：
 *   ① 有 smcp 的字型 + 禁止合成  → 寬度應該變（真 smcp）
 *   ② 有 smcp 的字型 + 允許合成  → 寬度也會變（分不出來，但無害）
 *   ③ 無 smcp 的字型 + 禁止合成  → 🔴 寬度必須**不變**（這是關鍵）
 *   ④ 無 smcp 的字型 + 允許合成  → 寬度會變（假的，判準會被騙）
 *
 * 🔴 ③ 是整支腳本的重點：它證明 bundle 裡那行
 *    `font-synthesis-small-caps: none` 不是裝飾，是讓失效變成可偵測的關鍵。
 *
 * 用的「無 smcp 字型」是原站自己的 woff2（實測只有 cpsp/kern/mark/mkmk），
 * 也就是這次踩到的那個真實檔案。
 */
import { spawn } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

/* 有 smcp：本 bundle 自行 subset 的版本 */
const GOOD = path.join(ROOT, 'bundles/latex-manuscript/assets/fonts/LibertinusSerif/LibertinusSerif-Regular.woff2');
/* 無 smcp：原站自己的 woff2（由 _subset 前的下載留在 /tmp/lxfonts）*/
const BAD = '/tmp/lxfonts/Libertinus-regular.woff2';

if (!fs.existsSync(GOOD)) { console.error('✗ 找不到 bundle 字型', GOOD); process.exit(2); }
if (!fs.existsSync(BAD)) {
  console.error('✗ 找不到原站字型（無 smcp 的對照組）：' + BAD);
  console.error('  重新下載：curl -sL -o /tmp/lxfonts/Libertinus-regular.woff2 \\');
  console.error('    https://latex.vercel.app/fonts/Libertinus-regular.woff2');
  process.exit(2);
}

const b64 = p => fs.readFileSync(p).toString('base64');
const port = 9930 + Math.floor(Math.random() * 60);
const sleep = ms => new Promise(r => setTimeout(r, ms));

const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
  `--remote-debugging-port=${port}`, `--user-data-dir=/tmp/lx-smcp-${Date.now()}`,
  '--no-first-run', '--window-size=1200,800', 'about:blank'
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

const PROBE = `(async () => {
  const load = async (name, b64) => {
    const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
    const f = new FontFace(name, bin.buffer);
    await f.load();
    document.fonts.add(f);
  };
  await load('LXGood', window.__GOOD);
  await load('LXBad',  window.__BAD);

  const measure = (family, caps, synth) => {
    const s = document.createElement('span');
    s.textContent = 'Libertinus Manuscript';
    s.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;'
      + 'font-size:40px;font-family:"' + family + '";'
      + 'font-variant-caps:' + caps + ';'
      + 'font-synthesis-small-caps:' + synth + ';';
    document.body.appendChild(s);
    const w = s.getBoundingClientRect().width;
    s.remove();
    return Math.round(w * 100) / 100;
  };

  const cell = (family, synth) => {
    const off = measure(family, 'normal', synth);
    const on  = measure(family, 'small-caps', synth);
    return { off, on, changed: Math.abs(on - off) > 0.5 };
  };

  return JSON.stringify({
    goodNoSynth: cell('LXGood', 'none'),
    goodSynth:   cell('LXGood', 'auto'),
    badNoSynth:  cell('LXBad',  'none'),
    badSynth:    cell('LXBad',  'auto')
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
  await send('Page.navigate', { url: 'about:blank' }, sessionId);
  await sleep(600);

  await send('Runtime.evaluate',
    { expression: `window.__GOOD=${JSON.stringify(b64(GOOD))};window.__BAD=${JSON.stringify(b64(BAD))};1` },
    sessionId);

  const r = JSON.parse((await send('Runtime.evaluate',
    { expression: PROBE, awaitPromise: true, returnByValue: true }, sessionId)).result.value);

  chrome.kill();

  console.log('\nsmcp 偵測的鑑別力驗證\n');
  const out = [];
  const t2 = (name, ok, detail) => {
    out.push(!!ok);
    console.log(`  ${ok ? '✓' : '✗'} ${name}\n      ${detail}`);
  };

  t2('① 有 smcp + 禁止合成 → 寬度改變（真 smcp 生效）',
    r.goodNoSynth.changed,
    `off=${r.goodNoSynth.off}px on=${r.goodNoSynth.on}px`);

  t2('🔴 ③ 無 smcp + 禁止合成 → 寬度必須「不變」（失效變成可偵測）',
    !r.badNoSynth.changed,
    `off=${r.badNoSynth.off}px on=${r.badNoSynth.on}px` +
    (r.badNoSynth.changed ? '  ← 變了，代表合成沒被擋住' : '  ← 一樣寬，正確'));

  t2('④ 無 smcp + 允許合成 → 寬度會變（證明合成真的會騙過判準）',
    r.badSynth.changed,
    `off=${r.badSynth.off}px on=${r.badSynth.on}px`);

  t2('② 有 smcp + 允許合成 → 寬度也變（無害，但分不出真假）',
    r.goodSynth.changed,
    `off=${r.goodSynth.off}px on=${r.goodSynth.on}px`);

  t2('真 smcp 與合成版的寬度不相等（兩者確實不同）',
    Math.abs(r.goodNoSynth.on - r.badSynth.on) > 0.5,
    `真 smcp=${r.goodNoSynth.on}px  合成=${r.badSynth.on}px  ` +
    `差 ${Math.round((r.goodNoSynth.on - r.badSynth.on) * 100) / 100}px`);

  const pass = out.filter(Boolean).length;
  console.log(`\n${pass}/${out.length} 通過`);
  console.log(pass === out.length
    ? '\n→ bundle 的 `font-synthesis-small-caps: none` 是讓「字型缺 smcp」\n' +
      '  從靜默失效變成可偵測的關鍵，不是裝飾。'
    : '\n→ 🔴 判準沒有鑑別力，smcp 檢查等於沒測。');
  process.exit(pass === out.length ? 0 : 1);
})().catch(e => { console.error('FAIL', e.message); chrome.kill(); process.exit(1); });
