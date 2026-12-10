#!/usr/bin/env node
/* 2026-10-30 stateofcss（value-drawn 第 2 份）原站實測：2024.stateofcss.com/en-US/features/
 *
 * 要驗的主張（原站，不是 bundle）：
 *   ① 每段長度 = 軌道 × --width/100、起點 = 軌道 × --offset/100（誤差 ≤ 1.5px）
 *   ② 堆疊：同一列各段 offset 首尾相接（offset[i] ≈ offset[i-1] + width[i-1]），且總和 ≈ 100
 *      —— 起點由上游給（HTML 行內），CSS 不累加
 *   ③ 軸刻度／格線位置 = 軌道 × --xOffset
 *   ④ 負向控制：拿掉行內 --width 後長度種類崩掉
 *   ⑤ 記錄（不判紅）：每段有沒有可讀文字、有沒有 role/aria
 *
 * 🔴 G-195：「全部 ±1.5px」旁邊一定印「量到幾段」，<10 = 紅
 * 🔴 G-197 ③：% 的參照物是 offsetParent（position:absolute 的包含塊），不是 tr／row
 * 用法：node scripts/_sc-origin-2026-10-30.mjs
 */
import { CDP, sleep } from "./_pc-cdp-2026-10-29.mjs";

const URL_ = "https://api.example.com/en-US/features/";
const MEASURE = `(() => {
  const out = { segs: [], rows: [], ticks: [], sample: null };
  const cells = [...document.querySelectorAll(".multiexp-cell, .horizontal-chart-cell")];
  for (const el of cells) {
    const w = parseFloat(el.style.getPropertyValue("--width"));
    const o = parseFloat(el.style.getPropertyValue("--offset"));
    const cs = getComputedStyle(el);
    const cb = el.offsetParent; if (!cb) continue;
    const cbR = cb.getBoundingClientRect(), r = el.getBoundingClientRect();
    const cbs = getComputedStyle(cb);
    const track = cb.clientWidth - parseFloat(cbs.paddingLeft) - parseFloat(cbs.paddingRight);
    const left0 = cbR.left + cb.clientLeft + parseFloat(cbs.paddingLeft);
    out.segs.push({ cls: el.className.split(" ").pop(), w, o, track: +track.toFixed(1),
      gotW: +r.width.toFixed(1), wantW: isFinite(w) ? +(track * w / 100).toFixed(1) : null,
      gotL: +(r.left - left0).toFixed(1), wantL: isFinite(o) ? +(track * o / 100).toFixed(1) : null,
      pos: cs.position, text: el.textContent.trim().slice(0, 30), role: el.getAttribute("role"),
      aria: el.getAttribute("aria-label") || el.getAttribute("aria-describedby") || null,
      pctVar: el.style.getPropertyValue("--percentageValue").trim() || null });
    if (!out.sample) out.sample = { style: el.getAttribute("style").slice(0, 300), width: cs.width, left: cs.left, bg: cs.backgroundImage.slice(0, 160), bgc: cs.backgroundColor, h: cs.height };
  }
  for (const row of document.querySelectorAll(".multiexp-cells")) {
    const s = [...row.querySelectorAll(":scope > .multiexp-cell")].map(e => [parseFloat(e.style.getPropertyValue("--offset")), parseFloat(e.style.getPropertyValue("--width"))]);
    out.rows.push(s);
  }
  for (const t of document.querySelectorAll(".chart-axis-tick, .chart-row-gridlines-item")) {
    const x = t.style.getPropertyValue("--xOffset").trim(); if (!x) continue;
    const cb = t.offsetParent; if (!cb) continue;
    const cbR = cb.getBoundingClientRect(), r = t.getBoundingClientRect();
    out.ticks.push({ x: parseFloat(x), got: +(r.left - cbR.left - cb.clientLeft).toFixed(1), want: +(cb.clientWidth * parseFloat(x) / 100).toFixed(1), cls: t.className });
  }
  return out;
})()`;

const cdp = new CDP();
let fail = 0;
const ok = (c, m) => { console.log((c ? "  ✓ " : "  ✗ ") + m); if (!c) fail++; };
try {
  await cdp.launch();
  await cdp.newPage();
  await cdp.s("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await cdp.s("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "light" }] });
  await cdp.s("Page.navigate", { url: URL_ });
  await sleep(6000);
  const m = await cdp.evaluate(MEASURE);
  console.log("樣本：", JSON.stringify(m.sample));
  const segs = m.segs.filter((s) => s.wantW !== null && s.track > 50);
  ok(segs.length >= 10, `可量段數 ${segs.length}（門檻 ≥10，G-195）；全部候選 ${m.segs.length}`);
  const badW = segs.filter((s) => Math.abs(s.gotW - s.wantW) > 1.5);
  ok(badW.length === 0, `長度 = 軌道 × --width/100：偏差 >1.5px ${badW.length}/${segs.length}` + (badW.length ? "  例 " + JSON.stringify(badW.slice(0, 3)) : ""));
  const badL = segs.filter((s) => s.wantL !== null && Math.abs(s.gotL - s.wantL) > 1.5);
  ok(badL.length === 0, `起點 = 軌道 × --offset/100：偏差 >1.5px ${badL.length}/${segs.length}` + (badL.length ? "  例 " + JSON.stringify(badL.slice(0, 3)) : ""));
  console.log("    例：", JSON.stringify(segs.slice(0, 3)));
  /* ② 堆疊首尾相接 */
  const rows = m.rows.filter((r) => r.length >= 2);
  /* 🔴 第一版斷言「首尾相接」✗ 20 處 —— 實查 HTML：上游 JS 把間隙也算進 offset 了：
     段內縫 ≈0.3、組間縫 ≈2（三組：經驗 × 情緒），--width 也已乘上縮放（--percentageValue 34.83 → --width 33）。
     ⇒ 改驗「不重疊、間隙只有兩種」，並把「間隙寫在資料裡」記成原站特徵（bundle 偏離：間隙交給 CSS） */
  let overlap = 0, sums = [];
  const gapVals = [];
  for (const r of rows) {
    for (let i = 1; i < r.length; i++) { const g = r[i][0] - (r[i - 1][0] + r[i - 1][1]); gapVals.push(+g.toFixed(1)); if (g < -0.05) overlap++; }
    sums.push(+r.reduce((a, [, w]) => a + w, 0).toFixed(2));
  }
  const small = gapVals.filter((g) => g <= 0.5).length, big = gapVals.filter((g) => g >= 1.5 && g <= 2.5).length;
  ok(rows.length >= 5, `堆疊列 ${rows.length} 列（每列 ≥2 段）`);
  ok(overlap === 0, `相鄰段不重疊：重疊 ${overlap} 處`);
  ok(small + big === gapVals.length, `間隙只有兩種（段內 ≤0.5：${small}、組間 1.5～2.5：${big}、其他 ${gapVals.length - small - big}）—— 間隙由上游寫進 --offset`);
  console.log("    每列寬度總和：", JSON.stringify(sums.slice(0, 12)), " 段數：", JSON.stringify(rows.slice(0, 3).map((r) => r.length)));
  /* ③ 刻度 */
  const badT = m.ticks.filter((t) => Math.abs(t.got - t.want) > 1.5);
  ok(m.ticks.length >= 6, `帶 --xOffset 的刻度／格線 ${m.ticks.length} 個`);
  ok(badT.length === 0, `刻度位置 = 包含塊 × --xOffset：偏差 ${badT.length}` + (badT.length ? "  例 " + JSON.stringify(badT.slice(0, 3)) : ""));
  /* ⑤ 記錄 */
  const noText = segs.filter((s) => !s.text).length;
  console.log(`  · 記錄：${segs.length} 段裡 ${noText} 段沒有文字、role 有值 ${segs.filter((s) => s.role).length}、aria 有值 ${segs.filter((s) => s.aria).length}；position ${[...new Set(segs.map((s) => s.pos))].join("/")}`);
  console.log(`  · 記錄：--percentageValue 有值 ${m.segs.filter((s) => s.pctVar).length} 段（是否被 CSS 讀取見 styles 掃描）`);
  /* ④ 負向控制 */
  const kinds = new Set(segs.map((s) => Math.round(s.gotW))).size;
  await cdp.evaluate(`(() => { for (const e of document.querySelectorAll(".multiexp-cell, .horizontal-chart-cell")) e.style.removeProperty("--width"); return 1; })()`);
  await sleep(500);
  const after = await cdp.evaluate(`[...document.querySelectorAll(".multiexp-cell, .horizontal-chart-cell")].map(e => Math.round(e.getBoundingClientRect().width))`);
  const kinds2 = new Set(after).size;
  ok(kinds > 5, `負向前提：拿掉前 ${kinds} 種長度`);
  ok(kinds2 < kinds / 3, `負向控制：拿掉行內 --width 後 ${kinds2} 種（${after.length} 段；值 ${JSON.stringify([...new Set(after)].slice(0, 5))}）`);
} finally { cdp.close(); }
console.log(`\n${fail ? "✗ " + fail + " 條失敗" : "✓ 全部通過"}`);
process.exit(fail ? 1 : 0);
