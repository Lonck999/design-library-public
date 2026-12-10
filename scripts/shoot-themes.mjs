#!/usr/bin/env node
/**
 * shoot-themes.mjs — 用 CDP 正確模擬深/淺色模式並截圖
 *
 * ⚠ 為什麼不用 --blink-settings=preferredColorScheme=N：
 *   那個參數在 headless=new 底下不生效（實測 matchMedia 回傳 false）。
 *   正確做法是用 CDP 的 Emulation.setEmulatedMedia。
 *
 * 用法：node shoot-themes.mjs <bundle>... | --all
 *       產出 /tmp/theme-<bundle>-light.png 與 -dark.png
 */

import { readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BUNDLES = path.resolve(__dirname, '..', 'bundles');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const C = { g:'\x1b[32m', y:'\x1b[33m', r:'\x1b[31m', d:'\x1b[2m', b:'\x1b[1m', x:'\x1b[0m' };
const log = (...a) => console.log(...a);
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function shoot(name, port) {
  const file = path.join(BUNDLES, name, 'examples', 'ui-kit.html');
  if (!existsSync(file)) { log(`${C.y}⚠ ${name}：沒有 ui-kit.html${C.x}`); return; }

  const chrome = spawn(CHROME, [
    '--headless=new','--disable-gpu','--no-sandbox','--hide-scrollbars',
    `--remote-debugging-port=${port}`, `--user-data-dir=/tmp/st-${name}-${Date.now()}`,
    '--no-first-run','--disable-extensions','--allow-file-access-from-files',
    '--window-size=1280,1000','about:blank'
  ], { stdio: 'ignore' });

  try {
    let wsUrl;
    for (let i = 0; i < 60; i++) {
      try {
        const r = await fetch(`http://127.0.0.1:${port}/json/version`);
        if (r.ok) { wsUrl = (await r.json()).webSocketDebuggerUrl; break; }
      } catch {}
      await sleep(200);
    }
    if (!wsUrl) throw new Error('CDP 沒開起來');

    const sock = new WebSocket(wsUrl);
    await new Promise((res, rej) => {
      sock.addEventListener('open', res, { once: true });
      sock.addEventListener('error', rej, { once: true });
    });
    let id = 0; const pend = new Map();
    sock.addEventListener('message', e => {
      const m = JSON.parse(e.data);
      if (m.id && pend.has(m.id)) { pend.get(m.id)(m.result); pend.delete(m.id); }
    });
    const send = (method, params = {}, sessionId) => new Promise(res => {
      const i = ++id; pend.set(i, res);
      sock.send(JSON.stringify({ id: i, method, params, sessionId }));
      setTimeout(() => { if (pend.has(i)) { pend.delete(i); res(null); } }, 30000);
    });

    const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    await send('Page.enable', {}, sessionId);
    await send('Runtime.enable', {}, sessionId);
    await send('Emulation.setDeviceMetricsOverride',
      { width: 1280, height: 1000, deviceScaleFactor: 1, mobile: false }, sessionId);

    const results = {};
    for (const scheme of ['light', 'dark']) {
      /* ⚠ 關鍵：用 CDP 模擬，不是命令列參數 */
      await send('Emulation.setEmulatedMedia',
        { features: [{ name: 'prefers-color-scheme', value: scheme }] }, sessionId);
      await send('Page.navigate', { url: `file://${file}` }, sessionId);
      await sleep(3200);

      const { result: probe } = await send('Runtime.evaluate', {
        expression: `JSON.stringify({
          matches: matchMedia('(prefers-color-scheme: dark)').matches,
          bg: getComputedStyle(document.body).backgroundColor,
          attr: document.documentElement.getAttribute('data-theme')
        })`, returnByValue: true
      }, sessionId);
      results[scheme] = JSON.parse(probe.value);

      const { data } = await send('Page.captureScreenshot',
        { format: 'png', captureBeyondViewport: true }, sessionId);
      const out = `/tmp/theme-${name}-${scheme}.png`;
      const { writeFile } = await import('node:fs/promises');
      await writeFile(out, Buffer.from(data, 'base64'));
    }

    sock.close();

    const l = results.light, d = results.dark;
    const same = l.bg === d.bg;
    log(`${same ? C.r + '✗' : C.g + '✓'}${C.x} ${name.padEnd(22)} ` +
        `淺 ${l.bg.padEnd(20)} 深 ${d.bg.padEnd(20)} ${same ? C.r + '兩種模式相同！' + C.x : ''}`);
  } catch (e) {
    log(`${C.r}✗ ${name}：${e.message}${C.x}`);
  } finally {
    chrome.kill('SIGKILL');
  }
}

const args = process.argv.slice(2);
let names = args.filter(a => !a.startsWith('--'));
if (args.includes('--all') || !names.length) {
  const d = await readdir(BUNDLES, { withFileTypes: true });
  names = d.filter(x => x.isDirectory()).map(x => x.name).sort();
}

log(`${C.b}shoot-themes${C.x} ${C.d}— ${names.length} 份，深淺各一張${C.x}\n`);
let port = 9500;
for (const n of names) await shoot(n, port++);
log(`\n${C.d}截圖在 /tmp/theme-<bundle>-{light,dark}.png${C.x}`);
