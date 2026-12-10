#!/usr/bin/env node
/**
 * _verify-cdp-cleanup.mjs — 驗證 capture.mjs 的 CDP 在各種結束方式下都不留孤兒
 *
 * 🔴 起因（2026-09-17）：`close()` 寫得很正確，但只在 `finally` 裡被呼叫
 *    —— 而 **node 行程被殺時 `finally` 不會跑**。加上 `detached: true`，
 *    任何非正常結束都留下永生的 headless Chrome。
 *    發現時已累積 75 個 Chrome 行程、5 組瀏覽器、最久活了 12 天。
 *
 * ⚠️ 這支測試**必須開真的 Chrome** —— 洩漏是「行程活著」這個事實，
 *    mock 不出來。判準一律是「事後重查 `ps` / `curl` / `ls`」，
 *    不是「函式有沒有被呼叫」。
 *
 * 🔴 五種結束方式：
 *   ① 正常結束（close() 被呼叫）
 *   ② 未捕捉的例外（finally 跑得到）
 *   ③ 🔴 SIGTERM（finally 跑不到 —— 這是新 handler 唯一能救的情況）
 *   ④ 🔴 SIGINT（同上，且要驗它仍然真的會結束，handler 不能吃掉 Ctrl-C）
 *   ⑤ 🔴 SIGKILL（handler 也救不了 → **必須留下孤兒**，
 *      證明 headless_chrome_reaper.py 那一層不是多餘的，並端到端驗兩層接得上）
 *
 * ⚠️ **數行程一定要用精確 pattern `--remote-debugging-port=<port>`。**
 *    寫這支時我先用了寬鬆的 `grep <port>`，結果匹配到 Chrome 命令列裡
 *    `--field-trial-handle=...9850...` 的隨機數字 → 假警報說正常路徑也洩漏。
 *
 * 用法：node _verify-cdp-cleanup.mjs
 */
import { spawn, spawnSync, execFileSync } from 'node:child_process';
import { writeFileSync, existsSync, rmSync, mkdtempSync, readFileSync } from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const CAPTURE = path.join(HERE, 'capture.mjs');
const results = [];
const sleep = ms => new Promise(r => setTimeout(r, ms));

function check(name, got, expect) {
  const ok = JSON.stringify(got) === JSON.stringify(expect);
  results.push({ ok, name, detail: `得到 ${JSON.stringify(got)}，預期 ${JSON.stringify(expect)}` });
}

/**
 * 數這個 port 上還有幾個 Chrome 行程。
 * 🔴 重查 `ps`，不信任何回傳值。
 *
 * ⚠️ **兩個計數陷阱，兩次都造成假警報（2026-09-17 寫這支時各踩一次）：**
 *   ① pattern 要精確 `--remote-debugging-port=<port>` ——
 *      寬鬆的 `grep <port>` 會匹配到 Chrome 命令列裡
 *      `--field-trial-handle=...9850...` 的隨機數字。
 *   ② 🔴 **必須 `grep -v grep` 過濾自己** —— `grep -c` 會把
 *      `grep -- --remote-debugging-port=9830` 這一行**和包它的 `/bin/bash -c`**
 *      都算進去，於是「起始時五個 port 乾淨」報 10。
 *      ⚠️ 假數字方向是「以為有洩漏」，看起來像程式壞了，
 *      害我差點去改沒問題的 capture.mjs。
 *   → 一律只數 `MacOS/Google Chrome` 開頭的真行程。
 */
function procCount(port) {
  const out = spawnSync('/bin/sh', ['-c',
    `ps -axo command= ` +
    `| grep -- "--remote-debugging-port=${port}" ` +
    `| grep "Google Chrome" ` +
    `| grep -vc "grep" || true`],
    { encoding: 'utf8' }).stdout || '0';
  return parseInt(out.trim(), 10) || 0;
}

function cdpAlive(port) {
  const r = spawnSync('curl', ['-s', '-m', '2', `http://127.0.0.1:${port}/json/version`],
    { encoding: 'utf8' });
  return (r.stdout || '').includes('Browser');
}

/* 🔴 capture.mjs 是 CLI 腳本（頂層有 main 流程），直接 import 會整支跑起來。
   所以抽出 CDP class 做成 shim —— 這樣測的仍然是**真正那份程式碼**，
   只是不觸發 CLI 入口。⚠️ 若 class 的相依（CHROME/PORT/sleep）有變，
   下面的 header 要跟著改，否則 shim 會 import 失敗（會明確報錯，不會靜默）。 */
function buildShim(dir, port) {
  const src = execFileSync('/usr/bin/sed',
    ['-n', '/^class CDP {/,/^}/p', CAPTURE], { encoding: 'utf8' });
  if (!/#hook\(\)/.test(src)) {
    throw new Error('抽出的 CDP class 裡沒有 #hook() —— 抽取範圍可能錯了');
  }
  const shim = path.join(dir, 'cdp.mjs');
  writeFileSync(shim, [
    `import { spawn } from 'node:child_process';`,
    `import { existsSync, rmSync } from 'node:fs';`,
    `const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';`,
    `const PORT = ${port};`,
    `const sleep = ms => new Promise(r => setTimeout(r, ms));`,
    `export ${src}`,
  ].join('\n'));
  return shim;
}

/**
 * 起一個獨立的 child node 行程 launch Chrome，按 mode 決定怎麼結束。
 *
 * ⚠️ 必須用獨立 child —— 要測的正是「行程被殺時會怎樣」，
 *    在自己身上測會把測試本身殺掉。
 * 🔴 exit promise 必須在 spawn 的**同一刻**建立 ——
 *    等到印出 READY 之後才 `child.on('exit')`，子行程可能已經結束，
 *    'exit' 不會再觸發 → 測試卡死在 await（寫這支時真的踩到）。
 */
async function runCase(mode, port, launchOpts = null) {
  const tmp = mkdtempSync(path.join(os.tmpdir(), '_cdpcleanup-'));
  const shim = buildShim(tmp, port);
  const driver = path.join(tmp, 'driver.mjs');
  const opts = launchOpts ?? `{ port: ${port} }`;
  writeFileSync(driver, [
    `import { CDP } from '${shim}';`,
    `const sleep = ms => new Promise(r => setTimeout(r, ms));`,
    `const cdp = new CDP();`,
    `await cdp.launch(${opts});`,
    `process.stdout.write('READY ' + (cdp.profile ?? 'ATTACHED') + '\\n');`,
    `const mode = ${JSON.stringify(mode)};`,
    `if (mode === 'normal') { cdp.close(); process.exit(0); }`,
    `if (mode === 'throw')  { try { throw new Error('boom'); } finally { cdp.close(); } }`,
    `if (mode === 'hang')   { await sleep(120000); }`,
    /* 🔴 冪等測試 —— 判準是「重複 close() 會不會做多餘的 kill」。
       ⚠️ **不要斷言「重複 close() 會拋」** —— 2026-09-17 實測證明
       它不會拋（每個動作都包在 try/catch 裡），那條斷言在
       「拿掉 closed guard」時照樣全綠，是假綠燈。
       🔴 真實風險：`close()` 會跑 `process.kill(-this.proc.pid)`。
       第一次之後那個 pid 已死，**而 pid 是會被系統回收再分配的** ——
       第二次 kill 有機會打到一個剛好拿到同號 pid 的無辜行程。
       所以這裡監聽 kill 的呼叫次數（用 monkey patch 攔下來）。 */
    `if (mode === 'idem') {`,
    `  let kills = 0;`,
    `  const realKill = process.kill.bind(process);`,
    `  process.kill = (pid, sig) => { if (sig !== 0) kills++; return realKill(pid, sig); };`,
    `  cdp.close(); cdp.close(); cdp.close();`,
    `  process.stdout.write('KILLS ' + kills + '\\n');`,
    `  process.kill = realKill;`,
    `  process.exit(0);`,
    `}`,
    /* 🔴 listener 帳目：batch 模式連開多個 CDP 時，
       每個 launch 掛一組、每個 close 要剛好解一組。
       算錯就會累積 listener 並觸發 MaxListenersExceededWarning。 */
    `if (mode === 'listeners') {`,
    `  const n0 = process.listenerCount('exit');`,
    `  const b = new CDP(); await b.launch({ port: ${port + 100} });`,
    `  const n2 = process.listenerCount('exit');`,
    `  cdp.close(); cdp.close(); cdp.close();`,   // 🔴 多關幾次不能誤刪 b 的
    `  const n1 = process.listenerCount('exit');`,
    `  b.close();`,
    `  const nEnd = process.listenerCount('exit');`,
    `  process.stdout.write('LISTENERS ' + [n0, n2, n1, nEnd].join(',') + '\\n');`,
    `  process.exit(0);`,
    `}`,
    /* 🔴 attached 安全測試：用 attachPort 接上一個「別人的」瀏覽器，
       close() 之後那個瀏覽器**必須還活著**。
       ⚠️ 這是本專案最貴的紅線（誤殺＝關掉他所有分頁），
       而「attached 也殺」的植入原本 25/25 全過 —— 沒有任何斷言在測它。 */
    `if (mode === 'attach') {`,
    `  process.stdout.write('ATTACHED\\n');`,
    `  cdp.close();`,
    `  process.exit(0);`,
    `}`,
  ].join('\n'));

  const child = spawn(process.execPath, [driver], { stdio: ['ignore', 'pipe', 'pipe'] });
  let out = '', err = '', exited = null;
  // 🔴 立刻建立，不能等
  const exitP = new Promise(res => child.on('exit', (c, s) => { exited = c ?? s; res(exited); }));
  child.stdout.on('data', d => { out += d; });
  child.stderr.on('data', d => { err += d; });

  // 等 READY 或提早結束
  let profile = null;
  for (let i = 0; i < 150; i++) {
    const m = out.match(/READY (\S+)/);
    if (m) { profile = m[1]; break; }
    if (exited !== null) break;
    await sleep(200);
  }
  if (!profile) {
    return { fail: `沒印出 READY（exit=${exited}）stderr: ${err.slice(0, 500)}`, tmp, exitP };
  }
  for (let i = 0; i < 50 && !cdpAlive(port); i++) await sleep(200);
  return { child, profile, tmp, exitP, stderr: () => err, stdout: () => out };
}

function cleanup(r, port) {
  /* 🔴 收尾必須無論如何都不能拋 —— 它在每個 case 結尾跑，
     一炸就讓整支測試死掉並掩蓋真正的斷言結果。

     2026-09-17 實測：植入「#hook 不掛」時 Chrome 還活著在寫 profile，
     `rmSync` 撞 `ENOTEMPTY` → 整支 crash 印出 `Node.js v26.7.0`，
     ⚠️ 而那個輸出**看起來像測試環境壞了**，
     完全看不出「植入的 bug 有沒有被抓到」。
     🔴 收尾的錯誤絕不能與被測行為的錯誤混在一起。 */
  try { if (r?.tmp) rmSync(r.tmp, { recursive: true, force: true }); } catch {}
  try {
    if (r?.profile && existsSync(r.profile)) {
      // 先把可能還活著的 Chrome 收掉，否則它會邊刪邊寫
      spawnSync('/bin/sh', ['-c',
        `pkill -9 -f -- "--remote-debugging-port=${port}" 2>/dev/null || true`]);
      rmSync(r.profile, { recursive: true, force: true, maxRetries: 3, retryDelay: 300 });
    }
  } catch {}
}

const BASE = 9830;

console.log('='.repeat(70));
console.log('🔴 測試前提：五個 port 都乾淨');
console.log('='.repeat(70));
{
  let n = 0;
  for (let p = BASE; p <= BASE + 4; p++) n += procCount(p);
  check('起始時五個 port 乾淨', n, 0);
}

// ── ① 正常結束 ─────────────────────────────────────────────────
console.log('\n① 正常結束（close() 被呼叫）');
{
  const port = BASE;
  const r = await runCase('normal', port);
  if (r.fail) check('① 啟動', r.fail, 'ok');
  else {
    await r.exitP;
    await sleep(1500);
    check('① 行程歸零', procCount(port), 0);
    check('① CDP 無回應', cdpAlive(port), false);
    check('① 🔴 profile 目錄已刪（persistProfile 以前從沒被讀）',
          existsSync(r.profile), false);
  }
  cleanup(r, port);
}

// ── ② 例外（finally 跑得到）─────────────────────────────────────
console.log('② 例外拋出（finally 跑得到）');
{
  const port = BASE + 1;
  const r = await runCase('throw', port);
  if (r.fail) check('② 啟動', r.fail, 'ok');
  else {
    await r.exitP;
    await sleep(1500);
    check('② 行程歸零', procCount(port), 0);
    check('② profile 目錄已刪', existsSync(r.profile), false);
  }
  cleanup(r, port);
}

// ── ③ SIGTERM（🔴 finally 跑不到）──────────────────────────────
console.log('③ 🔴 SIGTERM —— finally 跑不到，只有 handler 能救');
{
  const port = BASE + 2;
  const r = await runCase('hang', port);
  if (r.fail) check('③ 啟動', r.fail, 'ok');
  else {
    check('③ 殺之前 Chrome 活著（測試前提）', procCount(port) > 0, true);
    r.child.kill('SIGTERM');
    await r.exitP;
    await sleep(1500);
    check('③ 🔴 行程歸零 —— 這條就是新 handler 的全部意義', procCount(port), 0);
    check('③ CDP 無回應', cdpAlive(port), false);
    check('③ profile 目錄已刪', existsSync(r.profile), false);
  }
  cleanup(r, port);
}

// ── ④ SIGINT ──────────────────────────────────────────────────
console.log('④ 🔴 SIGINT（Ctrl-C）—— 且必須真的結束');
{
  const port = BASE + 3;
  const r = await runCase('hang', port);
  if (r.fail) check('④ 啟動', r.fail, 'ok');
  else {
    check('④ 殺之前 Chrome 活著', procCount(port) > 0, true);
    const t0 = Date.now();
    r.child.kill('SIGINT');
    const code = await r.exitP;
    const dt = Date.now() - t0;
    await sleep(1500);
    check('④ 行程歸零', procCount(port), 0);
    check('④ profile 目錄已刪', existsSync(r.profile), false);
    // 🔴 裝了 SIGINT handler 卻不 exit，會讓 Ctrl-C 失效 —— 這條測那件事
    check('④ 🔴 3 秒內真的結束（handler 沒吃掉 Ctrl-C）', dt < 3000, true);
    check('④ exit code 130（SIGINT 慣例）', code, 130);
  }
  cleanup(r, port);
}

// ── ⑤ SIGKILL（🔴 必須留下孤兒）────────────────────────────────
console.log('⑤ 🔴 SIGKILL —— handler 救不了，必須留下孤兒（證明 reaper 那層必要）');
{
  const port = BASE + 4;
  const r = await runCase('hang', port);
  if (r.fail) check('⑤ 啟動', r.fail, 'ok');
  else {
    check('⑤ 殺之前 Chrome 活著', procCount(port) > 0, true);
    r.child.kill('SIGKILL');
    await r.exitP;
    await sleep(1500);
    check('⑤ 🔴 SIGKILL 後確實留下孤兒（所以需要 reaper）', procCount(port) > 0, true);

    /* 🔴 端到端：讓 reaper 收掉它，證明兩層真的接得上。
       ⚠️ **必須加 `--force`** —— 這支 harness 自己就是
       `node _verify-cdp-cleanup.mjs`，命中 reaper 的 `DRIVER_PATTERNS`
       第一條（`\bnode\b.*\.mjs`），於是 reaper 會正確地判定
       「有驅動程式在跑」並整批跳過。
       那是**對的行為**（保護正在跑的工作），不是 bug ——
       但在這個測試情境裡我們確實知道那個孤兒該收。
       🔴 2026-09-17 寫這支時漏了 `--force`，測試報 FAIL，
       而我第一個念頭是去改 reaper ——
       **先查為什麼跳過，才發現是測試自己觸發了保護機制。** */
    const rc = spawnSync(
      path.join(os.homedir(), '.hermes/hermes-agent/venv/bin/python'),
      [path.join(os.homedir(), '.hermes/scripts/headless_chrome_reaper.py'),
       '--min-age', '0', '--force'],
      { encoding: 'utf8' });
    await sleep(1500);
    check('⑤ 🔴 reaper 收得掉（腳本層 + cron 層接得上）', procCount(port), 0);
    check('⑤ 　 reaper exit 0', rc.status, 0);
    check('⑤ 　 reaper 有回報收了東西', /回收/.test(rc.stdout || ''), true);

    /* 🔴 反向：不給 --force 時，reaper 必須因為「有 node .mjs 在跑」而跳過。
       這條才是真正驗證保護機制有效 —— 否則上面的 --force 只是繞過。 */
    const r2 = await runCase('hang', port);
    if (!r2.fail) {
      r2.child.kill('SIGKILL');
      await r2.exitP;
      await sleep(1500);
      const noForce = spawnSync(
        path.join(os.homedir(), '.hermes/hermes-agent/venv/bin/python'),
        [path.join(os.homedir(), '.hermes/scripts/headless_chrome_reaper.py'),
         '--min-age', '0'],
        { encoding: 'utf8' });
      check('⑤ 🔴 反向：不給 --force 時，因為本測試是 node .mjs 而跳過',
            /跳過回收/.test(noForce.stdout || ''), true);
      check('⑤ 　 　 跳過時孤兒還在（沒被誤收）', procCount(port) > 0, true);
      // 收尾：這次真的清掉
      spawnSync(
        path.join(os.homedir(), '.hermes/hermes-agent/venv/bin/python'),
        [path.join(os.homedir(), '.hermes/scripts/headless_chrome_reaper.py'),
         '--min-age', '0', '--force'], { encoding: 'utf8' });
      await sleep(1500);
      cleanup(r2, port);
    }
  }
  cleanup(r, port);
}

// ── ⑥ 🔴 冪等：重複 close() 不做多餘的 kill ────────────────────
console.log('⑥ 🔴 冪等 —— 重複 close() 不可對已回收的 pid 再 kill');
{
  const port = BASE + 5;
  const r = await runCase('idem', port);
  if (r.fail) check('⑥ 啟動', r.fail, 'ok');
  else {
    const code = await r.exitP;
    await sleep(1200);
    const m = (r.stdout?.() ?? '').match(/KILLS (\d+)/);
    check('⑥ child 正常結束', code, 0);
    /* 🔴 三次 close() 只能有 1 次 kill。
       ⚠️ pid 會被系統回收再分配 —— 對已死的 pid 再 kill
       有機會打到剛好拿到同號 pid 的無辜行程。 */
    check('🔴 close() ×3 只 kill 一次（closed guard 生效）',
          m ? parseInt(m[1], 10) : null, 1);
    check('⑥ 行程歸零', procCount(port), 0);
  }
  cleanup(r, port);
}

// ── ⑦ 🔴 listener 帳目（batch 模式連開多個）────────────────────
console.log('⑦ 🔴 listener 帳目 —— 每個 launch 掛一組，每個 close 解一組');
{
  const port = BASE + 6;
  const r = await runCase('listeners', port);
  if (r.fail) check('⑦ 啟動', r.fail, 'ok');
  else {
    const code = await r.exitP;
    await sleep(1200);
    const m = (r.stdout?.() ?? '').match(/LISTENERS ([\d,]+)/);
    const nums = m ? m[1].split(',').map(Number) : null;
    check('⑦ child 正常結束', code, 0);
    /* 🔴 [開1個, 開2個, 關第1個(×3), 關第2個] 應該是 1,2,1,0
       ⚠️ 若 `#unhook` 誤刪別人的 listener → 第三個會是 0
       ⚠️ 若沒解除 → 最後一個不會是 0（累積到 MaxListenersExceededWarning） */
    check('🔴 listener 帳目 = 1,2,1,0（開2關2剛好平衡）', nums, [1, 2, 1, 0]);
    check('⑦ 行程歸零', procCount(port), 0);
    check('⑦ 第二個瀏覽器也收掉了', procCount(port + 100), 0);
  }
  cleanup(r, port);
  cleanup({ profile: null, tmp: null }, port + 100);
}

// ── ⑧ 🔴 attached 模式絕不殺別人的瀏覽器 ──────────────────────
console.log('⑧ 🔴 attached 模式 —— 絕不殺別人的瀏覽器（最貴的紅線）');
{
  const port = BASE + 7;
  /* 自己先起一個「假裝是他的」瀏覽器，然後用 attachPort 接上去。
     ⚠️ 用 detached 起，而且**不掛在測試行程底下** ——
     要模擬的是「別人開的、我不該碰的」那種。 */
  const foreign = spawn(
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    ['--headless=new', '--disable-gpu', '--no-sandbox',
     `--remote-debugging-port=${port}`,
     `--user-data-dir=/tmp/_foreign-${port}`, '--no-first-run', 'about:blank'],
    { stdio: 'ignore', detached: true });
  foreign.unref();
  for (let i = 0; i < 60 && !cdpAlive(port); i++) await sleep(250);
  check('⑧ 假裝是他的瀏覽器起來了（測試前提）', cdpAlive(port), true);

  const r = await runCase('attach', port, `{ attachPort: ${port} }`);
  if (r.fail) check('⑧ attach', r.fail, 'ok');
  else {
    const code = await r.exitP;
    await sleep(1500);
    check('⑧ 　 child 正常結束', code, 0);
    // 🔴 這兩條是全檔最重要的斷言
    check('🔴 close() 之後「他的」瀏覽器還活著', cdpAlive(port), true);
    check('🔴 　 　 行程也還在', procCount(port) > 0, true);
    check('⑧ 🔴 「他的」profile 目錄沒被刪',
          existsSync(`/tmp/_foreign-${port}`), true);
  }
  // 收尾：這個是測試自己起的，該自己收
  spawnSync('/bin/sh', ['-c',
    `pkill -9 -f -- "--remote-debugging-port=${port}" 2>/dev/null || true`]);
  await sleep(800);
  try { rmSync(`/tmp/_foreign-${port}`, { recursive: true, force: true, maxRetries: 3 }); } catch {}
  check('⑧ 　 測試自己起的那個已收掉', procCount(port), 0);
  cleanup(r, port);
}

// ── ⑧ 測試自己不留垃圾 ─────────────────────────────────────────
console.log('⑨ 測試自己沒留下任何東西');
{
  let n = 0;
  for (let p = BASE; p <= BASE + 7; p++) n += procCount(p);
  check('🔴 八個 port 全部乾淨', n, 0);
  const stray = spawnSync('/bin/sh', ['-c',
    `ls -d /tmp/_cdpcleanup-* 2>/dev/null | wc -l`], { encoding: 'utf8' }).stdout;
  check('暫存目錄已清', parseInt((stray || '0').trim(), 10), 0);
  const profs = spawnSync('/bin/sh', ['-c',
    `ls -d /tmp/dl-capture-* 2>/dev/null | wc -l`], { encoding: 'utf8' }).stdout;
  check('🔴 沒留下 dl-capture-* profile', parseInt((profs || '0').trim(), 10), 0);
  const foreigns = spawnSync('/bin/sh', ['-c',
    `ls -d /tmp/_foreign-* 2>/dev/null | wc -l`], { encoding: 'utf8' }).stdout;
  check('沒留下 _foreign-* profile', parseInt((foreigns || '0').trim(), 10), 0);
}

console.log('\n' + '='.repeat(70));
const passed = results.filter(r => r.ok).length;
for (const r of results) {
  console.log(`  ${r.ok ? '✅' : '❌ FAIL'}  ${r.name}`);
  if (!r.ok) console.log(`        ${r.detail}`);
}
console.log('='.repeat(70));
console.log(`${passed}/${results.length} 通過`);
process.exit(passed === results.length ? 0 : 1);
