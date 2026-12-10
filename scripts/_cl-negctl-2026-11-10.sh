#!/usr/bin/env bash
# _cl-negctl-2026-11-10.sh — cutout-lift 負向控制：每個植入必須讓預期那條主張變紅，baseline 必須全綠
# 植入用 _tc-plant-2026-11-09.py（old 必須恰好出現 1 次，否則算植入失敗 —— G-208）
# 讀主張腳本最後一行 REDS=,1,5,（ASCII 序號）
# 用法：bash scripts/_cl-negctl-2026-11-10.sh
cd "$(dirname "$0")/.." || exit 1
SRC=bundles/cutout-lift
TMP=bundles/_tmp-cl-neg
PASS=0; TOTAL=0

run() { # name expect(主張序號) file old new
  local name="$1" expect="$2" file="$3" old="$4" new="$5"
  rm -rf "$TMP"; cp -R "$SRC" "$TMP"
  TOTAL=$((TOTAL+1))
  if [ "$name" != "baseline" ]; then
    if ! python3 scripts/_tc-plant-2026-11-09.py "$TMP/$file" "$old" "$new"; then echo "✗ ${name} 植入失敗（找不到原字串）"; return; fi
  fi
  local reds; reds=$(node scripts/_cl-claims-2026-11-10.mjs _tmp-cl-neg 2>&1 | grep '^REDS=' | sed 's/^REDS=//')
  if [ -z "$reds" ]; then echo "✗ ${name} → 主張腳本沒有輸出 REDS（崩了？）"; return; fi
  if [ "$name" = "baseline" ]; then
    if [ "$reds" = "," ]; then PASS=$((PASS+1)); echo "✓ baseline 全綠"; else echo "✗ baseline 紅 ${reds}"; fi
  else
    if echo "$reds" | grep -q ",$expect,"; then PASS=$((PASS+1)); echo "✓ ${name} → 紅 ${reds}（預期含 ${expect}）"; else echo "✗ ${name} → 紅 ${reds}（預期含 ${expect}）"; fi
  fi
}

run baseline   ""   styles.css "" ""
# 紅線 1：影子改成 box-shadow
run boxshadow  "1"  tokens/silhouette.css "    filter: drop-shadow(var(--cl-cast-x) var(--cl-cast-y) var(--cl-cast-blur) var(--cl-cast-color));" "    box-shadow: var(--cl-cast-x) var(--cl-cast-y) var(--cl-cast-blur) var(--cl-cast-color);"
run boxshadow2 "2"  tokens/silhouette.css "  box-shadow: none;          /* 紅線 1 */" "  box-shadow: 0 16px 32px rgb(0 0 0 / .3);"
# 紅線 2：外層給底色 ⇒ 剪影變回矩形
run cutoutbg   "1"  tokens/silhouette.css "  background: none;          /* 紅線 2 */" "  background: #FFFFFF;"
# 紅線 3：影子寫在每一層
run perlayer   "4"  tokens/silhouette.css ".cl-stack__layer { background: var(--cl-white); border-radius: var(--cl-radius-cta); box-shadow: none; }" ".cl-stack__layer { background: var(--cl-white); border-radius: var(--cl-radius-cta); filter: drop-shadow(0 16px 32px rgb(0 0 0 / .1)); }"
# 拿掉影子 ⇒ 剪影外不再暗
run noshadow   "3"  tokens/silhouette.css "    filter: drop-shadow(var(--cl-cast-x) var(--cl-cast-y) var(--cl-cast-blur) var(--cl-cast-color));" "    filter: none;"
# firm 被拿掉（全部變柔影）
run nofirm     "5"  tokens/silhouette.css "  .cl-cutout--firm { --cl-cast-color: var(--cl-cast-color-firm); }
}" "}"
# 窄螢幕不該投影
run mobile     "6"  tokens/silhouette.css "  filter: none;              /* 窄螢幕原站不投影 */" "  filter: drop-shadow(0 16px 32px rgb(0 0 0 / .1));"
# 反白段歸零
run inverse    "7"  components/layout.css ".cl-plank--inverse .cl-cutout { filter: none; }" ""
# 例頁對照組被改成跟正確組一樣（對照失去意義）
run cmpfake    "8"  examples/ui-kit.html "  .kit-boxshadow { box-shadow: 0 16px 32px rgb(0 0 0 / .35); }" "  .kit-boxshadow { filter: drop-shadow(0 16px 32px rgb(0 0 0 / .35)); }"
run forced     "9"  tokens/silhouette.css "  .cl-cutout { filter: none; }
  .cl-stack__layer { border: 1px solid CanvasText; }" "  .cl-stack__layer { border: 1px solid CanvasText; }"
run reduced    "10" tokens/silhouette.css "  .cl-rise { transform: none; transition: none; }" "  .cl-rise { transition: none; }"
run accent     "11" tokens/colors.css "  --cl-accent:        #0061FE;" "  --cl-accent:        #0062FE;"

rm -rf "$TMP"
echo ""
echo "${PASS}/${TOTAL}"
[ "$PASS" = "$TOTAL" ]
