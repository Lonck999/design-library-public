#!/usr/bin/env node
/* 2026-10-05 補量：::scroll-button(right) 在「真的捲到底」時是否 disabled
 *
 * 為什麼需要這支：_uc-live 那輪用 el.scrollLeft = el.scrollWidth 想跳到底，
 * 但 scroll-snap-type: x mandatory 把它拉回 2144/2411，**沒有真的到底**
 * ⇒ right 鍵自然還是 pointer。只量到一半的話，
 * 「left 在起點 disabled」單獨成立也可能只是「left 永遠 disabled」。
 * 🔴 兩個方向都要量到端點，才算驗過「disabled 由 UA 依溢出算」。
 */
import { spawn } from "node:child_process";

const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9342;
const PROFILE = `/tmp/uc-end-${Date.now()}`;
const url = process.argv[2] || "https://api.example.com/carousel/horizontal/cards/";

const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${PROFILE}`,
  "--headless=new", "--no-first-run", "--no-default-browser-check",
  "--disable-extensions", "--window-size=1440,900", "about:blank",
], { stdio: "ignore" });
const kill = () => { try { chrome.kill("SIGKILL"); } catch {} };
process.on("exit", kill);
for (const s of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(s, () => { kill(); process.exit(1); });

async function wsUrl() {
  for (let i = 0; i < 60; i++) {
    try { const r = await fetch(`http://127.0.0.1:${PORT}/json/version`); return (await r.json()).webSocketDebuggerUrl; }
    catch { await new Promise((r) => setTimeout(r, 250)); }
  }
  throw new Error("Chrome 沒起來");
}
const ws = new WebSocket(await wsUrl());
await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map();
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
const send = (method, params = {}, sessionId) => new Promise((res, rej) => {
  const i = ++id;
  const to = setTimeout(() => { if (pending.has(i)) { pending.delete(i); rej(new Error(`${method} 逾時`)); } }, 30000);
  pending.set(i, (m) => { clearTimeout(to); m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result); });
  ws.send(JSON.stringify({ id: i, method, params, sessionId }));
});
const { targetId } = await send("Target.createTarget", { url: "about:blank" });
const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
await send("Runtime.enable", {}, sessionId);
await send("Page.enable", {}, sessionId);
const evalJs = async (expr) => {
  const r = await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true }, sessionId);
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.text);
  return r.result.value;
};

await send("Page.navigate", { url }, sessionId);
await new Promise((r) => setTimeout(r, 4000));

const out = await evalJs(`(async () => {
  const el = [...document.querySelectorAll('*')].find(e =>
    e.scrollWidth > e.clientWidth + 20 &&
    ['auto','scroll'].includes(getComputedStyle(e).overflowX));
  if (!el) return { err: 'no scroller' };
  const read = (tag) => {
    const o = { tag, scrollLeft: Math.round(el.scrollLeft),
                max: Math.round(el.scrollWidth - el.clientWidth) };
    for (const p of ['::scroll-button(left)','::scroll-button(right)']) {
      const cs = getComputedStyle(el, p);
      o[p] = { opacity: (+cs.opacity).toFixed(2), cursor: cs.cursor };
    }
    return o;
  };
  const steps = [];

  /* 起點：用 scrollTo instant 並確認真的停在 0 附近 */
  el.scrollTo({ left: 0, behavior: 'instant' });
  await new Promise(r => setTimeout(r, 900));
  steps.push(read('起點'));

  /* 🔴 一步一步捲到真的不能再動（snap 會把大跳躍拉回來） */
  let last = -1, guard = 0;
  while (guard++ < 40) {
    const before = el.scrollLeft;
    el.scrollBy({ left: el.clientWidth, behavior: 'instant' });
    await new Promise(r => setTimeout(r, 450));
    if (Math.abs(el.scrollLeft - before) < 2) break;
    if (el.scrollLeft === last) break;
    last = el.scrollLeft;
  }
  await new Promise(r => setTimeout(r, 900));
  steps.push(read('逐步捲到底'));
  return { steps, guard };
})()`);

console.log("=".repeat(70));
console.log(url);
if (out.err) { console.log("🔴", out.err); ws.close(); process.exit(1); }
for (const s of out.steps) {
  console.log(`\n${s.tag}  scrollLeft=${s.scrollLeft}/${s.max}`);
  for (const p of ['::scroll-button(left)', '::scroll-button(right)']) {
    console.log(`  ${p.padEnd(24)} opacity=${s[p].opacity}  cursor=${s[p].cursor}`);
  }
}
const [a, b] = out.steps;
const L = (s, p) => s[p].cursor === 'not-allowed';
console.log("\n--- 判讀（兩個方向都要對調才算通過）");
console.log(`  起點   left disabled=${L(a, '::scroll-button(left)')}  right disabled=${L(a, '::scroll-button(right)')}`);
console.log(`  終點   left disabled=${L(b, '::scroll-button(left)')}  right disabled=${L(b, '::scroll-button(right)')}`);
const pass = L(a, '::scroll-button(left)') && !L(a, '::scroll-button(right)')
          && !L(b, '::scroll-button(left)') && L(b, '::scroll-button(right)');
console.log(pass
  ? "  ✅ 通過：disabled 真的由 UA 依「還能不能往那個方向捲」算出來"
  : "  ⚠ 未完全對調 —— 不可宣稱已驗證，要寫下實際量到什麼");
ws.close();
process.exit(0);
