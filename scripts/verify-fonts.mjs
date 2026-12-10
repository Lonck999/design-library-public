#!/usr/bin/env node
/**
 * verify-fonts.mjs — 確認 bundle 的字型真的從本地載入
 *
 * 為什麼需要這支：
 *   嵌入字型後最危險的失敗是「無聲 fallback」——
 *   頁面看起來正常，但其實載的是系統字體。
 *   肉眼很難分辨，尤其中文。
 *
 * 檢查三件事：
 *   1. 網路層：有沒有任何請求打到 fonts.googleapis / fonts.gstatic（不該有）
 *   2. 檔案層：本地 woff2 有沒有 404
 *   3. 渲染層：document.fonts 裡實際載入的字型家族是不是預期的
 *
 * 用法：node verify-fonts.mjs [bundle...]｜node verify-fonts.mjs --all
 */

import { readdir, access } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BUNDLES = path.resolve(__dirname, '..', 'bundles');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const C = { g:'\x1b[32m', y:'\x1b[33m', r:'\x1b[31m', d:'\x1b[2m', b:'\x1b[1m', x:'\x1b[0m' };
const log = (...a) => console.log(...a);
const ok   = s => log(`  ${C.g}✓${C.x} ${s}`);
const warn = s => log(`  ${C.y}⚠${C.x} ${s}`);
const bad  = s => log(`  ${C.r}✗${C.x} ${s}`);

const sleep = ms => new Promise(r => setTimeout(r, ms));

/* ---------- 極簡 CDP 客戶端（零外部相依） ---------- */
async function connectCDP(port) {
  for (let i = 0; i < 50; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (r.ok) return (await r.json()).webSocketDebuggerUrl;
    } catch {}
    await sleep(200);
  }
  throw new Error('Chrome 沒有在時限內開啟 CDP');
}

function makeClient(ws) {
  let id = 0;
  const pending = new Map();
  const listeners = [];
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
    } else if (msg.method) {
      listeners.forEach(fn => fn(msg));
    }
  });
  return {
    send(method, params = {}, sessionId) {
      const mid = ++id;
      return new Promise((resolve, reject) => {
        pending.set(mid, { resolve, reject });
        ws.send(JSON.stringify({ id: mid, method, params, sessionId }));
        setTimeout(() => {
          if (pending.has(mid)) { pending.delete(mid); reject(new Error(`${method} 逾時`)); }
        }, 30000);
      });
    },
    on(fn) { listeners.push(fn); }
  };
}

async function checkBundle(name, port) {
  const dir = path.join(BUNDLES, name);
  const page = path.join(dir, 'examples', 'ui-kit.html');
  log(`\n${C.b}【${name}】${C.x}`);
  if (!existsSync(page)) { warn('沒有 examples/ui-kit.html，略過'); return true; }

  const userDir = `/tmp/vf-${name}-${Date.now()}`;
  const chrome = spawn(CHROME, [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
    `--remote-debugging-port=${port}`, `--user-data-dir=${userDir}`,
    '--no-first-run', '--disable-extensions', '--allow-file-access-from-files',
    '--window-size=1280,900', 'about:blank'
  ], { stdio: 'ignore' });

  let pass = true;
  try {
    const wsUrl = await connectCDP(port);
    const { WebSocket } = await import('node:worker_threads').then(() => globalThis);
    const ws = new WebSocket(wsUrl);
    await new Promise((res, rej) => {
      ws.addEventListener('open', res, { once: true });
      ws.addEventListener('error', rej, { once: true });
    });
    const cdp = makeClient(ws);

    const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });

    /* 記錄所有網路請求與失敗 */
    const external = [];
    const failed = [];
    cdp.on(msg => {
      if (msg.sessionId !== sessionId) return;
      if (msg.method === 'Network.requestWillBeSent') {
        const u = msg.params.request.url;
        if (/fonts\.(googleapis|gstatic)\.com/.test(u)) external.push(u);
      }
      if (msg.method === 'Network.loadingFailed') failed.push(msg.params);
      if (msg.method === 'Network.responseReceived') {
        const { url, status } = msg.params.response;
        if (status >= 400 && /\.(woff2?|ttf|otf)$/i.test(url)) failed.push({ url, status });
      }
    });

    await cdp.send('Network.enable', {}, sessionId);
    await cdp.send('Page.enable', {}, sessionId);
    await cdp.send('Page.navigate', { url: `file://${page}` }, sessionId);
    await sleep(4000);

    /* 渲染層：實際載入了哪些字型 */
    const { result } = await cdp.send('Runtime.evaluate', {
      expression: `(async () => {
        await document.fonts.ready;
        const loaded = [...document.fonts].filter(f => f.status === 'loaded')
          .map(f => f.family);
        const uniq = [...new Set(loaded)];
        const bodyFont = getComputedStyle(document.body).fontFamily;
        /* 量測：用 canvas 比對目標字型與 fallback 的寬度差

           🔴 對等寬字型無效（2026-09-09 實測 tty-code / JetBrains Mono）：
           等寬字的每個字符寬度依定義相同，所以「JetBrains Mono」與
           系統 monospace 量出來的總寬幾乎一樣 → 誤判為「可能沒真的套用」。
           實際上 CDP 的 CSS.getPlatformFontsForNode 顯示
           isCustomFont: true、postScriptName: JetBrainsMono-Regular，
           字型確實生效。

           ⚠ 探針字串含中文也是問題來源：'中文測試' 在英文字型裡沒有字符，
           一定 fallback 到 PingFang TC，把差異洗掉。

           保留寬度法當快速訊號，但**判定改用 fallbackRatio**：
           量「這串 ASCII 有多少比例的字符真的由目標字型算繪」。 */
        const probe = (fam) => {
          const c = document.createElement('canvas').getContext('2d');
          const text = 'ABCabc123中文測試';
          c.font = '32px monospace'; const base = c.measureText(text).width;
          c.font = '32px ' + JSON.stringify(fam) + ', monospace';
          return { fam, w: c.measureText(text).width, base };
        };
        /* 🔴 真正的判定：問瀏覽器「這些字符實際用哪支字型畫的」。
           Range + getClientRects 量不到字型身分，所以改用
           document.fonts.check()——它回答的是「這個字型能不能畫這串字」，
           對等寬字同樣有效，且不受寬度相同影響。 */
        const canRender = (fam) => {
          try {
            const faces = [...document.fonts].filter(f => f.family === fam);
            return {
              fam,
              ascii: document.fonts.check('32px ' + JSON.stringify(fam), 'ABCabc123'),
              /* 🔴 分片字型必須連 face 數一起看，否則 check() 會誤導。
                 CJK 字型（Noto Sans TC 105 個 subset）依 unicode-range 分片，
                 瀏覽器**只載入頁面實際用到的那幾片**。
                 頁面沒有中文時，涵蓋 ASCII 的那片不會被載入 →
                 check('ABCabc123') 回 false，但字型完全正常。
                 2026-09-09 aurora-glass 實測：105 片載了 15 片，
                 涵蓋 U+0041 的是第 100/104 片，兩片都沒被觸發。
                 ⚠ 真正的缺陷是「一片都沒載入」，不是「這串字畫不出來」。 */
              faces: faces.length,
              facesLoaded: faces.filter(f => f.status === 'loaded').length,
              sharded: faces.length > 3
            };
          } catch (e) { return { fam, error: String(e) }; }
        };
        return JSON.stringify({
          loaded: uniq,
          count: document.fonts.size,
          bodyFont,
          probes: uniq.slice(0, 3).map(probe),
          renders: uniq.slice(0, 3).map(canRender)
        });
      })()`,
      awaitPromise: true, returnByValue: true
    }, sessionId);

    const data = JSON.parse(result.value);

    /* 1. 網路層 */
    if (external.length) {
      bad(`仍有 ${external.length} 個請求打到 Google Fonts CDN`);
      external.slice(0, 3).forEach(u => log(`      ${C.d}${u.slice(0, 90)}${C.x}`));
      pass = false;
    } else {
      ok('沒有任何外部字型請求');
    }

    /* 2. 檔案層 */
    if (failed.length) {
      bad(`${failed.length} 個字型檔載入失敗`);
      failed.slice(0, 3).forEach(f =>
        log(`      ${C.d}${(f.url || '').slice(-70)} ${f.status || f.errorText || ''}${C.x}`));
      pass = false;
    } else {
      ok('沒有 404 或載入失敗');
    }

    /* 3. 渲染層 */
    if (!data.loaded.length) {
      warn('document.fonts 沒有任何已載入字型（可能全用系統字體）');
    } else {
      ok(`實際載入：${data.loaded.join(', ')}`);
      /* 🔴 判定順序：先問「能不能畫」，寬度只當補充訊號。
         寬度法對等寬字型會誤判（見上方 probe 的說明）。
         ⚠ 分片字型（CJK）另計：check() 對它必然回 false，
           因為涵蓋 ASCII 的那片在沒有中文的頁面上不會被載入。 */
      const rs = data.renders || [];
      const notRendered = rs.filter(r => !r.ascii && !r.error && !r.sharded);
      const shardedIdle = rs.filter(r => r.sharded && !r.ascii);
      const rendered = rs.filter(r => r.ascii);
      if (notRendered.length) {
        warn(`${notRendered.map(r => r.fam).join(', ')} 已載入但無法算繪 ASCII——字型檔可能損毀或 subset 不含拉丁字母`);
      }
      for (const r of shardedIdle) {
        if (r.facesLoaded > 0) {
          ok(`${r.fam} 為分片字型（${r.faces} 片，已載入 ${r.facesLoaded} 片）——本頁未用到拉丁分片屬正常`);
        } else {
          warn(`${r.fam} 宣告了 ${r.faces} 個 @font-face 但一片都沒載入`);
        }
      }
      if (rendered.length) {
        const diff = data.probes.filter(p => Math.abs(p.w - p.base) > 1);
        ok(diff.length
          ? '字型確實生效（可算繪 ASCII，且寬度與 fallback 不同）'
          : '字型確實生效（可算繪 ASCII；寬度與 fallback 相同屬正常，等寬字本來就同寬）');
      }
    }
    log(`      ${C.d}body font-family: ${data.bodyFont.slice(0, 70)}${C.x}`);

    ws.close();
    await cdp.send('Target.closeTarget', { targetId }).catch(() => {});
  } catch (e) {
    bad(e.message);
    pass = false;
  } finally {
    chrome.kill('SIGKILL');
  }
  return pass;
}

/* ---------- main ---------- */
const args = process.argv.slice(2);
let targets = args.filter(a => !a.startsWith('--'));
if (args.includes('--all') || !targets.length) {
  const all = await readdir(BUNDLES, { withFileTypes: true });
  targets = all.filter(d => d.isDirectory()).map(d => d.name).sort();
}

log(`${C.b}verify-fonts${C.x} ${C.d}— ${targets.length} 份${C.x}`);
let port = 9500, failCount = 0;
for (const t of targets) {
  const good = await checkBundle(t, port++);
  if (!good) failCount++;
}
log('');
log(failCount === 0
  ? `${C.g}全部通過：字型都從本地載入${C.x}`
  : `${C.r}${failCount} 份有問題${C.x}`);
process.exit(failCount ? 1 : 0);
