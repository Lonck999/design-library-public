#!/usr/bin/env node
/* 2026-10-02 light-dark() 能不能包整個 box-shadow 值？
 *
 * 🔴 verify 報「特徵 CSS box-shadow 有寫但沒生效」。
 *    我的假設是 light-dark() 只合法於 <color> 位置，
 *    包整條 box-shadow 會讓整個宣告無效 —— 但那是推測。
 *    這支去量，不猜。
 *
 * ⚠ 這個 bug 的形狀特別危險：CSS 無效宣告**不會報錯**，
 *   而 tokens/colors.css 用 light-dark() 的地方全部是純 <color>（那些是對的），
 *   只有我在 DESIGN.md 與 scale.css 的 --ar-shadow-* 把它包了整條值。
 *   所以「colors.css 能用」不構成「shadow 也能用」的證據。
 */
import { spawn } from "node:child_process";

const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9326;
const PROFILE = `/tmp/ar-ld-${Date.now()}`;

const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${PROFILE}`,
  "--headless=new", "--no-first-run", "--no-default-browser-check",
  "--disable-extensions", "about:blank",
], { stdio: "ignore" });
const kill = () => { try { chrome.kill("SIGKILL"); } catch {} };
process.on("exit", kill);
for (const s of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(s, () => { kill(); process.exit(1); });

async function wsUrl() {
  for (let i = 0; i < 60; i++) {
    try { return (await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json()).webSocketDebuggerUrl; }
    catch { await new Promise((r) => setTimeout(r, 250)); }
  }
  throw new Error("Chrome 沒起來");
}
const ws = new WebSocket(await wsUrl());
await new Promise((r) => (ws.onopen = r));
let id = 0; const pend = new Map();
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } };
const send = (m, p = {}, s) => new Promise((res, rej) => {
  const i = ++id; pend.set(i, (x) => (x.error ? rej(new Error(JSON.stringify(x.error))) : res(x.result)));
  ws.send(JSON.stringify({ id: i, method: m, params: p, sessionId: s }));
});
const { targetId } = await send("Target.createTarget", { url: "about:blank" });
const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
await send("Runtime.enable", {}, sessionId);

const res = (await send("Runtime.evaluate", {
  expression: `(() => {
    const mk = (css) => {
      const d = document.createElement('div');
      d.style.cssText = 'width:40px;height:40px;' + css;
      document.body.appendChild(d);
      const s = getComputedStyle(d);
      return { boxShadow: s.boxShadow, border: s.borderTopWidth + ' ' + s.borderTopStyle + ' ' + s.borderTopColor };
    };
    return {
      /* ① light-dark() 包整條 box-shadow（我寫的寫法） */
      wholeShadow: mk('box-shadow: light-dark(0 1px 3px #3A342A0A, 0 1px 3px #00000026);'),
      /* ② light-dark() 只包顏色（正確寫法） */
      colorOnly:   mk('box-shadow: 0 1px 3px light-dark(#3A342A0A, #00000026);'),
      /* ③ 對照組：完全不用 light-dark() */
      plain:       mk('box-shadow: 0 1px 3px #3A342A0A;'),
      /* ④ border 也測 —— 我也用了同樣的寫法 */
      wholeBorder: mk('border: 1px solid light-dark(#D6ABC3, #FFFFFF38);'),
      borderPlain: mk('border: 1px solid #D6ABC3;'),
      supports: {
        lightDarkColor: CSS.supports('color', 'light-dark(#000, #fff)'),
        lightDarkShadowWhole: CSS.supports('box-shadow', 'light-dark(0 1px 3px #000, 0 1px 3px #fff)'),
        lightDarkShadowColor: CSS.supports('box-shadow', '0 1px 3px light-dark(#000, #fff)')
      }
    };
  })()`,
  returnByValue: true
}, sessionId)).result.value;

console.log("CSS.supports：");
for (const [k, v] of Object.entries(res.supports)) console.log(`  ${k.padEnd(22)} ${v}`);
console.log("\n實測 computed：");
for (const k of ["wholeShadow", "colorOnly", "plain", "wholeBorder", "borderPlain"]) {
  console.log(`  ${k.padEnd(14)} boxShadow=${res[k].boxShadow}`);
  console.log(`  ${"".padEnd(14)} border=${res[k].border}`);
}

const whole = res.wholeShadow.boxShadow;
const okColor = res.colorOnly.boxShadow;
console.log("\n結論：");
if (whole === "none" && okColor !== "none") {
  console.log("  🔴 light-dark() **不能**包整條 box-shadow（整個宣告無效，computed = none）");
  console.log("  ✅ 只包 <color> 的寫法有效 → 必須改成 `0 1px 3px light-dark(a, b)`");
  process.exit(3);
} else if (whole !== "none") {
  console.log("  ⚠ 包整條也有效 —— 那麼 verify 報的失敗是別的原因，要繼續查");
  process.exit(0);
}
console.log("  ⚠ 兩種都 none —— 連正確寫法都不生效，要查 CDP 的 scheme 設定");
process.exit(1);
