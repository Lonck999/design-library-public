#!/usr/bin/env bash
# _tc-negctl-2026-11-09.sh — tail-cast 負向控制：每個植入必須讓預期那條主張變紅，baseline 必須全綠
# G-206：植入 JS 要重建 kit；植入值不要剛好等於退路值；植入失敗（找不到原字串）直接算失敗
# 🔴 第一版用 sed 抽 ①～⑪：macOS sed 逐位元組切 ⇒ 抽出亂碼、grep 對亂碼「命中」
#    （那一輪 9/12 裡的 ✓ 不可信）。改讀主張腳本最後一行 REDS=,1,5,（ASCII 序號）。
# 用法：bash scripts/_tc-negctl-2026-11-09.sh
cd "$(dirname "$0")/.." || exit 1
SRC=bundles/tail-cast
TMP=bundles/_tmp-tc-neg
PASS=0; TOTAL=0

run() { # name expect(主張序號) file old new
  local name="$1" expect="$2" file="$3" old="$4" new="$5"
  rm -rf "$TMP"; cp -R "$SRC" "$TMP"
  TOTAL=$((TOTAL+1))
  if [ "$name" != "baseline" ]; then
    if ! python3 scripts/_tc-plant-2026-11-09.py "$TMP/$file" "$old" "$new"; then echo "✗ ${name} 植入失敗（找不到原字串）"; return; fi
  fi
  node scripts/_tc-build-kit-2026-11-09.mjs "$TMP" >/dev/null
  local reds; reds=$(BUNDLE_DIR="$PWD/$TMP" node scripts/_tc-claims-2026-11-09.mjs 2>&1 | grep '^REDS=' | sed 's/^REDS=//')
  if [ -z "$reds" ]; then echo "✗ ${name} → 主張腳本沒有輸出 REDS（崩了？）"; return; fi
  if [ "$name" = "baseline" ]; then
    if [ "$reds" = "," ]; then PASS=$((PASS+1)); echo "✓ baseline 全綠"; else echo "✗ baseline 紅 ${reds}"; fi
  else
    if echo "$reds" | grep -q ",$expect,"; then PASS=$((PASS+1)); echo "✓ ${name} → 紅 ${reds}（預期含 ${expect}）"; else echo "✗ ${name} → 紅 ${reds}（預期含 ${expect}）"; fi
  fi
}

run baseline    ""   styles.css "" ""
run boxshadow   "1"  tokens/silhouette.css "  filter: var(--tc-pop-filter);" "  box-shadow: var(--tc-shadow-x) var(--tc-shadow-y) var(--tc-shadow-blur) var(--tc-shadow-color);"
run boxshadow2  "2"  tokens/silhouette.css "  filter: var(--tc-pop-filter);" "  box-shadow: var(--tc-shadow-x) var(--tc-shadow-y) var(--tc-shadow-blur) var(--tc-shadow-color);"
run tipfill     "3"  tokens/silhouette.css "  fill: var(--tc-pop-bg, var(--tc-bg-layer-2));" "  fill: #FEFEFE;"
run popdefault  "6"  tokens/silhouette.css "  --tc-pop-filter: drop-shadow" "  --tc-pop-bg: #FFFFFF; --tc-pop-border: #C6C6C6;
  --tc-pop-filter: drop-shadow"
run tipgap      "4"  tokens/silhouette.css "  inset-block-start: 100%;" "  inset-block-start: calc(100% + 1px);"
run seam        "5"  components/components.bundle.js ': "M-1,-1 8,8 17,-1")' ': "M0,8 8,0 16,8")'
run nestreset   "7"  tokens/silhouette.css ".tc-pop * { --tc-pop-filter: none; }" ""
run tipattr     "8"  components/components.bundle.js "'<path class=\"tc-pop__tip-shape\" d=\"' +" "'<path fill=\"#FFFFFF\" class=\"tc-pop__tip-shape\" d=\"' +"
run subdued     "9"  tokens/colors.css "  --tc-subdued:     var(--tc-gray-700);" "  --tc-subdued:     var(--tc-gray-500);"
run fcadjust    "10" tokens/silhouette.css ".tc-pop { --tc-pop-border: CanvasText; --tc-pop-bg: Canvas; }" ".tc-pop { forced-color-adjust: none; }"
run rmspec      "11" tokens/silhouette.css ".tc-pop[data-anim][data-place].is-open { transform: none; }" ".tc-pop[data-anim].is-open { transform: none; }"

rm -rf "$TMP"
echo
echo "$PASS/$TOTAL"
[ "$PASS" = "$TOTAL" ]
