#!/usr/bin/env node
/* 2026-10-30 tally-strip bundle 主張驗證（不是原站）
 *  ① 段在整條上的長度 = 軌道 × value / total（兩層百分比相乘回到同一比例），誤差 ≤1px
 *  ② 段首尾相接：seg[i].left = seg[i-1].right（起點交給 flex，不寫 offset）
 *  ③ HTML 裡沒有任何 --offset／left／width 行內值（資料只剩 --value／--part／--total）
 *  ④ 縫不佔幾何：有縫與沒縫時段寬相同（把 --ts-seam 設 0 再量）
 *  ⑤ 段內數值字：顯示的那些不溢出段（scrollWidth ≤ clientWidth），對比 ≥4.5（實算 computed 色）
 *  ⑥ 刻度位置 = 軌道 × tick / total
 *  ⑦ 換資料（survey 的 #swap）後：長度跟著新值、DOM 節點數不變、仍首尾相接
 *  ⑧ 情緒分組：選 sentiment radio 後細條高度 = 段高
 *  ⑨ 每段有可讀文字（.ts-seg__name 或值）—— 原站 96 段 0 段有文字（只有 svg aria-label）
 *  ⑩ 無水平溢出（documentElement.scrollWidth ≤ 視窗寬）
 *  每頁 × 1280／768／390
 * 🔴 G-195：每條全稱斷言旁印「量到幾個」，<N 判紅
 * 🔴 G-197 ③：% 的參照物 —— ts-seg 的 % 參照 .ts-group__segs（= 組寬），組的 % 參照 .ts-strip
 */
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { CDP, sleep } from "./_pc-cdp-2026-10-29.mjs";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const B = process.env.BUNDLE_DIR || join(ROOT, "bundles/tally-strip");

const M = `(() => {
  const L = (c) => { const m = c.match(/[\\d.]+/g).map(Number); const f = (x) => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(m[0]) + 0.7152 * f(m[1]) + 0.0722 * f(m[2]); };
  const cr = (a, b) => { const x = L(a), y = L(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const out = { strips: 0, segs: [], joints: [], ticks: [], vals: [], named: 0, nSegs: 0, inlineBad: [], overflowX: document.documentElement.scrollWidth - innerWidth };
  for (const el of document.querySelectorAll("[style]")) { const s = el.getAttribute("style"); if (/--offset|(^|;)\\s*(left|width|inline-size)\\s*:/.test(s)) out.inlineBad.push(s.slice(0, 60)); }
  for (const strip of document.querySelectorAll(".ts-strip")) {
    out.strips++;
    const total = parseFloat(getComputedStyle(strip).getPropertyValue("--total"));
    const sr = strip.getBoundingClientRect();
    const segs = [...strip.querySelectorAll(".ts-seg")];
    let prev = null;
    for (const s of segs) {
      out.nSegs++;
      const v = parseFloat(s.style.getPropertyValue("--value"));
      const r = s.getBoundingClientRect();
      out.segs.push({ v, total, got: +r.width.toFixed(2), want: +(sr.width * v / total).toFixed(2) });
      if (prev) out.joints.push(+(r.left - prev.right).toFixed(2));
      prev = r;
      const name = s.querySelector(".ts-seg__name")?.textContent.trim();
      if (name) out.named++;
      const val = s.querySelector(".ts-seg__val");
      const vcs = getComputedStyle(val);
      if (vcs.clipPath === "none") {
        const fill = vcs.backgroundColor;   /* 字自己帶的底（必須等於段的 ::before 填色，見 ⑤c） */
        if (getComputedStyle(s, "::before").backgroundColor !== fill && !document.querySelector('input[value="sentiment"]:checked')) out.fillMismatch = (out.fillMismatch || 0) + 1;
        out.vals.push({ ok: val.scrollWidth <= Math.ceil(r.width) + 0.5, sw: val.scrollWidth, w: Math.round(r.width), c: +cr(vcs.color, fill).toFixed(2), color: vcs.color, fill });
      }
    }
  }
  const track = document.querySelector(".ts-axis__track");
  if (track) {
    const tr = track.getBoundingClientRect();
    const strip = document.querySelector(".ts-strip");
    const total = parseFloat(getComputedStyle(strip).getPropertyValue("--total"));
    for (const g of document.querySelectorAll(".ts-gridlines > i")) {
      const t = parseFloat(g.style.getPropertyValue("--tick"));
      out.ticks.push(+(g.getBoundingClientRect().left - tr.left - tr.width * t / total).toFixed(2));
    }
  }
  return out;
})()`;

const cdp = new CDP();
let fail = 0, pass = 0;
const ok = (c, m) => { console.log((c ? "  ✓ " : "  ✗ ") + m); c ? pass++ : fail++; };
try {
  await cdp.launch(); await cdp.newPage();
  await cdp.s("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "dark" }, { name: "prefers-reduced-motion", value: "reduce" }] });
  for (const ex of ["features", "survey"]) for (const w of [1280, 768, 390]) {
    console.log(`\n【${ex} @${w}】`);
    await cdp.s("Emulation.setDeviceMetricsOverride", { width: w, height: 900, deviceScaleFactor: 1, mobile: false });
    await cdp.s("Page.navigate", { url: `file://${join(B, `examples/${ex}.html`)}` });
    await sleep(900);
    const m = await cdp.evaluate(M);
    const minSegs = ex === "features" ? 80 : 20;
    ok(m.nSegs >= minSegs, `段數 ${m.nSegs}（門檻 ≥${minSegs}）、長條 ${m.strips} 條`);
    const bad = m.segs.filter((s) => Math.abs(s.got - s.want) > 1);
    ok(bad.length === 0, `① 段長 = 軌道 × value/total：偏差 >1px ${bad.length}/${m.segs.length}` + (bad.length ? " 例 " + JSON.stringify(bad.slice(0, 2)) : ""));
    const gaps = m.joints.filter((j) => Math.abs(j) > 0.5);
    ok(m.joints.length > 0 && gaps.length === 0, `② 首尾相接：${m.joints.length} 個接點，離縫 >0.5px ${gaps.length}`);
    ok(m.inlineBad.length === 0, `③ 行內沒有 --offset／left／width：${m.inlineBad.length}` + (m.inlineBad.length ? " 例 " + m.inlineBad[0] : ""));
    ok(m.vals.length >= 5 && m.vals.every((v) => v.ok), `⑤a 顯示的數值字不溢出段：${m.vals.filter((v) => v.ok).length}/${m.vals.length}` + (m.vals.find((v) => !v.ok) ? " 例 " + JSON.stringify(m.vals.find((v) => !v.ok)) : ""));
    const lowC = m.vals.filter((v) => v.c < 4.5);
    ok(m.vals.length > 0 && lowC.length === 0, `⑤b 數值字對段色 ≥4.5：最低 ${Math.min(...m.vals.map((v) => v.c))}，不足 ${lowC.length}` + (lowC.length ? " 例 " + JSON.stringify(lowC[0]) : ""));
    ok(!m.fillMismatch, `⑤c 字底色 = 段填色：不符 ${m.fillMismatch || 0}`);
    ok(m.ticks.length >= 6 && m.ticks.every((t) => Math.abs(t) <= 1), `⑥ 格線位置 = 軌道 × tick/total：${m.ticks.length} 條，最大偏差 ${Math.max(...m.ticks.map(Math.abs))}px`);
    ok(m.named === m.nSegs, `⑨ 每段有可讀名稱：${m.named}/${m.nSegs}`);
    ok(m.overflowX <= 0, `⑩ 無水平溢出：scrollWidth − 視窗 = ${m.overflowX}`);
    /* ④ 縫不佔幾何 */
    const before = m.segs.map((s) => s.got);
    await cdp.evaluate(`document.documentElement.style.setProperty("--ts-seam","0px"); document.documentElement.style.setProperty("--ts-seam-group","0px"); 1`);
    await sleep(100);
    const m0 = await cdp.evaluate(M);
    const diff = m0.segs.filter((s, i) => Math.abs(s.got - before[i]) > 0.1).length;
    ok(diff === 0, `④ 縫設 0 後段寬不變：變動 ${diff}/${before.length}`);
    await cdp.evaluate(`document.documentElement.style.removeProperty("--ts-seam"); document.documentElement.style.removeProperty("--ts-seam-group"); 1`);
    /* ⑧ 情緒分組 */
    await cdp.evaluate(`document.querySelector('input[value="sentiment"]').click(); 1`);
    const ms = await cdp.evaluate(M);
    const sent = await cdp.evaluate(`(() => { const s = document.querySelector(".ts-seg"); const a = parseFloat(getComputedStyle(s, "::after").height), cell = parseFloat(getComputedStyle(s).height); document.querySelector('input[value="experience"]').click(); const a2 = parseFloat(getComputedStyle(s, "::after").height); return { a, cell, a2 }; })()`);
    ok(Math.abs(sent.a - sent.cell) < 0.5 && sent.a2 < sent.cell / 3, `⑧ 情緒分組：細條 ${sent.a2}px → ${sent.a}px（段高 ${sent.cell}px），切回 ${sent.a2}px`);
    const lowS = ms.vals.filter((v) => v.c < 4.5);
    ok(ms.vals.length >= 5 && lowS.length === 0, `⑧b 情緒分組下數值字對段色 ≥4.5：${ms.vals.length} 個，最低 ${Math.min(...ms.vals.map((v) => v.c))}` + (lowS.length ? " 例 " + JSON.stringify(lowS[0]) : ""));
    /* ⑦ 換資料 */
    if (ex === "survey") {
      const n0 = await cdp.evaluate(`document.querySelectorAll("*").length`);
      await cdp.evaluate(`document.getElementById("swap").click(); 1`);
      await sleep(200);
      const m2 = await cdp.evaluate(M);
      const n1 = await cdp.evaluate(`document.querySelectorAll("*").length`);
      const changed = m2.segs.filter((s, i) => Math.abs(s.got - m.segs[i].got) > 1).length;
      const bad2 = m2.segs.filter((s) => Math.abs(s.got - s.want) > 1).length;
      ok(changed >= 10 && bad2 === 0 && n1 === n0 && m2.joints.every((j) => Math.abs(j) <= 0.5),
        `⑦ 換資料：${changed} 段長度改變、偏差 ${bad2}、DOM 節點 ${n0}→${n1}、接點離縫 ${m2.joints.filter((j) => Math.abs(j) > 0.5).length}`);
    }
  }
} finally { cdp.close(); }
console.log(`\n${fail ? "✗ " + fail + " 條失敗、" : "✓ "}${pass} 條通過`);
process.exit(fail ? 1 : 0);
