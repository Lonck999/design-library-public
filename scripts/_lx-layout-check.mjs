/**
 * latex-manuscript 範例頁的實際排版量測 —— 不是看截圖「覺得對」，而是量出來。
 *
 * 🔴 每一項都對應 README 宣稱的一個特性。宣稱與實測對不上就報錯。
 *
 * 🔴 為什麼要有這支：截圖看不出 CSS 特異性打架。
 *    `.lx-indent-pars p` 是 0-2-0，若某條規則寫成 0-1-0 就會輸掉，
 *    而畫面上「段落好像有縮排」看起來一模一樣。
 *
 * 🔴 兩個頁面都要量（G-「測試找錯頁」）：
 *    定理／表格／目錄在 ui-kit.html，側註與正文流在 home.html。
 *    拿 home.html 查 .lx-toc 會得到 null 並報假失敗。
 */
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const HOME = path.join(ROOT, 'bundles/latex-manuscript/examples/home.html');
const KIT = path.join(ROOT, 'bundles/latex-manuscript/examples/ui-kit.html');
const port = 9870 + Math.floor(Math.random() * 90);
const sleep = ms => new Promise(r => setTimeout(r, ms));

const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
  `--remote-debugging-port=${port}`, `--user-data-dir=/tmp/lx-layout-${Date.now()}`,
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
  const r = el => el ? el.getBoundingClientRect() : null;

  const page     = q('.lx-page');
  const prose    = q('.lx-prose');
  const sidenote = q('.lx-sidenote');
  const sideLeft = q('.lx-sidenote.lx-left');
  const table    = q('.lx-table');
  const th       = q('.lx-table thead th');
  const td       = q('.lx-table td');
  const code     = q('.lx-code');
  const author   = q('.lx-author');
  const theorem  = q('.lx-theorem');
  const bib      = q('.lx-bibliography li');
  const toc      = q('.lx-toc');
  const cols     = q('.lx-columns');
  const numBody  = q('.lx-num-body');
  const numTable = q('.lx-num-table');

  /* 段落：分三種角色量 —— 第一段、後續段、h2 之後那段
     🔴 laterP 必須排除「容器裡的第一個 p」。
        第一版沒排除，修好 :first-of-type 之後它就抓到那個 p，
        報出「後續段落沒縮排」的**假失敗**。
        ⚠️ 假失敗比漏測更糟：會訓練人忽略這支腳本的輸出。 */
  const ps = [...document.querySelectorAll('.lx-indent-pars > p')];
  const afterH2 = q('.lx-indent-pars h2 + p');
  const laterP = ps.slice(1).find(p => p.previousElementSibling
    && !/^H[1-4]$/.test(p.previousElementSibling.tagName)
    && p.previousElementSibling.tagName === 'P'
    && !p.classList.contains('lx-no-indent'));

  const pageRect = r(page), proseRect = r(prose), snRect = r(sidenote);

  return JSON.stringify({
    bodyFont:     cs(document.body).fontFamily.split(',')[0].replace(/['"]/g,''),
    bodySize:     cs(document.body).fontSize,
    bodyLH:       cs(document.body).lineHeight,
    bodyHyphens:  cs(document.body).hyphens || cs(document.body).webkitHyphens,

    pageWidth:    pageRect ? Math.round(pageRect.width) : null,
    proseAlign:   prose ? cs(prose).textAlign : null,
    proseHyphens: prose ? (cs(prose).hyphens || cs(prose).webkitHyphens) : null,
    proseNums:    prose ? cs(prose).fontVariantNumeric : null,

    laterIndent:  laterP  ? cs(laterP).textIndent  : null,
    afterH2Indent:afterH2 ? cs(afterH2).textIndent : null,
    firstPIndent: ps[0]   ? cs(ps[0]).textIndent   : null,

    sidenoteFloat: sidenote ? cs(sidenote).float : null,
    sidenoteLeftFloat: sideLeft ? cs(sideLeft).float : null,
    sidenoteAlign: sidenote ? cs(sidenote).textAlign : null,
    sidenoteIndent: sidenote ? cs(sidenote).textIndent : null,
    sidenoteOverflowsRight: (snRect && proseRect)
      ? Math.round(snRect.right - proseRect.right) : null,

    tableNums:    table ? cs(table).fontVariantNumeric : null,
    tableAlign:   table ? cs(table).textAlign : null,
    thCaps:       th ? cs(th).fontVariantCaps : null,
    tdBorderLeft: td ? cs(td).borderLeftWidth : null,
    tdBorderRight:td ? cs(td).borderRightWidth : null,
    tableBorderTop: table ? cs(table).borderTopWidth : null,

    codeHyphens:  code ? (cs(code).hyphens || cs(code).webkitHyphens) : null,
    codeFont:     code ? cs(code).fontFamily.split(',')[0].replace(/['"]/g,'') : null,

    authorCaps:   author ? cs(author).fontVariantCaps : null,
    authorAlign:  author ? cs(author).textAlign : null,

    theoremStyle: theorem ? cs(theorem).fontStyle : null,
    theoremBefore: theorem ? getComputedStyle(theorem, '::before').content : null,

    bibIndent:    bib ? cs(bib).textIndent : null,
    bibPadLeft:   bib ? cs(bib).paddingLeft : null,

    tocPresent:   !!toc,
    tocListStyle: toc ? cs(toc.querySelector('ol')).listStyleType : null,

    colsCount:    cols ? cs(cols).columnCount : null,

    numBodyVariant:  numBody  ? cs(numBody).fontVariantNumeric  : null,
    numTableVariant: numTable ? cs(numTable).fontVariantNumeric : null,

    /* 字型真的載進來了嗎（不是 fallback）*/
    fontsLoaded: [...document.fonts].map(f => f.family + ':' + f.status),

    radiiSeen: [...new Set([...document.querySelectorAll('.lx-page *')]
      .map(e => getComputedStyle(e).borderRadius).filter(Boolean))].slice(0, 8)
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

  await send('Page.navigate', { url: 'file://' + HOME }, sessionId);
  await sleep(2600);
  const h = JSON.parse((await send('Runtime.evaluate',
    { expression: PROBE, returnByValue: true }, sessionId)).result.value);

  await send('Page.navigate', { url: 'file://' + KIT }, sessionId);
  await sleep(2400);
  const k = JSON.parse((await send('Runtime.evaluate',
    { expression: PROBE, returnByValue: true }, sessionId)).result.value);

  chrome.kill();

  console.log('\n實際排版量測（latex-manuscript @1440px）\n');
  const out = [];
  const t2 = (name, ok, detail) => {
    out.push(!!ok);
    console.log(`  ${ok ? '✓' : '✗'} ${name}\n      ${detail}`);
  };

  /* ---- 字型 ---- */
  t2('正文用 Libertinus Serif（不是 fallback）',
    h.bodyFont === 'Libertinus Serif',
    `font-family 首選 = ${h.bodyFont}`);

  t2('webfont 真的載入完成',
    h.fontsLoaded.some(f => /Libertinus Serif:loaded/.test(f)),
    JSON.stringify(h.fontsLoaded));

  /* ---- 🔴 四個旋鈕 ---- */
  t2('正文兩端對齊', h.proseAlign === 'justify',
    `text-align: ${h.proseAlign}`);

  t2('正文自動斷字', h.proseHyphens === 'auto',
    `hyphens: ${h.proseHyphens}（body: ${h.bodyHyphens}）`);

  t2('版心由 ch 決定且非滿版', h.pageWidth > 0 && h.pageWidth < 1100,
    `.lx-page 寬度 = ${h.pageWidth}px（80ch @16px + padding）`);

  t2('正文用舊體比例數字', /oldstyle/.test(h.proseNums || ''),
    `font-variant-numeric: ${h.proseNums}`);

  /* ---- 首行縮排的三種角色 ---- */
  t2('後續段落有首行縮排', parseFloat(h.laterIndent) > 10,
    `text-indent: ${h.laterIndent}（1.463rem = 23.4px）`);

  t2('h2 之後的第一段不縮排（相鄰選擇器自動處理）',
    h.afterH2Indent === '0px',
    `h2 + p 的 text-indent = ${h.afterH2Indent}`);

  t2('區塊的第一段不縮排', h.firstPIndent === '0px',
    `第一個 p 的 text-indent = ${h.firstPIndent}`);

  /* ---- 側註 ---- */
  t2('側註 float 到右側', h.sidenoteFloat === 'right',
    `float: ${h.sidenoteFloat}`);

  t2('側註凸出版心右緣（浮到版心外）', h.sidenoteOverflowsRight > 0,
    `側註右緣 - 正文右緣 = +${h.sidenoteOverflowsRight}px`);

  t2('側註不縮排（它是註解不是段落）', h.sidenoteIndent === '0px',
    `text-indent: ${h.sidenoteIndent}`);

  t2('側註不兩端對齊（欄太窄會開縫）', h.sidenoteAlign === 'left',
    `text-align: ${h.sidenoteAlign}`);

  t2('左側註 float 到左側（量 ui-kit.html）',
    k.sidenoteLeftFloat === 'left',
    `float: ${k.sidenoteLeftFloat}`);

  /* ---- 表格：booktabs ---- */
  t2('表格用等高等寬數字', /tabular/.test(h.tableNums || ''),
    `font-variant-numeric: ${h.tableNums}`);

  t2('🔴 表格沒有直線（booktabs 規則）',
    parseFloat(h.tdBorderLeft) === 0 && parseFloat(h.tdBorderRight) === 0,
    `td border-left=${h.tdBorderLeft} border-right=${h.tdBorderRight}`);

  t2('表格有粗頂線', parseFloat(h.tableBorderTop) > 1.5,
    `border-top-width: ${h.tableBorderTop}（--lx-rule-w-thick 2.27px）`);

  t2('表頭用小型大寫', h.thCaps === 'small-caps',
    `th font-variant-caps: ${h.thCaps}`);

  t2('表格不兩端對齊', h.tableAlign === 'left',
    `text-align: ${h.tableAlign}`);

  /* ---- 碼區 ---- */
  t2('🔴 碼區絕不斷字（斷開的識別字是錯的程式碼）',
    h.codeHyphens === 'none',
    `hyphens: ${h.codeHyphens}`);

  t2('碼區用 Libertinus Mono', h.codeFont === 'Libertinus Mono',
    `${h.codeFont}`);

  /* ---- 文稿環境 ---- */
  t2('作者名用小型大寫', h.authorCaps === 'small-caps',
    `font-variant-caps: ${h.authorCaps}`);

  t2('作者名置中', h.authorAlign === 'center',
    `text-align: ${h.authorAlign}`);

  t2('定理用義大利體', h.theoremStyle === 'italic',
    `font-style: ${h.theoremStyle}`);

  t2('🔴 定理編號由 CSS counter 產生（不寫在 HTML）',
    /Theorem/.test(h.theoremBefore || ''),
    `::before content = ${h.theoremBefore}`);

  /* ---- 懸掛縮排 ---- */
  t2('參考文獻用懸掛縮排（負 text-indent）',
    parseFloat(h.bibIndent) < 0,
    `text-indent: ${h.bibIndent}  padding-left: ${h.bibPadLeft}`);

  t2('懸掛縮排的負值等於左內距（否則第一行會歪）',
    Math.abs(parseFloat(h.bibIndent) + parseFloat(h.bibPadLeft)) < 0.5,
    `${h.bibIndent} + ${h.bibPadLeft} 應為 0`);

  /* ---- ui-kit 專屬 ---- */
  t2('目錄編號用 counters（list-style 關掉，量 ui-kit.html）',
    k.tocPresent && k.tocListStyle === 'none',
    k.tocPresent ? `list-style-type: ${k.tocListStyle}` : '✗ 找不到 .lx-toc');

  t2('多欄為 2 欄（量 ui-kit.html）', k.colsCount === '2',
    `column-count: ${k.colsCount}`);

  t2('行內數字工具類：body=舊體 / table=等高（量 ui-kit.html）',
    /oldstyle/.test(k.numBodyVariant || '') && /lining/.test(k.numTableVariant || ''),
    `body=${k.numBodyVariant}  table=${k.numTableVariant}`);

  /* ---- 圓角 ---- */
  t2('版面層圓角為 0（只有 kbd 2px 與 code 4px 例外）',
    h.radiiSeen.every(v => /^(0px|2px|4px)/.test(v)),
    `出現過的 border-radius: ${JSON.stringify(h.radiiSeen)}`);

  const pass = out.filter(Boolean).length;
  console.log(`\n${pass}/${out.length} 通過`);
  process.exit(pass === out.length ? 0 : 1);
})().catch(e => { console.error('FAIL', e.message); chrome.kill(); process.exit(1); });
