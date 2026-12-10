#!/usr/bin/env node
/* 2026-10-06 追查：為什麼 auto-phrase 與 normal 的斷行幾何完全相同
 *
 * 🔴 G-11：先觀察，不要猜。_ics-claims 的第 6 條沒過
 *    （auto-phrase 3 行 [255,256,175] ＝ normal 3 行 [255,256,175]），
 *    有四種可能，必須量出是哪一種：
 *      ① Chrome 不認 auto-phrase → computed 會退回 normal
 *      ② Chrome 認但需要 flag / 特定版本
 *      ③ 認且生效，但我挑的那句日文剛好斷點一樣（量測沒有鑑別力）
 *      ④ 認且生效，但容器寬度剛好讓差異消失
 *
 * 🔴 ③④是「我的量法爛」，①②是「這個機制在本機不生效」——
 *    兩者對 bundle 的寫法影響完全不同，不可混為一談。
 *
 * 用法：node scripts/_ics-autophrase-2026-10-06.mjs
 */
import { spawn } from "node:child_process";

const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9343;
const PROFILE = `/tmp/ics-ap-${Date.now()}`;

const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${PROFILE}`,
  "--headless=new", "--no-first-run", "--no-default-browser-check",
  "--disable-extensions", "--window-size=1440,900", "--lang=ja-JP", "about:blank",
], { stdio: "ignore" });

const kill = () => { try { chrome.kill("SIGKILL"); } catch {} };
process.on("exit", kill);
for (const sig of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(sig, () => { kill(); process.exit(1); });

async function wsUrl() {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      return await r.json();
    } catch { await new Promise((r) => setTimeout(r, 250)); }
  }
  throw new Error("Chrome 沒起來");
}
const ver = await wsUrl();
console.log(`Chrome: ${ver.Browser}`);

const ws = new WebSocket(ver.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map();
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
};
const send = (method, params = {}, sessionId) =>
  new Promise((res, rej) => {
    const i = ++id;
    pending.set(i, (m) => (m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result)));
    ws.send(JSON.stringify({ id: i, method, params, sessionId }));
  });

const { targetId } = await send("Target.createTarget", { url: "about:blank" });
const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
await send("Runtime.enable", {}, sessionId);
await send("Page.enable", {}, sessionId);

const evalJs = async (expr) => {
  const r = await send("Runtime.evaluate",
    { expression: expr, returnByValue: true, awaitPromise: true }, sessionId);
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.text + " " + (r.exceptionDetails.exception?.description || ""));
  return r.result.value;
};

await send("Page.navigate", { url: "https://api.example.com/" }, sessionId);
await new Promise((r) => setTimeout(r, 4000));

const R = await evalJs(`(() => {
  const out = {};

  /* ① Chrome 到底認不認這個值 —— CSS.supports 與 computed 兩條都問 */
  out.supports_autophrase = CSS.supports('word-break', 'auto-phrase');
  out.supports_keepall    = CSS.supports('word-break', 'keep-all');
  const t = document.createElement('div');
  t.style.wordBreak = 'auto-phrase';
  document.body.appendChild(t);
  out.computed_after_set = getComputedStyle(t).wordBreak;   // 不認的話會是 normal
  t.remove();

  /* ③ 換多種句子與寬度，找有沒有任何一組會不同 */
  const SENTENCES = [
    'ブラウザの自動改行機能を利用して読みやすい日本語の文章を実現する方法',
    '東京都渋谷区に本社を置く株式会社の新しいウェブサイトを制作しました',
    'このたび私たちは最新のフロントエンド技術を活用した開発環境を構築',
    '日本語組版処理の要件について解説する記事を公開いたしましたのでぜひ',
  ];
  const WIDTHS = [180, 200, 220, 240, 260, 280, 300, 340, 400];

  const measure = (text, w, wb) => {
    const d = document.createElement('div');
    d.style.cssText =
      'position:absolute;left:-9999px;top:0;font:16px/1.75 sans-serif;line-break:strict;' +
      'width:' + w + 'px;word-break:' + wb + ';';
    d.textContent = text;
    document.body.appendChild(d);
    const r = document.createRange();
    r.selectNodeContents(d);
    const widths = [...r.getClientRects()].map(x => Math.round(x.width));
    d.remove();
    return widths;
  };

  let diffCount = 0, total = 0;
  const diffs = [];
  for (let si = 0; si < SENTENCES.length; si++) {
    for (const w of WIDTHS) {
      total++;
      const a = measure(SENTENCES[si], w, 'auto-phrase');
      const n = measure(SENTENCES[si], w, 'normal');
      if (JSON.stringify(a) !== JSON.stringify(n)) {
        diffCount++;
        if (diffs.length < 5) diffs.push({ sentence: si, width: w, autophrase: a, normal: n });
      }
    }
  }
  out.combos = total;
  out.diffCount = diffCount;
  out.diffs = diffs;

  /* ④ 對照：keep-all 一定會造成差異（證明量法本身有鑑別力） */
  let kaDiff = 0;
  for (let si = 0; si < SENTENCES.length; si++) {
    for (const w of WIDTHS) {
      const k = measure(SENTENCES[si], w, 'keep-all');
      const n = measure(SENTENCES[si], w, 'normal');
      if (JSON.stringify(k) !== JSON.stringify(n)) kaDiff++;
    }
  }
  out.keepAllDiffCount = kaDiff;

  return out;
})()`);

console.log(`\n===== auto-phrase 是否真的在本機生效 =====\n`);
console.log(`CSS.supports('word-break','auto-phrase') = ${R.supports_autophrase}`);
console.log(`CSS.supports('word-break','keep-all')    = ${R.supports_keepall}  （對照，一定 true）`);
console.log(`設成 auto-phrase 後的 computed          = ${R.computed_after_set}  🔴 若是 normal 代表不認`);
console.log(`\n幾何差異：${R.diffCount}/${R.combos} 組（4 句 × 9 寬度）`);
console.log(`對照 keep-all 差異：${R.keepAllDiffCount}/${R.combos} 組  🔴 若 keep-all 也是 0 代表「量法沒有鑑別力」`);
for (const d of R.diffs) {
  console.log(`  句${d.sentence} @${d.width}px  ap=${JSON.stringify(d.autophrase)}  normal=${JSON.stringify(d.normal)}`);
}

console.log(`\n===== 判定 =====`);
if (!R.supports_autophrase || R.computed_after_set !== "auto-phrase") {
  console.log("🔴 ①②：本機 Chrome 不認 auto-phrase（computed 退回 " + R.computed_after_set + "）");
  console.log("   ⇒ 原站寫了但在這個瀏覽器上不生效，bundle 要寫成漸進增強並標明。");
} else if (R.keepAllDiffCount === 0) {
  console.log("🔴 ③：量法沒有鑑別力（連 keep-all 都量不出差異）—— 要換量法，不可下結論。");
} else if (R.diffCount === 0) {
  console.log("🔴 認得這個值、量法也有鑑別力，但 auto-phrase 與 normal 在這 " + R.combos + " 組上結果相同。");
  console.log("   ⇒ 可能是本機缺日文形態素解析資料（Chrome 的 auto-phrase 需要 ICU/模型支援）。");
} else {
  console.log("✅ auto-phrase 真的生效且改變斷行：" + R.diffCount + "/" + R.combos + " 組幾何不同。");
}

ws.close();
process.exit(0);
