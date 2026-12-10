// 讀 lemonde capture 的變數值（每個變數列出所有相異宣告）
const fs = require("fs");
const css = fs.readFileSync("captures/lemonde/styles.css", "utf8");
const names = process.argv.slice(2);
for (const v of names) {
  const rx = new RegExp("--" + v + "\\s*:\\s*([^;}]+)", "g");
  const vals = {};
  for (const m of css.matchAll(rx)) vals[m[1].trim()] = (vals[m[1].trim()] || 0) + 1;
  console.log(v.padEnd(36), JSON.stringify(vals).slice(0, 240));
}
const html = [...css.matchAll(/(^|[},])\s*html\s*\{([^}]*)\}/g)].map(m => m[2]).filter(b => /font-size/.test(b));
console.log("html font-size rules:", html.map(b => b.trim().slice(0, 120)));
const dark = {};
for (const m of css.matchAll(/([^{}]*data-color-mode[^{}]*)\{/g)) { const s = m[1].trim().slice(0, 70); dark[s] = (dark[s] || 0) + 1; }
console.log("dark selectors:", JSON.stringify(dark).slice(0, 600));
