#!/usr/bin/env bash
# 2026-11-21 缺席維度量測（第十二組新軸，CU～DD）
#
# 承 11-20：underline-coded 2/2 後 `status.mjs --quota` 全滿（未定義分類只有 unclassified／neobrutalism／framer-agency，
#   後兩者 11-03 查過是刻意不入配額 ⇒ 沒有漏登記，G-201）。
# 已用 grep -ho '^row "[^"]*"' scripts/_gap*.sh scripts/_cand*.sh | sort -u 比對，以下軸**過去沒量過**：
#   CU. :visited（連結的歷史狀態）
#   CV. :active（按壓回饋）
#   CW. :any-link
#   CX. 橢圓圓角 border-radius 帶 /
#   CY. radial-gradient(（非 repeating）
#   CZ. grid-auto-flow: dense
#   DA. font-variation-settings
#   DB. text-orientation
#   DC. clip: rect(（visually-hidden 舊式寫法）
#   DD. :read-only / :required / :optional
#
# 🔴 G-20：prop 模式排除 unset/initial/inherit/revert
# 🔴 G-200：只看 captures/*/styles.css 文字，看不到 adoptedStyleSheets 與 JS 注入的 CSS
# 🔴 G-212：樣式以 `-` 開頭一律寫成 `[-]…`；本檔沒有這種列
# 用法：bash scripts/_gap-2026-11-21.sh
cd "$(dirname "$0")/.." || exit 1
ROW_SRC=$(sed -n '/^row() {/,/^}/p' scripts/_gap-2026-10-22.sh)
eval "$ROW_SRC"

echo "=== 範圍：$(ls -d bundles/*/ | wc -l | tr -d ' ') bundle / $(ls captures/*/styles.css | wc -l | tr -d ' ') capture ==="
echo "########## CU. :visited ##########"
row ":visited" ':visited' raw
echo "########## CV. :active ##########"
row ":active" ':active\b' raw
echo "########## CW. :any-link ##########"
row ":any-link" ':any-link' raw
echo "########## CX. 橢圓圓角 ##########"
row "border-radius 帶 /" 'border-radius\s*:[^;}]*/' raw
echo "########## CY. radial-gradient ##########"
row "radial-gradient(（非 repeating）" '(^|[^-])radial-gradient\(' raw
echo "########## CZ. grid-auto-flow dense ##########"
row "grid-auto-flow: dense" 'grid-auto-flow\s*:[^;}]*dense' raw
echo "########## DA. font-variation-settings ##########"
row "font-variation-settings" 'font-variation-settings'
echo "########## DB. text-orientation ##########"
row "text-orientation" 'text-orientation'
echo "########## DC. clip: rect( ##########"
row "clip: rect(" '(^|[;{ ])clip\s*:\s*rect\(' raw
echo "########## DD. :read-only / :required / :optional ##########"
row ":read-only/:required/:optional" ':(read-only|read-write|required|optional)\b' raw
