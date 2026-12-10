#!/usr/bin/env bash
# _sl-negctl-2026-11-12.sh — spring-ladder 負向控制：每個植入必須讓預期那條主張變紅，baseline 必須全綠
# 植入用 _tc-plant-2026-11-09.py（old 必須恰好出現 1 次，否則算植入失敗 —— G-208）
# 讀主張腳本最後一行 REDS=,1,5,；沒有 REDS 行＝崩了＝判失敗（G-204②）
# 🔴 ui-kit.html 的元件 markup 由 _sl-kit 產生 ⇒ 改元件「輸出字串」的植入一律重建 kit 後才量（G-206②）
#    wire() 的行為改動不用重建（kit 用 <script src> 載入）
# 用法：bash scripts/_sl-negctl-2026-11-12.sh
cd "$(dirname "$0")/.." || exit 1
SRC=bundles/spring-ladder
TMP=bundles/_tmp-sl-neg
PASS=0; TOTAL=0

run() { # name expect file old new [rebuild]
  local name="$1" expect="$2" file="$3" old="$4" new="$5" rebuild="$6"
  rm -rf "$TMP"; cp -R "$SRC" "$TMP"
  TOTAL=$((TOTAL+1))
  if [ "$name" != "baseline" ]; then
    if ! python3 scripts/_tc-plant-2026-11-09.py "$TMP/$file" "$old" "$new"; then echo "✗ ${name} 植入失敗（找不到原字串或不唯一）"; return; fi
    if [ "$rebuild" = "kit" ]; then node scripts/_sl-kit-2026-11-12.mjs _tmp-sl-neg >/dev/null || { echo "✗ ${name} kit 重建失敗"; return; }; fi
  fi
  local reds; reds=$(node scripts/_sl-claims-2026-11-12.mjs _tmp-sl-neg 2>&1 | grep '^REDS=' | sed 's/^REDS=//')
  if [ -z "$reds" ]; then echo "✗ ${name} → 主張腳本沒有輸出 REDS（崩了？）"; return; fi
  if [ "$name" = "baseline" ]; then
    if [ "$reds" = "," ]; then PASS=$((PASS+1)); echo "✓ baseline 全綠"; else echo "✗ baseline 紅 ${reds}"; fi
  else
    if echo "$reds" | grep -q ",$expect,"; then PASS=$((PASS+1)); echo "✓ ${name} → 紅 ${reds}（預期含 ${expect}）"; else echo "✗ ${name} → 紅 ${reds}（預期含 ${expect}）"; fi
  fi
}

run baseline "" styles.css "" ""
# ① 停點改一位
# ⚠ 第一版改第 17 位小數（…817→…818），parseFloat 後差 1e-17 低於容差 ⇒ 植入沒有效果。改第 4 位
run tokdrift  "1" tokens/spring.css "--sl-ease-snappy: linear(0,0.19348263062893817," "--sl-ease-snappy: linear(0,0.19358263062893817,"
# ① 時長被「整理」成整數（最自然的手改）
run durround  "1" tokens/spring.css "  --sl-dur-fast-bounce: 449.12280701754327ms;" "  --sl-dur-fast-bounce: 450ms;"
# ② 換成看起來像、但不是彈簧的曲線（ease-out 式取樣，峰值也 > 1）
run notspring "2" tokens/spring.css "  --sl-ease-gentle: linear(" "  --sl-ease-gentle: linear(0,0.5,0.75,0.88,0.94,0.97,0.985,0.993,0.997,0.999,1); --sl-x: linear("
# ③ 元件配錯 token
run wrongtok  "3" tokens/motion.css "  .sl-switch__track { transition: background-color var(--sl-dur-standard) var(--sl-ease-standard); }" "  .sl-switch__track { transition: background-color var(--sl-dur-standard) var(--sl-ease-slow); }"
# ③ 紅線 3：時長與曲線拆開
run durmix    "3" tokens/motion.css "translate var(--sl-dur-medium-bounce) var(--sl-ease-medium-bounce), scale" "translate var(--sl-dur-slow-bounce) var(--sl-ease-medium-bounce), scale"
# ③ 元件輸出 inline transition（要重建 kit）
run inlinejs  "3" components/components.bundle.js "'\" style=\"--sl-price-w:'" "'\" style=\"transition:inline-size .3s ease;--sl-price-w:'" kit
# ④ 紅線 2：opacity 用回彈
run fadebounce "4" tokens/motion.css "  .sl-switch__check { transition: opacity var(--sl-dur-fade) var(--sl-ease-linear); }" "  .sl-switch__check { transition: opacity var(--sl-dur-medium-bounce) var(--sl-ease-medium-bounce); }"
# ⑤ 兩條邊用同一條曲線、沒有延遲（選取塊變成整塊平移）
run samecurve "5" tokens/motion.css "      inset-inline-start var(--sl-dur-slow-bounce) var(--sl-ease-slow-bounce) 50ms," "      inset-inline-start var(--sl-dur-fast-bounce) var(--sl-ease-fast-bounce),"
# ⑤ wire() 不扣邊框（主張 ⑤ 第一輪抓到的真 bug）
run noborder  "5" components/components.bundle.js "          var bw = bar.clientLeft;" "          var bw = 0;"
# ⑥ 標記寬度不回彈
run mknobnc   "6" tokens/motion.css "  .sl-marker__price { transition: inline-size var(--sl-dur-slow-bounce) var(--sl-ease-slow-bounce); }" "  .sl-marker__price { transition: inline-size var(--sl-dur-slow) var(--sl-ease-slow); }"
# ⑦ 開關圓鈕不回彈
run swnobnc   "7" tokens/motion.css "translate var(--sl-dur-medium-bounce) var(--sl-ease-medium-bounce), scale" "translate var(--sl-dur-standard) var(--sl-ease-standard), scale"
# ⑧ 動作搬出 reduced-motion 閘門
run nomotiongate "8" tokens/motion.css "@media (prefers-reduced-motion: no-preference) {" "@media all {"
# ⑨ update 閘門失效
run noupdate  "9" tokens/motion.css "@media (update: slow), (update: none) {" "@media (update: never-matches) {"
# ⑩ 退路漏一條
run fallback  "10" tokens/spring.css "    --sl-ease-snappy: var(--sl-ease-fallback);" ""
# ⑪ 元件自己寫 cubic-bezier
run handease  "11" components/layout.css ".sl-skip:focus { inset-block-start: 16px; }" ".sl-skip:focus { inset-block-start: 16px; transition: inset-block-start .2s cubic-bezier(.4,0,.2,1); }"
# ⑫ 把原站的洞補上（＝捏造）
run fillhole  "12" tokens/spring.css ":root {
  --sl-dur-snappy:" ":root {
  --sl-ease-standard-medium-bounce: linear(0, 1.04, 1);
  --sl-dur-snappy:"

rm -rf "$TMP"
echo ""
echo "${PASS}/${TOTAL}"
[ "$PASS" = "$TOTAL" ]
