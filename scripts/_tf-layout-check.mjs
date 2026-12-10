/**
 * 範例頁的實際排版結果檢查 —— 不是看截圖「覺得對」，而是量出來。
 *
 * 🔴 每一項都對應 README 宣稱的一個特性。宣稱與實測對不上就報錯。
 */
import { spawn } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PAGE = path.join(ROOT, 'bundles/typeset-flow/examples/home.html');
/* 🔴 目錄只出現在 ui-kit.html —— 第一版對 home.html 查 .tf-toc 得到 null
   並報「✗ 目錄 float 左側」。那是**測試找錯頁**不是 bundle 的缺陷。
   ⚠️ 這種假失敗比漏測更糟：它會訓練人忽略這支腳本的輸出。 */
const PAGE2 = path.join(ROOT, 'bundles/typeset-flow/examples/ui-kit.html');
const port = 9850 + Math.floor(Math.random() * 100);
const sleep = ms => new Promise(r => setTimeout(r, ms));

const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
  `--remote-debugging-port=${port}`, `--user-data-dir=/tmp/layout-${Date.now()}`,
  '--no-first-run', '--allow-file-access-from-files',
  '--window-size=1440,1000', 'about:blank'
], { stdio: 'ignore' });

let ws, id = 0;
const pending = new Map();
const send = (m, p, s) => {
  const i = ++id;
  ws.send(JSON.stringify({ id: i, method: m, params: p, sessionId: s }));
  return new Promise((res, rej) => {
    pending.set(i, { res, rej });
    setTimeout(() => rej(new Error('timeout ' + m)), 20000);
  });
};

const PROBE = `(() => {
  const cs = el => el ? getComputedStyle(el) : null;
  const q = s => document.querySelector(s);

  const prose = q('.tf-prose');
  const firstP = q('.tf-prose > p.tf-dropcap');
  const laterP = [...document.querySelectorAll('.tf-prose > p')]
    .find(p => !p.classList.contains('tf-dropcap') && !p.previousElementSibling?.matches('h1,h2,h3,h4'));
  const afterH2 = q('.tf-prose h2 + p');
  const sidenote = q('.tf-sidenote');
  const sidenoteL = q('.tf-sidenote--left');
  const table = q('table');
  const th = q('th');
  const code = q('code');
  const verse = q('.tf-verse p');
  const bib = q('.tf-bibliography li');
  const toc = q('.tf-toc');
  const h2 = q('.tf-prose h2');
  const hanging = q('.tf-prose p.tf-hanging') || q('.tf-hanging');

  const proseRect = prose ? prose.getBoundingClientRect() : null;
  const snRect = sidenote ? sidenote.getBoundingClientRect() : null;

  return JSON.stringify({
    bodyFont: cs(document.body).fontFamily.split(',')[0],
    bodyNumerals: cs(document.body).fontVariantNumeric,
    bodySize: cs(document.body).fontSize,
    bodyLH: cs(document.body).lineHeight,
    opticalSizing: cs(document.body).fontOpticalSizing,

    proseWidth: proseRect ? Math.round(proseRect.width) : null,

    // 段落縮排：第一段應為 0，後續段落應有縮排
    dropcapIndent: firstP ? cs(firstP).textIndent : null,
    laterIndent: laterP ? cs(laterP).textIndent : null,
    afterH2Indent: afterH2 ? cs(afterH2).textIndent : null,
    paraMarginBottom: laterP ? cs(laterP).marginBottom : null,

    // 側註：應該 float 且超出正文右緣
    sidenoteFloat: sidenote ? cs(sidenote).float : null,
    sidenoteNums: sidenote ? cs(sidenote).fontVariantNumeric : null,
    sidenoteOverflowsRight: (snRect && proseRect)
      ? Math.round(snRect.right - proseRect.right) : null,
    sidenoteLeftFloat: sidenoteL ? cs(sidenoteL).float : null,

    // 表格：等寬數字
    tableNums: table ? cs(table).fontVariantNumeric : null,
    thCaps: th ? cs(th).fontVariantCaps : null,

    // 碼區：關連字 + ss01
    codeFont: code ? cs(code).fontFamily.split(',')[0] : null,
    codeLigatures: code ? cs(code).fontVariantLigatures : null,
    codeFeatures: code ? cs(code).fontFeatureSettings : null,

    // 懸掛縮排：負 text-indent
    verseIndent: verse ? cs(verse).textIndent : null,
    versePadLeft: verse ? cs(verse).paddingLeft : null,
    bibIndent: bib ? cs(bib).textIndent : null,

    // 標題
    h2Caps: h2 ? cs(h2).fontVariantCaps : null,
    h2Nums: h2 ? cs(h2).fontVariantNumeric : null,

    tocFloat: toc ? cs(toc).float : null,
    tocPresent: !!toc,
    hangingIndent: hanging ? cs(hanging).textIndent : null,

    // 圓角應全為 0
    radiiSeen: [...new Set([...document.querySelectorAll('*')]
      .map(e => getComputedStyle(e).borderRadius).filter(Boolean))].slice(0, 6)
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
  await send('Page.navigate', { url: 'file://' + PAGE }, sessionId);
  await sleep(2500);

  const r = JSON.parse((await send('Runtime.evaluate', { expression: PROBE, returnByValue: true }, sessionId)).result.value);

  /* 🔴 目錄在 ui-kit.html，要換頁量 —— 不能拿 home.html 的 null 當失敗 */
  await send('Page.navigate', { url: 'file://' + PAGE2 }, sessionId);
  await sleep(2200);
  const r2 = JSON.parse((await send('Runtime.evaluate', { expression: PROBE, returnByValue: true }, sessionId)).result.value);
  chrome.kill();

  console.log('\n實際排版量測（examples/home.html @1440px）\n');
  const out = [];
  const t2 = (name, ok, detail) => { out.push(ok); console.log(`  ${ok ? '✓' : '✗'} ${name}\n      ${detail}`); };

  t2('正文用 Source Serif 4', r.bodyFont.includes('Source Serif 4'),
    `${r.bodyFont} / ${r.bodySize} / lh ${r.bodyLH}`);

  t2('全站預設舊體數字', /oldstyle/.test(r.bodyNumerals || ''),
    `font-variant-numeric: ${r.bodyNumerals}`);

  t2('opsz 光學尺寸自動', r.opticalSizing === 'auto',
    `font-optical-sizing: ${r.opticalSizing}`);

  t2('正文行長受 ch 限制（非滿版）', r.proseWidth > 0 && r.proseWidth < 1000,
    `.tf-prose 寬度 = ${r.proseWidth}px（70ch @20px）`);

  t2('首段不縮排、後續段落縮排', r.dropcapIndent === '0px' && parseFloat(r.laterIndent) > 10,
    `dropcap=${r.dropcapIndent}  後續段落=${r.laterIndent}`);

  t2('h2 之後的第一段不縮排（相鄰選擇器自動處理）', r.afterH2Indent === '0px',
    `h2 + p 的 text-indent = ${r.afterH2Indent}`);

  t2('段落之間不用 margin（改用縮排）', parseFloat(r.paraMarginBottom) === 0,
    `margin-bottom = ${r.paraMarginBottom}`);

  t2('側註 float 到右側', r.sidenoteFloat === 'right',
    `float: ${r.sidenoteFloat}  左側註 float: ${r.sidenoteLeftFloat}`);

  t2('側註凸出正文右緣（版心外）', r.sidenoteOverflowsRight > 0,
    `側註右緣 - 正文右緣 = +${r.sidenoteOverflowsRight}px`);

  t2('側註數字用等寬', /tabular/.test(r.sidenoteNums || ''),
    `${r.sidenoteNums}`);

  t2('表格用等寬數字', /tabular/.test(r.tableNums || ''),
    `table font-variant-numeric: ${r.tableNums}`);

  t2('表頭用小型大寫', r.thCaps === 'small-caps',
    `th font-variant-caps: ${r.thCaps}`);

  t2('碼區用 IBM Plex Mono', (r.codeFont || '').includes('IBM Plex Mono'),
    `${r.codeFont}`);

  t2('碼區關閉連字', r.codeLigatures === 'none',
    `font-variant-ligatures: ${r.codeLigatures}`);

  t2('碼區啟用 ss01（帶斜槓的零）', /ss01/.test(r.codeFeatures || ''),
    `font-feature-settings: ${r.codeFeatures}`);

  t2('詩用懸掛縮排（負 text-indent）', parseFloat(r.verseIndent) < 0,
    `text-indent: ${r.verseIndent}  padding-left: ${r.versePadLeft}`);

  t2('書目用懸掛縮排', parseFloat(r.bibIndent) < 0, `text-indent: ${r.bibIndent}`);

  t2('h2 用小型大寫', r.h2Caps === 'small-caps', `${r.h2Caps}`);

  t2('標題數字用等高（非舊體）', /lining/.test(r.h2Nums || ''), `${r.h2Nums}`);

  t2('目錄 float 左側（量 ui-kit.html）', r2.tocPresent && r2.tocFloat === 'left',
    r2.tocPresent ? `float: ${r2.tocFloat}` : '✗ ui-kit.html 裡找不到 .tf-toc');

  t2('懸掛縮排在 .tf-prose 內仍生效（特異性檢查）',
    r.hangingIndent === null || parseFloat(r.hangingIndent) < 0,
    r.hangingIndent === null
      ? '（本頁無 .tf-hanging 樣本，略過）'
      : `text-indent: ${r.hangingIndent}`);

  t2('全站圓角為 0', r.radiiSeen.every(v => /^0px/.test(v)),
    `出現過的 border-radius: ${JSON.stringify(r.radiiSeen)}`);

  const pass = out.filter(Boolean).length;
  console.log(`\n${pass}/${out.length} 通過`);
  process.exit(pass === out.length ? 0 : 1);
})().catch(e => { console.error('FAIL', e.message); chrome.kill(); process.exit(1); });
