#!/usr/bin/env bash
# 2026-11-19 缺席維度量測（第十一組新軸，CM～CT）＋ 重跑 11-13 未開分類的兩列（CG wavy/dotted、CL zoom）
#
# 承 11-18：device-hairline 2/2 後 `status.mjs --quota` 全滿（未定義分類只有 unclassified／neobrutalism／framer-agency，
#   後兩者 11-03 查過是刻意不入配額 ⇒ 沒有漏登記，G-201）。
# 已用 grep -ho '^row "[^"]*"' scripts/_gap*.sh scripts/_cand*.sh | sort -u 比對，以下軸**過去沒量過**：
#   CM. 廣色域：color(display-p3 …)（@media color-gamut 已量，這列量「實際寫 p3 色值」）
#   CN. 使用者互動後才驗證：:user-invalid／:user-valid
#   CO. 邊框線型：border(-*)-style 或 border 簡寫帶 dashed|dotted|double
#   CP. 系統色（forced-colors 之外也算）：CanvasText|LinkText|GrayText|ButtonFace…
#   CQ. font-variant-emoji
#   CR. outline 線型 dashed|dotted|double
#   CS. :fullscreen／:modal
#   CT. text-decoration 走 var()（裝飾參數 token 化）
#
# 🔴 G-20：prop 模式排除 unset/initial/inherit/revert
# 🔴 G-200：只看 captures/*/styles.css 文字，看不到 adoptedStyleSheets 與 JS 注入的 CSS
# 🔴 G-212：樣式以 `-` 開頭一律寫成 `[-]…`；本檔沒有這種列
# 用法：bash scripts/_gap-2026-11-19.sh
cd "$(dirname "$0")/.." || exit 1
ROW_SRC=$(sed -n '/^row() {/,/^}/p' scripts/_gap-2026-10-22.sh)
eval "$ROW_SRC"

echo "=== 範圍：$(ls -d bundles/*/ | wc -l | tr -d ' ') bundle / $(ls captures/*/styles.css | wc -l | tr -d ' ') capture ==="
echo
echo "########## CG（重跑）文字裝飾線型 ##########"
row "decoration wavy/dotted/dashed/double" 'text-decoration[a-z-]*\s*:[^;}]*(wavy|dotted|dashed|double)' raw
echo "########## CL（重跑）zoom ##########"
row "zoom" '(^|[;{ ])zoom\s*:\s*[0-9.]' raw
echo
echo "########## CM. 廣色域 ##########"
row "color(display-p3" 'color\(display-p3' raw
echo "########## CN. 互動後驗證 ##########"
row ":user-invalid / :user-valid" ':user-(in)?valid' raw
echo "########## CO. 邊框線型 ##########"
row "border dashed/dotted/double" 'border(-(top|right|bottom|left|block|inline)(-start|-end)?)?(-style)?\s*:[^;}]*(dashed|dotted|double)' raw
echo "########## CP. 系統色關鍵字 ##########"
row "系統色關鍵字" ':\s*[^;}]*\b(CanvasText|LinkText|GrayText|ButtonFace|ButtonText|AccentColor|AccentColorText|HighlightText|VisitedText|SelectedItem)\b' raw
echo "########## CQ. font-variant-emoji ##########"
row "font-variant-emoji" 'font-variant-emoji'
echo "########## CR. outline 線型 ##########"
row "outline dashed/dotted/double" 'outline(-style)?\s*:[^;}]*(dashed|dotted|double)' raw
echo "########## CS. :fullscreen / :modal ##########"
row ":fullscreen / :modal" ':(fullscreen|modal)\b' raw
echo "########## CT. text-decoration 走 var() ##########"
row "text-decoration* : var(" 'text-decoration(-[a-z]+)?\s*:\s*[^;}]*var\(' raw
