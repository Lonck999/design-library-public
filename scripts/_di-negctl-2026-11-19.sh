#!/usr/bin/env bash
# _di-negctl-2026-11-19.sh — dash-inline 主張腳本的負向控制（外殼從 _ss-negctl-2026-11-18.sh 複製）
# 每個植入：複製 bundle 到 /tmp/_tmp-dineg-<名>/（不寫進 repo）→ 改一處（目標字串必須恰好出現 1 次，G-208③）→ 重產例頁（G-215④）
#   → 跑 _di-claims → 讀最後一行 ASCII `REDS=,C1,C5,`（G-208①：不用 sed／grep 處理全形序號）→ 必須含預期那條 → 刪副本
# 主張腳本 rc=2 或沒印 REDS 行 ⇒ 判失敗，不當「沒紅」（G-204②）。最後 baseline（未改）必須全綠。
# 用法：python3 ~/.hermes/scripts/code_freeze_guard.py --watch bundles/dash-inline --watch scripts -- bash scripts/_di-negctl-2026-11-19.sh
set -u
cd "$(dirname "$0")/.."
SRC=bundles/dash-inline
pass=0; fail=0
plant() { # $1 名稱  $2 預期紅的主張（如 C5）  $3 檔案（相對 bundle） $4 舊字串  $5 新字串
  local name=$1 want=$2 file=$3 old=$4 new=$5
  local dst=/tmp/_tmp-dineg-${name}
  rm -rf "$dst"; cp -R "$SRC" "$dst"
  local n
  n=$(OLD="$old" NEW="$new" F="$dst/$file" python3 -c 'import os;p=os.environ["F"];s=open(p).read();o=os.environ["OLD"];c=s.count(o);
if c==1: open(p,"w").write(s.replace(o,os.environ["NEW"]))
print(c)')
  if [ "$n" != "1" ]; then echo "🔴 ${name}：目標字串出現 ${n} 次（必須恰好 1 次），沒植入"; fail=$((fail+1)); rm -rf "$dst"; return; fi
  node scripts/_di-kit-2026-11-19.mjs "$dst" >/dev/null || { echo "🔴 ${name}：重產例頁失敗"; fail=$((fail+1)); rm -rf "$dst"; return; }
  local out rc; out=$(node scripts/_di-claims-2026-11-19.mjs "$dst" 2>&1); rc=$?
  local reds; reds=$(echo "$out" | grep '^REDS=' | tail -1)
  if [ -z "$reds" ] || [ "$rc" -eq 2 ]; then echo "🔴 ${name}：主張腳本沒正常結束（rc=${rc}）"; echo "$out" | tail -5 | sed 's/^/     /'; fail=$((fail+1)); rm -rf "$dst"; return; fi
  if [[ "$reds" == *",${want},"* ]]; then echo "✅ ${name} → ${want} 紅　｜${reds}"; pass=$((pass+1));
  else echo "🔴 ${name}：預期 ${want} 紅，實際 ${reds}"; echo "$out" | grep -E "^[✓✗] ${want} " | cut -c1-240 | sed 's/^/     /'; fail=$((fail+1)); fi
  rm -rf "$dst"
}
plant solid      C5  tokens/underline.css '--di-ul-style:         dashed;' '--di-ul-style:         solid;'
plant solidc1    C1  tokens/underline.css '--di-ul-style:         dashed;' '--di-ul-style:         dotted;'
plant thick      C1  tokens/underline.css '--di-ul-thickness:     1px;' '--di-ul-thickness:     2px;'
plant quietcur   C6  tokens/colors.css '--di-ul-quiet:    light-dark(#707070, #a3a3a3);' '--di-ul-quiet:    currentColor;'
plant quietpale  C8  tokens/colors.css '--di-ul-quiet:    light-dark(#707070, #a3a3a3);' '--di-ul-quiet:    light-dark(#c7c7c7, #a3a3a3);'
plant fixedoff   C2  tokens/underline.css '--di-ul-offset:        max(5px, .28em);' '--di-ul-offset:        5px;'
plant hoverdcol  C3  components/layout.css $'  color: var(--di-link-hover);\n  text-decoration-color: currentColor;' '  color: var(--di-link-hover);'
plant hoveroff   C3  tokens/underline.css '--di-ul-offset-active: max(6px, .33em);' '--di-ul-offset-active: max(5px, .28em);'
plant focusring  C3  components/layout.css '  outline: 3px solid var(--di-focus);' '  outline: 1px dotted var(--di-focus);'
plant navul      C4  components/layout.css $'.di-nav__link, .di-crumb__link, .di-linklist__link, .di-cta {\n  color: var(--di-link);\n  text-decoration-line: none;' $'.di-nav__link, .di-crumb__link, .di-linklist__link, .di-cta {\n  color: var(--di-link);\n  text-decoration-line: underline;'
plant noarrow    C4  components/components.bundle.js $'esc(c.text || "了解更多") + \'<span class="di-cta__arrow" aria-hidden="true">→</span></a>\'' $'esc(c.text || "了解更多") + \'</a>\''
plant nocurbar   C4  components/layout.css '.di-nav__link[aria-current="page"] { border-inline-start-color: var(--di-text);' '.di-nav__link[aria-current="page"] { border-inline-start-color: transparent;'
plant forcednone C7  components/layout.css '@media (forced-colors: active) {' $'@media (forced-colors: active) {\n  .di-link { text-decoration-line: none; }'   # 第一版錨點是 forced 區塊裡的 text-decoration-color: LinkText —— 那行實測冗餘已刪（G-206④）
plant fcnavbar   C14 components/layout.css '  .di-nav__link { border-inline-start-color: Canvas; }' ''
plant darklink   C11 tokens/colors.css '--di-link:               light-dark(#0066cc, #92c5f9);' '--di-link:               light-dark(#0066cc, #0066cc);'
plant darklinkc8 C8  tokens/colors.css '--di-link:               light-dark(#0066cc, #92c5f9);' '--di-link:               light-dark(#0066cc, #0066cc);'
plant transall   C9  components/layout.css '  transition-property: text-underline-offset, color, text-decoration-color;' '  transition-property: all;'
plant noreduce   C9  tokens/underline.css '  :root { --di-ul-dur: 0s; }' '  :root { --di-ul-dur: .3s; }'
plant shorthand  C10 components/layout.css $'.di-link {\n  color: var(--di-link);\n  text-decoration-line: underline;' $'.di-link {\n  color: var(--di-link);\n  text-decoration: underline;'
plant literalsty C10 components/layout.css '  text-decoration-style: var(--di-ul-style);' '  text-decoration-style: dashed;'
plant overflow   C12 components/layout.css '.di-prose { max-inline-size: var(--di-measure);' '.di-prose { min-inline-size: 2000px; max-inline-size: var(--di-measure);'
plant anyrole    C13 components/components.bundle.js 'if (ROLES.indexOf(r) < 0) throw' 'if (false) throw'
echo "── baseline"
out=$(node scripts/_di-claims-2026-11-19.mjs 2>&1); rc=$?
if [ "$rc" -eq 0 ] && echo "$out" | grep -q '^REDS=,$'; then echo "✅ baseline 全綠（$(echo "$out" | grep '^主張')）"; pass=$((pass+1)); else echo "🔴 baseline 不綠"; echo "$out" | tail -16; fail=$((fail+1)); fi
echo "負向控制 $pass/$((pass+fail))"
[ "$fail" -eq 0 ]
