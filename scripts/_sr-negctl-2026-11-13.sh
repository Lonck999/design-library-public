#!/usr/bin/env bash
# _sr-negctl-2026-11-13.sh — seam-rank 負向控制：每個植入必須讓預期那條主張變紅，baseline 必須全綠
# 植入用 _tc-plant-2026-11-09.py（old 必須恰好出現 1 次，否則算植入失敗 —— G-208）
# 讀主張腳本最後一行 REDS=,1,5,；沒有 REDS 行＝崩了＝判失敗（G-204②）
# 🔴 改元件「輸出字串」的植入一律重建 kit 後才量（G-206②）
# 🔴 植入要是「壞掉的真實形狀」而且盡量只壞一部分（G-210⑤）
# 用法：bash scripts/_sr-negctl-2026-11-13.sh
cd "$(dirname "$0")/.." || exit 1
SRC=bundles/seam-rank
TMP=bundles/_tmp-sr-neg
PASS=0; TOTAL=0

run() { # name expect file old new [rebuild]
  local name="$1" expect="$2" file="$3" old="$4" new="$5" rebuild="$6"
  rm -rf "$TMP"; cp -R "$SRC" "$TMP"
  TOTAL=$((TOTAL+1))
  if [ "$name" != "baseline" ]; then
    if ! python3 scripts/_tc-plant-2026-11-09.py "$TMP/$file" "$old" "$new"; then echo "✗ ${name} 植入失敗（找不到原字串或不唯一）"; return; fi
    if [ "$rebuild" = "kit" ]; then node scripts/_sr-kit-2026-11-13.mjs _tmp-sr-neg >/dev/null || { echo "✗ ${name} kit 重建失敗"; return; }; fi
  fi
  local reds; reds=$(node scripts/_sr-claims-2026-11-13.mjs _tmp-sr-neg 2>&1 | grep '^REDS=' | sed 's/^REDS=//')
  if [ -z "$reds" ]; then echo "✗ ${name} → 主張腳本沒有輸出 REDS（崩了？）"; return; fi
  if [ "$name" = "baseline" ]; then
    if [ "$reds" = "," ]; then PASS=$((PASS+1)); echo "✓ baseline 全綠"; else echo "✗ baseline 紅 ${reds}"; fi
  else
    if echo "$reds" | grep -q ",$expect,"; then PASS=$((PASS+1)); echo "✓ ${name} → 紅 ${reds}（預期含 ${expect}）"; else echo "✗ ${name} → 紅 ${reds}（預期含 ${expect}）"; fi
  fi
}

run baseline "" styles.css "" ""
# ① 全域階梯被「微調」一階（最常見的手改：想讓 toast 比 tooltip 低一點）
run tierdrift   "1"  tokens/stack.css "  --sr-z-toast:   1070;" "  --sr-z-toast:   1065;"
# ② 元件寫回數字字面值（值一樣，只是不走 token）
run literal     "2"  components/layout.css ".sr-ig > .sr-btn            { z-index: var(--sr-z-selected); }" ".sr-ig > .sr-btn            { z-index: 2; }"
# ③ input-group 的 focus 升層漏掉（只漏輸入框，按鈕 focus 還在）
run nofocusz    "3"  components/layout.css ".sr-ig > .sr-control:focus,
.sr-ig > .sr-btn:focus " ".sr-ig > .sr-btn:focus "
# ④ focus 跟按鈕同層（z 相等 ⇒ DOM 後面的按鈕贏，ring 右段被切）—— 只壞一部分：focus 仍 > rest
run focustie    "4"  tokens/stack.css "  --sr-z-focus:     5;" "  --sr-z-focus:     2;"
# ⑤ 不再共用框線（相鄰元件各自一條框，中間變 2px）
run nooverlap   "5"  components/layout.css ".sr-ig > :not(:first-child) { margin-inline-start: calc(-1 * var(--sr-border-w));" ".sr-ig > :not(:first-child) { margin-inline-start: 0;"
# ⑥ btn-group hover 跟 focus 同層
run bgorder     "6"  components/layout.css ".sr-bg > .sr-btn:hover { z-index: var(--sr-z-hover); }" ".sr-bg > .sr-btn:hover { z-index: var(--sr-z-focus); }"
# ⑦ 例頁右欄的反事實失效（兩欄長一樣）
run zoomsame    "7"  examples/ui-kit.html ' style="--sr-z-focus:auto;--sr-z-invalid:auto;--sr-z-selected:auto"' ''
# ⑧ invalid 比按鈕低（紅框右緣被按鈕灰框蓋掉）
run invalidlow  "8"  tokens/stack.css "  --sr-z-invalid:   4;" "  --sr-z-invalid:   1;"
# ⑨⑩ 選單容器自己開堆疊脈絡（isolation＋z 0）⇒ 選單被關進容器，下排 z 2／5 蓋過它
run ddisolate   "9"  components/layout.css ".sr-dd { position: relative; display: inline-flex; }" ".sr-dd { position: relative; display: inline-flex; isolation: isolate; z-index: 0; }"
# ⑩ 只有 input-group 開 isolation（浮層不受影響，只有紅線 3 抓得到）
run igisolate   "10" components/layout.css ".sr-ig { display: flex; align-items: stretch; width: 100%; position: relative; }" ".sr-ig { display: flex; align-items: stretch; width: 100%; position: relative; isolation: isolate; }"
# ⑪ 控制項 position 變 static（z-index 全部失效、而且不報錯）
run staticpos   "11" components/layout.css "  position: relative;                                   /* 紅線 4 */" "  position: static;                                     /* 紅線 4 */"
# ⑫ toast 掉到選單那階
run toastlow    "12" components/layout.css "inset-inline-end: 1.5rem; z-index: var(--sr-z-toast);" "inset-inline-end: 1.5rem; z-index: var(--sr-z-menu);"
# ⑬ 元件輸出 inline z-index（要重建 kit）
run inlinez     "13" components/components.bundle.js "'<div class=\"sr-toast\" role=\"status\"'" "'<div class=\"sr-toast\" role=\"status\" style=\"z-index:1071\"'" kit
# ⑭ 實心鈕退回原站 primary-bg（3.56:1）
run lowcontrast "14" tokens/colors.css "  --sr-solid-bg:        var(--sr-primary-fg);" "  --sr-solid-bg:        var(--sr-primary);"
# ⑨ 段二整個掉進段一的範圍（選單 4 < focus 5）
run menulow     "9"  tokens/stack.css "  --sr-z-menu:    1000;" "  --sr-z-menu:    4;"

rm -rf "$TMP"
echo ""
echo "${PASS}/${TOTAL}"
[ "$PASS" = "$TOTAL" ]
