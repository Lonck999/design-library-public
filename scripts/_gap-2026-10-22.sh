#!/usr/bin/env bash
# 2026-10-22 缺席維度量測（第三組新軸，AC～AJ）
#
# 承 10-19：R～AB 十一組軸已實測完，R/T/X/AA 四叢集封鎖、W 已做成 presence-driven 兩份。
# 三格配額缺口（vertical-writing / metric-derived-spacing / cjk-line-breaking）
# BACKLOG 09-28／10-04／10-06 皆已實測封鎖 ⇒ 依 G-19/G-25/G-170 改問缺席維度。
#
# 挑軸原則沿用 10-19：「它取代了一段本來要手寫的做法」且**不是新規格**（生態採用率才高）。
#   AC. 連結底線是被設計的（底線位置／粗細／避讓下伸部）
#   AD. 字型替身的度量對齊（@font-face size-adjust / *-override，取代「載入跳版」）
#   AE. 數字的排版（tabular / oldstyle / slashed-zero / fractions）
#   AF. 原生控制項塗色（accent-color）與選取色（::selection）
#   AG. 混合模式（mix-blend-mode / isolation）
#   AH. 列印樣式（@media print / @page）
#   AI. 斷字（hyphens / hyphenate-*）
#   AJ. 文字強調與裝飾線（text-emphasis / text-decoration-style）
#
# 🔴 G-20：prop 模式排除 unset/initial/inherit/revert
# 用法：bash scripts/_gap-2026-10-22.sh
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
    printf '🔴 %-36s bundle=%-4s capture=%-5s\n' "$label" "$b" "$c"
  else
    printf '   %-36s bundle=%-4s capture=%-5s  (不是缺口)\n' "$label" "$b" "$c"
  fi
  printf '%s\n' "     bundle側: ${bn:-—}"
  printf '%s\n' "     capture側: ${cn:-—}"
}

echo "########## AC. 連結底線是被設計的 ##########"
row "text-underline-offset"        'text-underline-offset'
row "text-decoration-thickness"    'text-decoration-thickness'
row "text-decoration-skip-ink"     'text-decoration-skip(-ink)?'
row "text-decoration-color"        'text-decoration-color'
echo
echo "########## AD. 字型替身的度量對齊 ##########"
row "size-adjust（@font-face）"     '\bsize-adjust'
row "ascent-override"              'ascent-override'
row "descent-override"             'descent-override'
row "line-gap-override"            'line-gap-override'
row "font-display"                 'font-display'
echo
echo "########## AE. 數字的排版 ##########"
row "font-variant-numeric"         'font-variant-numeric'
row "tnum/lnum/onum/zero/frac (ffs)" "[\"'](tnum|lnum|onum|pnum|zero|frac|case)[\"']" raw
echo
echo "########## AF. 原生控制項塗色與選取色 ##########"
row "accent-color"                 'accent-color'
row "::selection"                  '::(-moz-)?selection' raw
row "scrollbar-color"              'scrollbar-color'
echo
echo "########## AG. 混合模式 ##########"
row "mix-blend-mode"               'mix-blend-mode'
row "isolation"                    '\bisolation'
echo
echo "########## AH. 列印樣式 ##########"
row "@media print"                 '@media[^{]*\bprint\b' raw
row "@page"                        '@page' raw
row "break-inside/before/after"    'break-(inside|before|after)'
echo
echo "########## AI. 斷字 ##########"
row "hyphens"                      '(-webkit-)?hyphens'
row "hyphenate-character/limit"    'hyphenate-(character|limit-chars)'
echo
echo "########## AJ. 文字強調與裝飾線 ##########"
row "text-emphasis"                'text-emphasis(-style|-position)?'
row "text-decoration-style"        'text-decoration-style'
echo
echo "########## 對照組（證明尺沒壞） ##########"
row "line-height"                  'line-height'
row "border-radius"                'border-radius'
