#!/usr/bin/env bash
# 2026-10-19 缺席維度量測：承 10-08 第二輪的提問方式（G-170）
#
# 🔴 為什麼要新的軸清單：
#   重跑 _gap2-2026-10-08.sh（65 bundle / 76 capture）六個旗標**全部已被封鎖**：
#     text-underline-position  b=0  c=8   ← 量太小且是 CJK 底線位置（cjk-* 兩格皆已實測封鎖）
#     background-blend-mode    b=0  c=10  ← G-20 已三度確認多為 all:unset 展開
#     caret-color              b=1  c=63  ← 🔴 最大來源 monkeytype(18) 已被 typing-mono 消化
#     masonry                  b=0  c=44  ← 規格未定案（Chrome 要旗標）
#     margin-trim              b=0  c=13  ← BACKLOG 10-04／10-06 兩度實測「全是單一選擇器試用」
#     anchor-size(             b=0  c=10  ← anchored-overlay 已滿額 ＋ 該網域兩度否決（G-143）
#   ⇒ L～Q 六組軸已經榨完，不是「沒有缺口」而是「這份清單問完了」。
#
# ✅ 本輪新增六組軸（R～W），挑選原則**不是「規格很新」**而是：
#   「**它取代了一段本來必須寫 JS 的程式**」——
#   那種軸的生態採用率才會高（＝ capture 側真的有訊號），
#   而本庫 65 份如果一份都沒講，就是真缺口。
#
# 🔴 G-20：prop 模式一律排除 unset/initial/inherit/revert 的展開值
# 🔴 函式／偽類類用 raw 模式並帶左括號或邊界，避免子字串假陽性
#    （前例：`palt` 命中 asphalt、`oklch(from` 命中 `color(from`）
#
# 用法：bash scripts/_gap-2026-10-19.sh
cd "$(dirname "$0")/.." || exit 1

echo "=== 範圍：$(ls -d bundles/*/ | wc -l | tr -d ' ') bundle / $(ls captures/*/styles.css | wc -l | tr -d ' ') capture ==="
echo "（🔴 ＝ bundle<=2 且 capture>=8，才算可以做得出來的缺口）"
echo

row() {
  local label="$1" pat="$2" mode="${3:-prop}"
  local b c bn cn
  if [ "$mode" = "prop" ]; then
    b=$(grep -rhoE "$pat\s*:\s*[^;}]{0,60}" bundles/*/ --include=*.css 2>/dev/null | grep -vcE ':\s*(unset|initial|inherit|revert)')
    c=$(grep -rhoE "$pat\s*:\s*[^;}]{0,60}" captures/*/styles.css 2>/dev/null | grep -vcE ':\s*(unset|initial|inherit|revert)')
    bn=$(for d in bundles/*/; do
          h=$(grep -rhoE "$pat\s*:\s*[^;}]{0,60}" "$d" --include=*.css 2>/dev/null | grep -vcE ':\s*(unset|initial|inherit|revert)')
          [ "$h" -gt 0 ] && echo "$(basename "$d"):$h"
        done | sort -t: -k2 -rn | head -5 | tr '\n' ' ')
    cn=$(for f in captures/*/styles.css; do
          h=$(grep -ohE "$pat\s*:\s*[^;}]{0,60}" "$f" 2>/dev/null | grep -vcE ':\s*(unset|initial|inherit|revert)')
          [ "$h" -gt 0 ] && echo "$(basename "$(dirname "$f")"):$h"
        done | sort -t: -k2 -rn | head -8 | tr '\n' ' ')
  else
    b=$(grep -rhoE "$pat" bundles/*/ --include=*.css 2>/dev/null | wc -l | tr -d ' ')
    c=$(grep -rhoE "$pat" captures/*/styles.css 2>/dev/null | wc -l | tr -d ' ')
    bn=$(for d in bundles/*/; do
          h=$(grep -rhoE "$pat" "$d" --include=*.css 2>/dev/null | wc -l | tr -d ' ')
          [ "$h" -gt 0 ] && echo "$(basename "$d"):$h"
        done | sort -t: -k2 -rn | head -5 | tr '\n' ' ')
    cn=$(for f in captures/*/styles.css; do
          h=$(grep -ohE "$pat" "$f" 2>/dev/null | wc -l | tr -d ' ')
          [ "$h" -gt 0 ] && echo "$(basename "$(dirname "$f")"):$h"
        done | sort -t: -k2 -rn | head -8 | tr '\n' ' ')
  fi
  if [ "$b" -le 2 ] && [ "$c" -ge 8 ]; then
    printf '🔴 %-34s bundle=%-4s capture=%-5s\n' "$label" "$b" "$c"
    printf '%s\n' "     bundle側: ${bn:-— (真空缺)}"
    printf '%s\n' "     capture側: ${cn:-—}"
  else
    printf '   %-34s bundle=%-4s capture=%-5s  (不是缺口)\n' "$label" "$b" "$c"
  fi
}

echo "########## R. 表單控制項自己決定尺寸／外觀（取代 JS 量字串寬度） ##########"
row "field-sizing"               'field-sizing'
row "appearance"                 '(-webkit-)?appearance'
row "::file-selector-button"     '::file-selector-button' raw
row "::placeholder"              '::(-webkit-)?(input-)?placeholder' raw
row ":placeholder-shown"         ':placeholder-shown' raw
row ":autofill"                  ':(-webkit-)?autofill' raw
row "::details-marker / ::marker" '::(details-)?marker' raw
row "color-scheme"               'color-scheme'
echo
echo "########## S. 尺寸可以動畫到 auto（取代 JS 量高度） ##########"
row "interpolate-size"           'interpolate-size'
row "calc-size("                 'calc-size\s*\(' raw
row "@starting-style"            '@starting-style' raw
row "transition-behavior"        'transition-behavior'
row "allow-discrete"             'allow-discrete' raw
row "display 在 transition 清單裡" 'transition[^;}]*\bdisplay\b' raw
echo
echo "########## T. 動態視口與環境值（取代 JS 量 window.innerHeight） ##########"
row "dvh / dvw / dvi / dvb"      '\b[0-9.]+d(vh|vw|vi|vb|vmin|vmax)\b' raw
row "svh / svw"                  '\b[0-9.]+s(vh|vw|vi|vb|vmin|vmax)\b' raw
row "lvh / lvw"                  '\b[0-9.]+l(vh|vw|vi|vb|vmin|vmax)\b' raw
row "env(safe-area"              'env\s*\(\s*safe-area' raw
row "env( 其他"                  'env\s*\(' raw
row "cq 單位（cqw/cqi/cqb/cqmin）" '\b[0-9.]+cq(w|h|i|b|min|max)\b' raw
echo
echo "########## U. 原生彈層與惰性（取代 JS 焦點陷阱與 z-index 競賽） ##########"
row "popover / :popover-open"    ':popover-open|\[popover' raw
row "::backdrop"                 '::backdrop' raw
row "[inert]"                    '\[inert\]' raw
row "dialog 元素選擇器"           '\bdialog\b' raw
row "details / summary 選擇器"    '\b(details|summary)\b' raw
row "overlay 屬性"               '\boverlay\s*:' raw
echo
echo "########## V. 樣式掛在無障礙語意上（取代 class 當狀態） ##########"
row "[aria-expanded]"            '\[aria-expanded' raw
row "[aria-current]"             '\[aria-current' raw
row "[aria-selected]"            '\[aria-selected' raw
row "[aria-disabled]"            '\[aria-disabled' raw
row "[aria-busy] / [aria-live]"  '\[aria-(busy|live)' raw
row "[hidden]"                   '\[hidden\]' raw
row "[data-state] 型"            '\[data-state' raw
row ":disabled / :checked"       ':(disabled|checked)\b' raw
row ":indeterminate"             ':indeterminate' raw
echo
echo "########## W. 關係選擇器（取代 JS 加 class 到父層） ##########"
row ":has("                      ':has\s*\(' raw
row ":is( / :where("             ':(is|where)\s*\(' raw
row ":not("                      ':not\s*\(' raw
row ":empty"                     ':empty\b' raw
row ":nth-(last-)?child"         ':nth-(last-)?child\s*\(' raw
row ":nth-of-type"               ':nth-(last-)?of-type\s*\(' raw
row "sibling-index( / sibling-count(" 'sibling-(index|count)\s*\(' raw
echo
echo "########## 對照組（證明尺沒壞） ##########"
row "line-height"                'line-height'
row "border-radius"              'border-radius'
