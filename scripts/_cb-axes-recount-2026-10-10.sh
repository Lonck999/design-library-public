#!/usr/bin/env bash
# 2026-10-10 🔴 重算本維度五個軸的「有效宣告」數（取代我自己手打的錯數字）
#
# ══════════════════════════════════════════════════════════════
# 🔴 這支存在的理由是我犯的一個錯，記下來比數字本身重要
# ══════════════════════════════════════════════════════════════
#
# 我在選站階段為了補 _gap2 沒量的軸，手打了一行 for 迴圈：
#
#     c=$(grep -rhoE "$p\s*:\s*[^;}]{0,40}" captures/*/styles.css | wc -l)
#
# 🔴 **它沒有 `grep -vcE ':\s*(unset|initial|inherit|revert)'`** ——
#    而 _gap2-2026-10-08.sh 每一個 row 都有（那是 G-20 的紅線）。
#
# 後果：我拿到 overflow-anchor「capture=61」並寫進 README，
# 說它是「capture 側量最大的真空缺」。逐站查證後：
#
#     含 unset 等展開值：61
#     🔴 有效宣告：      **5**（arena 1 / patternfly 3 / vercel 1，全是 none）
#
# ⇒ 其餘 56 處是 reset 樣式表的 `overflow-anchor: unset`。
# ⚠️ 方向特別糟：它讓「缺席維度」的 capture 側數字**虛高 12 倍**，
#    於是「其實沒人在用、只是被 reset 掉」會被我當成真實缺口。
#
# 🔴 而且我一度懷疑是 BSD grep 不支援 `\s`（已用
#    _cb-gapfilter-check-2026-10-10.sh 排除：它支援，_gap2 的數字可信）——
#    **壞的是我臨時寫的那一行，不是既有工具。**
#    ⇒ SOUL.md：臨時腳本的範圍與篩選條件要跟數字一起講出來。
#
# 用法：bash scripts/_cb-axes-recount-2026-10-10.sh
cd "$(dirname "$0")/.." || exit 1

echo "=== 範圍：$(ls -d bundles/*/ | wc -l | tr -d ' ') bundle / $(ls captures/*/styles.css | wc -l | tr -d ' ') capture ==="
echo "🔴 全部排除 unset/initial/inherit/revert（G-20）"
echo

row() {
  local label="$1" pat="$2"
  local b c
  b=$(grep -rhoE "$pat[[:space:]]*:[[:space:]]*[^;}]{0,60}" bundles/*/ --include=*.css 2>/dev/null \
      | grep -vcE ':[[:space:]]*(unset|initial|inherit|revert)')
  c=$(grep -rhoE "$pat[[:space:]]*:[[:space:]]*[^;}]{0,60}" captures/*/styles.css 2>/dev/null \
      | grep -vcE ':[[:space:]]*(unset|initial|inherit|revert)')
  # 原始值（含展開值）拿來對照，證明差距有多大
  local craw
  craw=$(grep -rhoE "$pat[[:space:]]*:[[:space:]]*[^;}]{0,60}" captures/*/styles.css 2>/dev/null | wc -l | tr -d ' ')
  local sites
  sites=$(for f in captures/*/styles.css; do
            h=$(grep -ohE "$pat[[:space:]]*:[[:space:]]*[^;}]{0,60}" "$f" 2>/dev/null \
                | grep -vcE ':[[:space:]]*(unset|initial|inherit|revert)')
            [ "$h" -gt 0 ] && echo "$(basename "$(dirname "$f")"):$h"
          done | sort -t: -k2 -rn | head -6 | tr '\n' ' ')
  printf '%-26s bundle=%-4s capture有效=%-4s (含展開值 %s)\n' "$label" "$b" "$c" "$craw"
  printf '%s\n' "    capture 側: ${sites:-— 無}"
}

echo "########## 核心軸 ##########"
row "① overscroll-behavior"  'overscroll-behavior(-[a-z]+)?'
row "② overflow-anchor"      'overflow-anchor'
row "③ scrollbar-gutter"     'scrollbar-gutter'
echo
echo "########## 配套軸 ##########"
row "④ scroll-padding"       'scroll-padding(-[a-z-]+)?'
row "④ scroll-margin"        'scroll-margin(-[a-z-]+)?'
row "⑤ overflow-clip-margin" 'overflow-clip-margin'
echo
echo "########## 對照組（證明尺沒壞）##########"
row "line-height"            'line-height'
row "border-radius"          'border-radius'
