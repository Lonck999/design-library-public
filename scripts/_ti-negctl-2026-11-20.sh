#!/usr/bin/env bash
# _ti-negctl-2026-11-20.sh — tint-inline 主張腳本的負向控制（外殼從 _di-negctl-2026-11-19.sh 複製）
# 每個植入：複製 bundle 到 scratch（不寫進 repo）→ 改一處（目標字串必須恰好出現 1 次，G-208③）→ 重產例頁（G-215④）
#   → 跑 _ti-claims → 讀最後一行 ASCII `REDS=,T1,T5,` → 必須含預期那條 → 刪副本
# 主張腳本 rc=2 或沒印 REDS 行 ⇒ 判失敗，不當「沒紅」（G-204②）。最後 baseline（未改）必須全綠。
# 用法：python3 ~/.hermes/scripts/code_freeze_guard.py --watch bundles/tint-inline --watch scripts -- bash scripts/_ti-negctl-2026-11-20.sh
set -u
cd "$(dirname "$0")/.."
SRC=bundles/tint-inline
TMPROOT="${HOME}/.hermes/cache/scratch"
pass=0; fail=0
plant() { # $1 名稱  $2 預期紅的主張  $3 檔案（相對 bundle） $4 舊字串  $5 新字串
  local name=$1 want=$2 file=$3 old=$4 new=$5
  local dst=${TMPROOT}/_tmp-tineg-${name}
  rm -rf "$dst"; cp -R "$SRC" "$dst"
  local n
  n=$(OLD="$old" NEW="$new" F="$dst/$file" python3 -c 'import os;p=os.environ["F"];s=open(p).read();o=os.environ["OLD"];c=s.count(o);
if c==1: open(p,"w").write(s.replace(o,os.environ["NEW"]))
print(c)')
  if [ "$n" != "1" ]; then echo "🔴 ${name}：目標字串出現 ${n} 次（必須恰好 1 次），沒植入"; fail=$((fail+1)); rm -rf "$dst"; return; fi
  node scripts/_ti-kit-2026-11-20.mjs "$dst" >/dev/null || { echo "🔴 ${name}：重產例頁失敗"; fail=$((fail+1)); rm -rf "$dst"; return; }
  local out rc; out=$(node scripts/_ti-claims-2026-11-20.mjs "$dst" 2>&1); rc=$?
  local reds; reds=$(echo "$out" | grep '^REDS=' | tail -1)
  if [ -z "$reds" ] || [ "$rc" -eq 2 ]; then echo "🔴 ${name}：主張腳本沒正常結束（rc=${rc}）"; echo "$out" | tail -5 | sed 's/^/     /'; fail=$((fail+1)); rm -rf "$dst"; return; fi
  if [[ "$reds" == *",${want},"* ]]; then echo "✅ ${name} → ${want} 紅　｜${reds}"; pass=$((pass+1));
  else echo "🔴 ${name}：預期 ${want} 紅，實際 ${reds}"; echo "$out" | grep -E "^[✓✗] ${want} " | cut -c1-240 | sed 's/^/     /'; fail=$((fail+1)); fi
  rm -rf "$dst"
}
L=components/layout.css; U=tokens/underline.css; C=tokens/colors.css; J=components/components.bundle.js
plant currentvar  T5  $L 'text-decoration-color: color-mix(in oklch, currentColor var(--ti-ul-mix), transparent);' 'text-decoration-color: color-mix(in oklch, var(--ti-link) var(--ti-ul-mix), transparent);'
plant greytoken   T1  $L 'text-decoration-color: color-mix(in oklch, currentColor var(--ti-ul-mix), transparent);' 'text-decoration-color: #999999;'
plant mix60       T1  $U '--ti-ul-mix:         45%;' '--ti-ul-mix:         60%;'
plant thick       T1  $U '--ti-ul-thin:        1px;' '--ti-ul-thin:        2px;'
plant hoverthin   T3  $U '--ti-ul-thick:       2px;' '--ti-ul-thick:       1px;'
plant hoverthinpx T6  $U '--ti-ul-thick:       2px;' '--ti-ul-thick:       1px;'
plant hoverkeep   T3  $L $'.ti-link:is(:hover, :focus-visible) {\n  color: var(--ti-text);' $'.ti-link:is(:hover, :focus-visible) {\n  color: var(--ti-link);'
plant hoverkeeppx T6  $L $'.ti-link:is(:hover, :focus-visible) {\n  color: var(--ti-text);' $'.ti-link:is(:hover, :focus-visible) {\n  color: var(--ti-link);'
plant hoverdcol   T3  $L $'  color: var(--ti-text);\n  text-decoration-color: currentColor;\n  text-decoration-thickness: var(--ti-ul-thick);' $'  color: var(--ti-text);\n  text-decoration-thickness: var(--ti-ul-thick);'
plant focusring   T3  $L '  outline: 2px solid currentColor;' '  outline: 1px dotted currentColor;'
plant offsetfloor T2  $U '--ti-ul-offset:        .16em;' '--ti-ul-offset:        max(3px, .16em);'
plant credittint  T4  $U '--ti-ul-mix-credit:  50%;' '--ti-ul-mix-credit:  30%;'
plant creditcolor T7  $L $'.ti-link--credit {\n  color: inherit;' $'.ti-link--credit {\n  color: var(--ti-link);'
plant creditgray  T7  $C '--ti-accent:  oklch(67% .24 27.98deg);' '--ti-accent:  oklch(60% 0 0deg);'
plant headerul    T8  $L $'  font-size: var(--ti-sm);\n  text-decoration-line: none;' $'  font-size: var(--ti-sm);\n  text-decoration-line: underline;'
plant tagnoframe  T8  $L $'  border: 1px solid var(--ti-line);\n  border-radius: var(--ti-radius);\n}\n.ti-tag:hover' $'  border-radius: var(--ti-radius);\n}\n.ti-tag:hover'
plant transall    T9  $L '  transition-property: color, text-decoration-color;' '  transition-property: all;'
plant noreduce    T9  $U '  :root { --ti-ul-dur: 0s; }' '  :root { --ti-ul-dur: .15s; }'
plant darklink    T10 $C '--ti-link:    light-dark(oklch(56% .172 24deg), oklch(71% .172 24deg));' '--ti-link:    light-dark(oklch(56% .172 24deg), oklch(56% .172 24deg));'
plant darklinkcr  T13 $C '--ti-link:    light-dark(oklch(56% .172 24deg), oklch(71% .172 24deg));' '--ti-link:    light-dark(oklch(56% .172 24deg), oklch(56% .172 24deg));'
plant lightorig   T13 $C '--ti-link:    light-dark(oklch(56% .172 24deg), oklch(71% .172 24deg));' '--ti-link:    light-dark(oklch(64% .172 24deg), oklch(71% .172 24deg));'
plant mutedorig   T13 $C '--ti-text-2:  light-dark(oklch(45% 0% 68deg),' '--ti-text-2:  light-dark(oklch(63% 0% 68deg),'
plant shorthand   T12 $L $'.ti-link {\n  color: var(--ti-link);\n  text-decoration-line: underline;' $'.ti-link {\n  color: var(--ti-link);\n  text-decoration: underline;'
plant literaloff  T12 $L $'  text-underline-offset: var(--ti-ul-offset);\n  transition-property: color, text-decoration-color;' $'  text-underline-offset: .16em;\n  transition-property: color, text-decoration-color;'
plant forcedgone  T14 $L '.ti-button:hover { background: color-mix(in oklch, var(--ti-accent), transparent 88%); }' $'.ti-button:hover { background: color-mix(in oklch, var(--ti-accent), transparent 88%); }\n@media (forced-colors: active) { .ti-link { text-decoration-line: none; } }'
plant tagframe    T14 $L '.ti-tags { list-style: none; margin: 0; padding: 0;' '.ti-tags { border: 1px solid transparent; list-style: none; margin: 0; padding: 0;'
plant overflow    T15 $L '.ti-prose { max-inline-size: var(--ti-measure);' '.ti-prose { min-inline-size: 2000px; max-inline-size: var(--ti-measure);'
plant anyrole     T11 $J 'if (ROLE_NAMES.indexOf(r) < 0) throw' 'if (false) throw'
echo "── baseline"
out=$(node scripts/_ti-claims-2026-11-20.mjs 2>&1); rc=$?
if [ "$rc" -eq 0 ] && echo "$out" | grep -q '^REDS=,$'; then echo "✅ baseline 全綠（$(echo "$out" | grep '^主張')）"; pass=$((pass+1)); else echo "🔴 baseline 不綠"; echo "$out" | tail -16; fail=$((fail+1)); fi
echo "負向控制 $pass/$((pass+fail))"
[ "$fail" -eq 0 ]
