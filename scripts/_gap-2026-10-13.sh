#!/usr/bin/env bash
# 2026-10-13 缺席維度量測：承 10-08 第二輪的提問方式（G-170）
#
# 🔴 不問「哪個新規格很酷」，改問「capture 側有真實訊號、而 bundle 側是 0」。
#   今晚 _gap2-2026-10-08.sh 重跑（62 bundle / 73 capture）印出六個真空缺：
#     text-underline-position  bundle=0 capture=8   ← 量太小且是 CJK 底線位置（cjk-* 已兩格）
#     background-blend-mode    bundle=0 capture=10  ← 🔴 G-20 已三度確認多為 all:unset 展開
#     masonry                  bundle=0 capture=13  ← 規格未定案（Chrome 要旗標）
#     margin-trim              bundle=0 capture=13
#     contain-intrinsic-size   bundle=0 capture=19  ← 本輪叢集
#     content-visibility       bundle=0 capture=22  ← 本輪叢集
#     anchor-size(             bundle=0 capture=10  ← anchored-overlay 已滿額且該網域兩度否決
#
# ✅ 本輪挑的叢集是「**渲染工作量的邊界由 CSS 宣告**」：
#   contain / content-visibility / contain-intrinsic-size / will-change
#   —— 它不是新規格（content-visibility 2020 起、contain 2019 起），
#   而是「真實網站在用、而本庫 62 份一份都沒講」的那種缺口。
#
# 🔴 G-20：prop 模式一律排除 unset/initial/inherit/revert 的展開值
# 用法：bash scripts/_gap-2026-10-13.sh
cd "$(dirname "$0")/.." || exit 1

echo "=== 範圍：$(ls -d bundles/*/ | wc -l | tr -d ' ') bundle / $(ls captures/*/styles.css | wc -l | tr -d ' ') capture ==="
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
    printf '🔴 %-32s bundle=%-4s capture=%-5s\n' "$label" "$b" "$c"
  else
    printf '   %-32s bundle=%-4s capture=%-5s  (不是缺口)\n' "$label" "$b" "$c"
  fi
  printf '%s\n' "     bundle側: ${bn:-— (真空缺)}"
  printf '%s\n' "     capture側: ${cn:-—}"
}

echo "########## R. 渲染工作量的邊界（containment） ##########"
row "contain"                   'contain'
row "↳contain: layout/paint/size"  'contain\s*:\s*[^;}]*(layout|paint|size|strict|content)' raw
row "content-visibility"        'content-visibility'
row "contain-intrinsic-size"    'contain-intrinsic-(size|width|height|block-size|inline-size)'
row "will-change"               'will-change'
row "@container（已被佔用，對照）" '@container' raw
echo
echo "########## 對照組（證明尺沒壞） ##########"
row "line-height"               'line-height'
