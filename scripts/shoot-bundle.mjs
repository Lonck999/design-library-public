/**
 * 通用 bundle 預覽截圖 —— 取代每次手寫一支 `_xx-shoot.mjs`。
 *
 * 🔴 為什麼要通用（2026-09-23，Lonck 選 A）：
 *   47 份 bundle 裡 **31 份沒有任何預覽圖**，而 `check-bundles` 的必要檔
 *   只有 README.md / styles.css ⇒「47/47 全綠」是真的綠，它只是沒量這件事。
 *   根因是**截圖腳本每份各寫一支**（_ao-shoot、_at36-shoot、_cg-shoot…），
 *   有沒有拍完全看當晚的 agent 記不記得。那不是機制，是運氣。
 *
 * 🔴 **掃 `examples/` 實際有什麼，不寫死檔名** ——
 *   實測 31 份的 example 檔名有 home / article / service-page /
 *   conference / dashboard / magazine / index / product，
 *   寫死任何一份清單都必然漏掉別人（同「掃描範圍寫死＝假的沒事發生」）。
 *
 * 🔴 含 exit handler —— 本 repo 有 55 支 spawn Chrome 的 .mjs 漏了這件事，
 *    逾時／中斷會留下永生瀏覽器且完全靜默
 *    （見 ~/.hermes/scripts/LESSONS.md §十三）。
 *
 * 用法：
 *   node scripts/shoot-bundle.mjs <bundle名> [--dark] [--force]
 *   node scripts/shoot-bundle.mjs --all          # 只補缺圖的
 *   node scripts/shoot-bundle.mjs --all --force  # 全部重拍
 */
import { spawn } from 'node:child_process';
import { writeFile, rm, readdir, mkdir, access } from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const BUNDLES = path.join(ROOT, 'bundles');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9471;
const PROFILE = `/tmp/shoot-bundle-${Date.now()}`;
const sleep = ms => new Promise(r => setTimeout(r, ms));

const args = process.argv.slice(2);
const ALL = args.includes('--all');
const FORCE = args.includes('--force');
const DARK = args.includes('--dark');
const names = args.filter(a => !a.startsWith('--'));

const exists = p => access(p).then(() => true, () => false);

async function examplesOf(bundle) {
  const dir = path.join(BUNDLES, bundle, 'examples');
  if (!await exists(dir)) return [];
  const files = (await readdir(dir)).filter(f => f.endsWith('.html'));
  // ui-kit 放最後：它通常最長，先拍主頁失敗時比較好判斷
  return files.sort((a, b) =>
    (a.includes('ui-kit') ? 1 : 0) - (b.includes('ui-kit') ? 1 : 0) || a.localeCompare(b));
}

async function hasShots(bundle) {
  const dir = path.join(BUNDLES, bundle, 'assets');
  if (!await exists(dir)) return false;
  return (await readdir(dir)).some(f => f.startsWith('preview-') && f.endsWith('.png'));
}

async function targetBundles() {
  if (names.length) return names;
  if (!ALL) {
    console.error('用法：shoot-bundle.mjs <bundle名> | --all [--force]');
    process.exit(2);
  }
  const all = (await readdir(BUNDLES, { withFileTypes: true }))
    .filter(d => d.isDirectory()).map(d => d.name).sort();
  if (FORCE) return all;
  const out = [];
  for (const b of all) if (!await hasShots(b)) out.push(b);
  return out;
}

// ── Chrome ──
const proc = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`, '--headless=new', '--disable-gpu',
  '--no-first-run', '--no-default-browser-check', '--hide-scrollbars',
  '--force-device-scale-factor=2', '--window-size=1280,900',
  `--user-data-dir=${PROFILE}`, 'about:blank',
], { stdio: 'ignore' });

let closed = false;
const cleanup = () => {
  if (closed) return; closed = true;
  try { proc.kill('SIGTERM'); } catch {}
  setTimeout(() => { try { proc.kill('SIGKILL'); } catch {} }, 1500);
  rm(PROFILE, { recursive: true, force: true }).catch(() => {});
};
process.on('exit', cleanup);
process.on('SIGINT', () => { cleanup(); process.exit(130); });
process.on('SIGTERM', () => { cleanup(); process.exit(143); });

const getJSON = (p) => new Promise((res, rej) => {
  http.get({ host: '127.0.0.1', port: PORT, path: p }, r => {
    let d = ''; r.on('data', c => d += c);
    r.on('end', () => { try { res(JSON.parse(d)); } catch (e) { rej(e); } });
  }).on('error', rej);
});

const t0 = Date.now();
let okCount = 0, failCount = 0;
const failures = [];

try {
  const bundles = await targetBundles();
  if (!bundles.length) {
    console.log('✅ 沒有需要補拍的 bundle');
    process.exit(0);
  }

  let ver = null;
  for (let i = 0; i < 40 && !ver; i++) {
    try { ver = await getJSON('/json/version'); } catch { await sleep(400); }
  }
  if (!ver) throw new Error('Chrome 沒起來');

  const tabs = await getJSON('/json/list');
  const target = tabs.find(t => t.type === 'page');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

  let id = 0; const pend = new Map();
  ws.onmessage = (ev) => {
    const o = JSON.parse(ev.data);
    if (o.id && pend.has(o.id)) { pend.get(o.id)(o); pend.delete(o.id); }
  };
  const send = (method, params = {}) => new Promise(res => {
    const i = ++id; pend.set(i, res);
    ws.send(JSON.stringify({ id: i, method, params }));
  });

  await send('Page.enable');
  await send('Runtime.enable');

  for (const bundle of bundles) {
    const dir = path.join(BUNDLES, bundle);
    const ex = await examplesOf(bundle);
    if (!ex.length) {
      // 🔴 沒有 examples 不是失敗，但要說出來 —— 否則「沒拍」會被當成「拍過了」
      console.log(`· ${bundle}：沒有 examples/*.html，略過`);
      continue;
    }
    await mkdir(path.join(dir, 'assets'), { recursive: true });
    const bt = Date.now();
    const made = [];
    for (const f of ex) {
      const base = f.replace(/\.html$/, '');
      const out = `assets/preview-${base}.png`;
      try {
        await send('Page.navigate', { url: 'file://' + path.join(dir, 'examples', f) });
        await sleep(2200);
        if (DARK) {
          await send('Runtime.evaluate', {
            expression: "document.documentElement.setAttribute('data-theme','dark')",
          });
          await sleep(400);
        }
        const r = await send('Page.captureScreenshot', {
          format: 'png', captureBeyondViewport: true,
        });
        if (!r.result?.data) throw new Error('captureScreenshot 沒回 data');
        const buf = Buffer.from(r.result.data, 'base64');
        // 🔴 空白頁也會截出一張圖 —— 太小的一律當失敗，
        //    否則「拍到白畫面」會被記成成功（假綠燈）。
        if (buf.length < 5000) throw new Error(`圖只有 ${buf.length} bytes，疑似空白頁`);
        await writeFile(path.join(dir, out), buf);
        made.push(`${base} ${(buf.length / 1024).toFixed(0)}KB`);
      } catch (e) {
        failCount++;
        failures.push(`${bundle}/${f}：${e.message}`);
      }
    }
    if (made.length) {
      okCount++;
      console.log(`✓ ${bundle}  ${made.join('  ')}　（${((Date.now() - bt) / 1000).toFixed(1)}s）`);
    }
  }

  ws.close();
} finally {
  cleanup();
}

console.log(`\n共 ${okCount} 份完成，耗時 ${((Date.now() - t0) / 1000).toFixed(1)}s`);
if (failures.length) {
  console.log(`🔴 ${failures.length} 個失敗：`);
  for (const f of failures) console.log(`  · ${f}`);
  process.exit(1);
}
