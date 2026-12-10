#!/usr/bin/env node
/* 2026-10-03 驗證 anchor-follow bundle 的範例頁「真的能用」
 *
 * 🔴 判準是「真的可以完整使用」，不是「檔案存在」「CSS 沒語法錯」。
 *    所以這支開真瀏覽器載入 examples/*.html，然後：
 *      1. 錨定配對有沒有成立（producers / consumers / orphan）
 *      2. 🔴 打開浮層 → 捲動 → 位移必須與錨點相等（本 bundle 的核心主張）
 *      3. 🔴 退路有沒有生效（我加的 @position-try 必須被 computed 認到）
 *      4. 擠壓到窄視窗時浮層會不會真的翻邊
 *      5. details 路徑能不能開
 *      6. 雙主題切換後 computed 真的變
 *      7. 字型真的載到（不是 fallback）
 *      8. CSS 有沒有解析失敗的規則（Log.enable 抓）
 */
import { spawn } from "node:child_process";
import path from "node:path";

const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9363;
const PROFILE = `/tmp/af-verify-${Date.now()}`;
const ROOT = path.resolve(import.meta.dirname, "..");
const PAGES = [
  `file://${ROOT}/bundles/anchor-follow/examples/ui-kit.html`,
  `file://${ROOT}/bundles/anchor-follow/examples/home.html`,
];

const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${PROFILE}`,
  "--headless=new", "--no-first-run", "--no-default-browser-check",
  "--disable-extensions", "--allow-file-access-from-files",
  "--window-size=1440,900", "about:blank",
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
let id = 0; const pend = new Map(); const logs = [];
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.method === "Log.entryAdded") logs.push(m.params.entry);
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
};
const send = (method, params = {}, sessionId) => new Promise((res, rej) => {
  const i = ++id; pend.set(i, (m) => (m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result)));
  ws.send(JSON.stringify({ id: i, method, params, sessionId }));
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const { targetId } = await send("Target.createTarget", { url: "about:blank" });
const { sessionId: S } = await send("Target.attachToTarget", { targetId, flatten: true });
await send("Page.enable", {}, S);
await send("Runtime.enable", {}, S);
await send("Log.enable", {}, S);

const ev = async (expr) => {
  const r = await send("Runtime.evaluate",
    { expression: expr, returnByValue: true, awaitPromise: true }, S);
  if (r.exceptionDetails)
    return { __err: r.exceptionDetails.exception?.description?.slice(0, 300) };
  return r.result?.value;
};

let fail = 0, pass = 0;
const check = (name, ok, detail) => {
  if (ok) { pass++; console.log(`  ok   ${name}${detail ? "  — " + detail : ""}`); }
  else { fail++; console.log(`  FAIL ${name}${detail ? "  — " + detail : ""}`); }
};

for (const page of PAGES) {
  const label = page.split("/").pop();
  console.log(`\n${"=".repeat(70)}\n${label}`);
  logs.length = 0;
  await send("Emulation.clearDeviceMetricsOverride", {}, S);
  await send("Page.navigate", { url: page }, S);
  await sleep(2500);

  /* 1. 錨定配對 */
  const pair = await ev(`(() => {
    const prod = new Set(), cons = [];
    for (const el of document.querySelectorAll("*")) {
      const cs = getComputedStyle(el);
      const an = cs.getPropertyValue("anchor-name");
      const pa = cs.getPropertyValue("position-anchor");
      if (an && an !== "none") prod.add(an);
      if (pa && !["auto","implicit","normal",""].includes(pa))
        cons.push({ anchor: pa, area: cs.getPropertyValue("position-area"),
                    id: el.id || null, pos: cs.position });
    }
    return { producers: [...prod], consumers: cons,
             orphans: cons.filter(c => !prod.has(c.anchor)).map(c => c.anchor) };
  })()`);
  check("錨點 producers > 0", pair.producers?.length > 0, `${pair.producers?.length} 個`);
  check("錨點 consumers > 0", pair.consumers?.length > 0, `${pair.consumers?.length} 個`);
  check("🔴 沒有孤兒錨點（只寫一半）", (pair.orphans || []).length === 0,
        pair.orphans?.length ? JSON.stringify(pair.orphans) : "orphan 0");

  /* 2. 🔴 核心主張：追隨 */
  const follow = await ev(`(async () => {
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const out = [];
    for (const p of document.querySelectorAll("[popover]")) {
      const an = getComputedStyle(p).getPropertyValue("position-anchor");
      let ae = null;
      for (const e of document.querySelectorAll("*"))
        if (getComputedStyle(e).getPropertyValue("anchor-name") === an) { ae = e; break; }
      if (!ae) { out.push({ id: p.id, skip: "找不到錨點" }); continue; }
      window.scrollTo(0, 0); await sleep(150);
      try { p.showPopover(); } catch (e) { out.push({ id: p.id, err: String(e).slice(0,60) }); continue; }
      await sleep(300);
      const r1 = p.getBoundingClientRect(), a1 = ae.getBoundingClientRect();
      const visible1 = r1.width > 0 && r1.height > 0;
      window.scrollBy(0, 120); await sleep(350);
      const r2 = p.getBoundingClientRect(), a2 = ae.getBoundingClientRect();
      const dP = [Math.round(r2.x-r1.x), Math.round(r2.y-r1.y)];
      const dA = [Math.round(a2.x-a1.x), Math.round(a2.y-a1.y)];
      out.push({ id: p.id, visible: visible1,
                 size: [Math.round(r1.width), Math.round(r1.height)],
                 popMoved: dP, anchorMoved: dA,
                 follows: dP[0]===dA[0] && dP[1]===dA[1],
                 area: getComputedStyle(p).getPropertyValue("position-area") });
      try { p.hidePopover(); } catch {}
      await sleep(100);
    }
    window.scrollTo(0,0);
    return out;
  })()`);
  const usable = (follow || []).filter(f => !f.skip && !f.err);
  check("浮層全部打得開且有尺寸", usable.length > 0 && usable.every(f => f.visible),
        `${usable.length} 個浮層`);
  check("🔴 全部跟著錨點走（位移相等）", usable.length > 0 && usable.every(f => f.follows),
        usable.map(f => `${f.id}:${f.follows ? "✓" : "✗ " + JSON.stringify([f.popMoved, f.anchorMoved])}`).join(" "));
  const areas = [...new Set(usable.map(f => f.area))];
  check("position-area 有多種值（兩軸真的在組合）", areas.length >= 2,
        areas.join(" | "));

  /* 3. 🔴 退路：我加的 @position-try 必須被認到 */
  const tryOk = await ev(`(() => {
    const o = [];
    for (const el of document.querySelectorAll("[popover]")) {
      const f = getComputedStyle(el).getPropertyValue("position-try-fallbacks");
      if (f && f !== "none" && f !== "") o.push({ id: el.id, fallbacks: f });
    }
    let named = 0;
    for (const s of document.styleSheets) {
      try { for (const r of s.cssRules) if ((r.cssText||"").includes("@position-try")) named++; }
      catch {}
    }
    return { withFallbacks: o.length, sample: o[0] || null, namedAtRules: named };
  })()`);
  check("🔴 退路生效（computed 讀到 fallbacks）", tryOk.withFallbacks > 0,
        `${tryOk.withFallbacks} 個浮層有退路；sample=${tryOk.sample?.fallbacks?.slice(0,70)}`);

  /* 4. 擠壓測試：窄視窗下浮層不可溢出視窗
     🔴 2026-10-03 修正：初版這裡先 scrollTo(0,0) 再量，於是對那些
        錨點在頁面深處（y=1644）的浮層，量到的是「浮層正確地跟著
        畫面外的錨點」—— ovp 報 1136px 溢出，而 1514+122-500 剛好 1136。
        **那是測試量錯目標，不是 CSS 有問題。**
        正解：先把錨點捲進視野，再量 —— 退路只在「錨點可見但空間不足」
        時才該介入。 */
  await send("Emulation.setDeviceMetricsOverride",
    { width: 390, height: 500, deviceScaleFactor: 1, mobile: false }, S);
  await sleep(700);
  const squeeze = await ev(`(async () => {
    const sleep = ms => new Promise(r=>setTimeout(r,ms));
    const out = [];
    for (const p of document.querySelectorAll("[popover]")) {
      const an = getComputedStyle(p).getPropertyValue("position-anchor");
      let ae=null; for (const e of document.querySelectorAll("*"))
        if (getComputedStyle(e).getPropertyValue("anchor-name")===an){ae=e;break;}
      if (!ae) continue;
      /* 🔴 先把錨點捲到視野正中，再開浮層 */
      ae.scrollIntoView({ block: "center", inline: "center" });
      await sleep(250);
      const ar = ae.getBoundingClientRect();
      const anchorVisible = ar.top >= 0 && ar.bottom <= innerHeight
                         && ar.left >= 0 && ar.right <= innerWidth;
      try { p.showPopover(); } catch { continue; }
      await sleep(350);
      const r = p.getBoundingClientRect();
      out.push({ id: p.id, anchorVisible,
        anchorRect: [Math.round(ar.x),Math.round(ar.y)],
        popRect: [Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)],
        overRight: Math.round(r.right - innerWidth),
        overBottom: Math.round(r.bottom - innerHeight),
        overLeft: Math.round(-r.left), overTop: Math.round(-r.top) });
      try { p.hidePopover(); } catch {}
      await sleep(80);
    }
    return out;
  })()`);
  /* 只對「錨點真的可見」的那些浮層斷言 —— 錨點在畫面外時
     浮層跟著出去是正確行為，不是溢出。 */
  const squeezeRelevant = (squeeze || []).filter(s => s.anchorVisible);
  const worst = squeezeRelevant.reduce((m, s) =>
    Math.max(m, s.overRight, s.overBottom, s.overLeft, s.overTop), -1e9);
  check("390x500 擠壓後浮層不溢出視窗（錨點可見者）",
        squeezeRelevant.length > 0 && worst <= 2,
        `最大溢出 ${worst}px（${squeezeRelevant.length}/${(squeeze||[]).length} 個錨點可見）` +
        (worst > 2 ? " 超出者: " + squeezeRelevant
          .filter(s => Math.max(s.overRight,s.overBottom,s.overLeft,s.overTop) > 2)
          .map(s => `${s.id}${JSON.stringify(s.popRect)}`).join(" ") : ""));
  await send("Emulation.clearDeviceMetricsOverride", {}, S);
  await sleep(500);

  /* 5. details 路徑 */
  const det = await ev(`(async () => {
    const sleep = ms => new Promise(r=>setTimeout(r,ms));
    const d = document.querySelector("details.af-dropdown");
    if (!d) return { skip: "本頁沒有 details" };
    const c = d.querySelector(".af-dropdown-content");
    const before = getComputedStyle(c).display;
    d.open = true; await sleep(350);
    const after = getComputedStyle(c).display;
    const rect = c.getBoundingClientRect();
    d.open = false;
    return { before, after, opened: after !== "none",
             size: [Math.round(rect.width), Math.round(rect.height)] };
  })()`);
  if (det?.skip) console.log(`  --   details 路徑：${det.skip}`);
  else check("details 路徑打得開", det?.opened === true,
             `display ${det?.before} → ${det?.after}，尺寸 ${JSON.stringify(det?.size)}`);

  /* 6. 雙主題 */
  const theme = await ev(`(async () => {
    const sleep = ms=>new Promise(r=>setTimeout(r,ms));
    const g = () => {
      const cs = getComputedStyle(document.documentElement);
      const b = getComputedStyle(document.body);
      return { scheme: cs.colorScheme, base100: cs.getPropertyValue("--af-base-100").trim(),
               bodyBg: b.backgroundColor, bodyColor: b.color };
    };
    const a = g();
    document.documentElement.setAttribute("data-theme","dark");
    await sleep(350);
    const b = g();
    document.documentElement.setAttribute("data-theme","light");
    return { light: a, dark: b,
             changed: Object.keys(a).filter(k => a[k] !== b[k]) };
  })()`);
  check("🔴 雙主題切換後 computed 真的變", (theme?.changed || []).length >= 3,
        `變了 ${theme?.changed?.length} 個欄位: ${theme?.changed?.join(",")}`);

  /* 7. 字型
     🔴 判準不可用 `document.fonts.check()` —— 負向控制植入 6
        （把 @font-face 整段刪掉）時它**仍然回 true**，
        因為 check() 問的是「這個請求能不能被滿足」，
        而系統字型可以滿足它。那等於字型 404 了測試還全綠。
     正解：要求 document.fonts 裡真的有一個 family 為 Outfit
        且 status === "loaded" 的 FontFace，**並且**量 h1 的實際
        算繪寬度與系統字 fallback 不同（雙重保險）。 */
  const font = await ev(`(async () => {
    await document.fonts.ready;
    const faces = [...document.fonts].map(f => ({ family: f.family, status: f.status }));
    const outfitFace = faces.find(f => /Outfit/i.test(f.family) && f.status === "loaded");

    /* 算繪寬度比對：同一段字分別用 Outfit 與明確的系統字量寬度。
       字型沒載到時兩者會相等（因為 Outfit 退回系統字）。 */
    const probe = (family) => {
      const s = document.createElement("span");
      s.textContent = "Anchor Follow 錨定浮層 0123456789";
      s.style.cssText = "position:absolute;visibility:hidden;white-space:nowrap;" +
                        "font-size:48px;font-weight:700;font-family:" + family;
      document.body.appendChild(s);
      const w = s.getBoundingClientRect().width;
      s.remove();
      return Math.round(w * 100) / 100;
    };
    const wOutfit = probe('Outfit, "__none__"');
    const wSystem = probe('"__none__", ui-sans-serif, system-ui');

    const h1 = document.querySelector("h1");
    return { faces, outfitLoaded: !!outfitFace,
             wOutfit, wSystem, widthsDiffer: wOutfit !== wSystem,
             h1Family: h1 ? getComputedStyle(h1).fontFamily.slice(0, 40) : null };
  })()`);
  check("🔴 Outfit webfont 真的載到且真的在算繪",
        font?.outfitLoaded === true && font?.widthsDiffer === true,
        `FontFace=${font?.outfitLoaded}；寬度 Outfit ${font?.wOutfit} vs 系統 ${font?.wSystem}` +
        `（不同=${font?.widthsDiffer}）；已載 ${JSON.stringify(font?.faces)}`);

  /* 8. CSS 解析錯誤 */
  const cssErr = logs.filter(l =>
    l.source === "other" || /css|style|parse/i.test(l.text || ""));
  check("沒有 CSS 解析/載入錯誤", cssErr.length === 0,
        cssErr.length ? cssErr.slice(0,4).map(e => e.text?.slice(0,110)).join(" | ") : "0 條");

  /* 9. 所有 token 都解析得出來（var() 沒有拼錯名字） */
  const tok = await ev(`(() => {
    const cs = getComputedStyle(document.documentElement);
    const want = ["--af-base-100","--af-base-200","--af-base-300","--af-base-content",
      "--af-primary","--af-primary-content","--af-border","--af-overlay-bg",
      "--af-radius-selector","--af-radius-field","--af-radius-box","--af-radius-pill",
      "--af-space-s","--af-space-m","--af-space-l","--af-overlay-gap",
      "--af-font-display","--af-font-sans","--af-font-mono",
      "--af-text-sm","--af-weight-button","--af-ease","--af-dur",
      "--af-overlay-scale-closed","--af-overlay-w-md"];
    const missing = want.filter(k => !cs.getPropertyValue(k).trim());
    return { total: want.length, missing };
  })()`);
  check("所有 token 都有值（var 名字沒拼錯）", (tok?.missing || []).length === 0,
        tok?.missing?.length ? "缺: " + tok.missing.join(",") : `${tok?.total} 個全有值`);
}

console.log(`\n${"=".repeat(70)}`);
console.log(`結果：${pass} 通過 / ${fail} 失敗`);
ws.close();
process.exit(fail > 0 ? 1 : 0);
