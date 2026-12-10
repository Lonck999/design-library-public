#!/usr/bin/env bash
# _se-negctl-2026-11-11.sh — settle-curve 負向控制：每個植入必須讓預期那條主張變紅，baseline 必須全綠
# 植入用 _tc-plant-2026-11-09.py（old 必須恰好出現 1 次，否則算植入失敗 —— G-208）
# 讀主張腳本最後一行 REDS=,1,5,（ASCII 序號）；沒有 REDS 行＝崩了＝判失敗（G-204②）
# 🔴 植入 ui-kit.html 由 _se-kit 產生 ⇒ 改 JS／kit 產生器的植入一律重建 kit 後才量（G-206②）
# 用法：bash scripts/_se-negctl-2026-11-11.sh
cd "$(dirname "$0")/.." || exit 1
SRC=bundles/settle-curve
TMP=bundles/_tmp-se-neg
PASS=0; TOTAL=0

run() { # name expect file old new [rebuild]
  local name="$1" expect="$2" file="$3" old="$4" new="$5" rebuild="$6"
  rm -rf "$TMP"; cp -R "$SRC" "$TMP"
  TOTAL=$((TOTAL+1))
  if [ "$name" != "baseline" ]; then
    if ! python3 scripts/_tc-plant-2026-11-09.py "$TMP/$file" "$old" "$new"; then echo "✗ ${name} 植入失敗（找不到原字串或不唯一）"; return; fi
    if [ "$rebuild" = "kit" ]; then python3 scripts/_se-kit-2026-11-11.py _tmp-se-neg >/dev/null || { echo "✗ ${name} kit 重建失敗"; return; }; fi
  fi
  local reds; reds=$(node scripts/_se-claims-2026-11-11.mjs _tmp-se-neg 2>&1 | grep '^REDS=' | sed 's/^REDS=//')
  if [ -z "$reds" ]; then echo "✗ ${name} → 主張腳本沒有輸出 REDS（崩了？）"; return; fi
  if [ "$name" = "baseline" ]; then
    if [ "$reds" = "," ]; then PASS=$((PASS+1)); echo "✓ baseline 全綠"; else echo "✗ baseline 紅 ${reds}"; fi
  else
    if echo "$reds" | grep -q ",$expect,"; then PASS=$((PASS+1)); echo "✓ ${name} → 紅 ${reds}（預期含 ${expect}）"; else echo "✗ ${name} → 紅 ${reds}（預期含 ${expect}）"; fi
  fi
}

run baseline  ""   styles.css "" ""
# ① token 停點被改一位
run tokdrift  "1"  tokens/spring.css "  --se-ease-std: linear(0, .2466, .5674," "  --se-ease-std: linear(0, .2466, .5675,"
# ② 換成看起來像、但不是彈簧的曲線（把 slow 的停點換成 ease-out 取樣）
run notspring "2"  tokens/spring.css "  --se-ease-quick: linear(0 0%, 0.6409 16.6667%, 0.9317 33.3333%, 0.9892 50%, 0.9984 66.6667%, 0.9998 83.3333%, 1 100%);" "  --se-ease-quick: linear(0 0%, 0.5 16.6667%, 0.75 33.3333%, 0.9 50%, 0.97 66.6667%, 0.99 83.3333%, 1 100%);"
# ③ 元件改用別條 token（手風琴箭頭配錯）
run wrongtok  "3"  tokens/motion.css "  .se-disc__chev { transition: rotate var(--se-dur-std) var(--se-ease-std); }" "  .se-disc__chev { transition: rotate var(--se-dur-std) var(--se-ease-slow); }"
# ④ 紅線 2：淡入淡出用回彈
run fadebounce "4" tokens/motion.css "      opacity var(--se-dur-fade) var(--se-ease-fade)," "      opacity var(--se-dur-fade) var(--se-ease-press),"
# ④ 紅線 2 反向：位移改成不回彈
run movenobnc "4"  tokens/motion.css "  .se-bubbles > span { transition: translate var(--se-dur-std-bounce) var(--se-ease-std-bounce); }" "  .se-bubbles > span { transition: translate var(--se-dur-std-bounce) var(--se-ease-std); }"
# ⑤ 紅線 3：時長與曲線不成對
run durmix    "5"  tokens/motion.css "  .se-card__icon { transition: scale var(--se-dur-quick-bounce) var(--se-ease-quick-bounce) 80ms; }" "  .se-card__icon { transition: scale var(--se-dur-slow) var(--se-ease-quick-bounce) 80ms; }"
# ⑥ 拿掉 @property ⇒ --se-press 變離散，按壓不再過衝
run noprop    "6"  tokens/motion.css "@property --se-press {
  syntax: \"<number>\";
  inherits: true;
  initial-value: 1;
}" ""
# ⑦ 泡泡位移的過渡被拿掉
run nobubble  "7"  tokens/motion.css "  .se-bubbles > span { transition: translate var(--se-dur-std-bounce) var(--se-ease-std-bounce); }" ""
# ⑧ 紅線 4：動作搬出 reduced-motion 守門
run nomotiongate "8" tokens/motion.css "@media (prefers-reduced-motion: no-preference) {" "@media all {"
# ⑨ 退路漏一條
run fallback  "9"  tokens/spring.css "    --se-ease-press: var(--se-ease-fallback);" ""
# ⑩ 手風琴高度不插值（改成 display 切換）
run discjump  "10" tokens/motion.css "  .se-disc__body { transition: grid-template-rows var(--se-dur-slow) var(--se-ease-slow); }" ""
# ⑪ 紅線 1：元件自己寫 cubic-bezier
run handease  "11" components/layout.css ".se-badge { display: inline-flex;" ".se-badge { transition: color .2s cubic-bezier(.4,0,.2,1); display: inline-flex;"
# ⑫ 暗色膠囊退回 gray-900（預覽圖看不出邊那一版）
run darkflat  "12" tokens/colors.css "  --se-glass-fill: color-mix(in oklab, var(--se-gray-800) 85%, transparent);" "  --se-glass-fill: color-mix(in oklab, var(--se-gray-950) 85%, transparent);"
# ③ JS 植入：元件輸出 inline transition（紅線：曲線只能來自 spring.css）—— 要重建 kit
run inlinejs  "3"  components/components.bundle.js "'\" style=\"--i:' + i + \";z-index:\"" "'\" style=\"transition:translate .35s ease;--i:' + i + \";z-index:\"" kit

# ⑬ 泡泡底色的特異度輸給 `.se-bubbles > span`（看圖第三輪抓到的那一版）
run bubblespec "13" components/layout.css ".se-bubbles > .se-bubble--1 { background: var(--se-gray-500); }" ".se-bubble--1 { background: var(--se-gray-500); }"

rm -rf "$TMP"
echo ""
echo "${PASS}/${TOTAL}"
[ "$PASS" = "$TOTAL" ]
