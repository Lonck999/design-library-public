#!/usr/bin/env node
/* 把 matcha.css 裡「表單狀態」相關的規則原文抓出來，供寫 DESIGN.md 引用
 * （壓縮過的 CSS 沒有換行，必須用大括號配對切規則，不能用 split） */
import { readFileSync } from "node:fs";
const css = readFileSync("/tmp/matcha.css", "utf8");

/* 切出頂層規則（忽略 at-rule 巢狀內層，只要能定位選擇器就夠） */
function rules(src) {
  const out = [];
  let i = 0, sel = "";
  while (i < src.length) {
    const c = src[i];
    if (c === "{") {
      let d = 1, j = i + 1;
      while (j < src.length && d > 0) {
        if (src[j] === "{") d++;
        else if (src[j] === "}") d--;
        j++;
      }
      out.push([sel.trim(), src.slice(i + 1, j - 1)]);
      sel = "";
      i = j;
      continue;
    }
    if (c === "}") { sel = ""; i++; continue; }
    sel += c;
    i++;
  }
  return out;
}

const PATTERNS = [
  /:user-(in)?valid/,
  /:has\(/,
  /::file-selector-button/,
  /^(meter|progress)|[\s,](meter|progress)[\s,{]/,
  /::-webkit-meter|::-moz-meter|:-moz-meter/,
  /::-webkit-progress|::-moz-progress/,
  /:checked|:indeterminate/,
  /accent-color/,
  /^label|[\s,]label[\s,:{]/,
  /^fieldset|legend/,
  /^output|[\s,]output[\s,{]/,
  /:disabled/,
];

const all = [];
for (const [sel, body] of rules(css)) {
  if (!sel || sel.startsWith("@")) continue;
  const hay = sel + "{" + body + "}";
  if (PATTERNS.some((p) => p.test(sel) || (p.source.includes("accent-color") && p.test(body))))
    all.push(`${sel} {${body}}`);
}
console.log(`=== 命中 ${all.length} 條 ===`);
for (const r of all) console.log(r.length > 420 ? r.slice(0, 420) + " …" : r);
