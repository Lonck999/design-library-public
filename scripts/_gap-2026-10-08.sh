#!/usr/bin/env bash
# 2026-10-08 缺席維度量測：四個新候選叢集
#
# 為什麼今晚又改問缺席維度（G-19/G-25）：
#   status.mjs --quota 四格缺 1，四格全部已被實測封鎖並寫進 BACKLOG：
#     form-stateful           09-28 實測 8 個 classless 框架（picocss 用 aria-invalid ＝定義排除）
#     vertical-writing        09-28 實測 30 個日文站，只有 iwanami 真的渲染直排
#     metric-derived-spacing  10-04/10-06 兩度掃 100+ 站，補空洞軸最高只到「試用」
#     cjk-line-breaking       10-06 掃 30 站，核心軸非零 5 站除 ics.media 全不合格
#   而 10-07 的四個候選叢集也已結案：
#     D(@scope) 34 站全 0／G(shape-outside) 25 站僅 1 站且是試用 → 兩者皆寫進 BACKLOG 封鎖
#     E(scroll-state) bundle=9~13／F(內容決定端點) bundle=1~11 → 🔴 不是缺席維度，已被
#       agent-reel / relay-passage / snap-compass / transit-sequence 涵蓋
#
# 本次四個候選叢集（延續「這個決定在誰手上」的提問方式）：
#   H. 焦點順序由版面決定 —— reading-flow / reading-order（視覺順序 vs DOM 順序脫鉤）
#   I. 符號與編號由 CSS 的計數器系統產生 —— @counter-style / counters() / target-counter()
#   J. 顏色由 CSS 算出來而非作者挑 —— color-mix() / contrast-color() / 色域查詢
#   K. 條件與函式寫在 CSS 裡 —— @function / if() / sibling-index() —— 2025 最新一批
#
# 🔴 G-20：prop 模式一律排除 unset/initial/inherit/revert 的展開值
# 🔴 函式類用「函式名 + 左括號」當 pattern，不要只抓名字
# 🔴 at-rule 類要連條件一起抓
#
# 用法：bash scripts/_gap-2026-10-08.sh
cd "$(dirname "$0")/.." || exit 1

echo "=== 範圍：$(ls -d bundles/*/ | wc -l | tr -d ' ') bundle / $(ls captures/*/styles.css | wc -l | tr -d ' ') capture ==="
echo

# $1 標籤  $2 pattern  $3 mode(prop|raw)
row() {
  local label="$1" pat="$2" mode="${3:-prop}"
  local b c bn cn
  if [ "$mode" = "prop" ]; then
    b=$(grep -rhoE "$pat\s*:\s*[^;}]{0,60}" bundles/*/ --include=*.css 2>/dev/null | grep -vcE ':\s*(unset|initial|inherit|revert)')
    c=$(grep -rhoE "$pat\s*:\s*[^;}]{0,60}" captures/*/styles.css 2>/dev/null | grep -vcE ':\s*(unset|initial|inherit|revert)')
    bn=$(for d in bundles/*/; do
          h=$(grep -rhoE "$pat\s*:\s*[^;}]{0,60}" "$d" --include=*.css 2>/dev/null | grep -vcE ':\s*(unset|initial|inherit|revert)')
          [ "$h" -gt 0 ] && echo "$(basename "$d"):$h"
        done | sort -t: -k2 -rn | head -6 | tr '\n' ' ')
    cn=$(for f in captures/*/styles.css; do
          h=$(grep -ohE "$pat\s*:\s*[^;}]{0,60}" "$f" 2>/dev/null | grep -vcE ':\s*(unset|initial|inherit|revert)')
          [ "$h" -gt 0 ] && echo "$(basename "$(dirname "$f")"):$h"
        done | sort -t: -k2 -rn | head -6 | tr '\n' ' ')
  else
    b=$(grep -rhoE "$pat" bundles/*/ --include=*.css 2>/dev/null | wc -l | tr -d ' ')
    c=$(grep -rhoE "$pat" captures/*/styles.css 2>/dev/null | wc -l | tr -d ' ')
    bn=$(for d in bundles/*/; do
          h=$(grep -rhoE "$pat" "$d" --include=*.css 2>/dev/null | wc -l | tr -d ' ')
          [ "$h" -gt 0 ] && echo "$(basename "$d"):$h"
        done | sort -t: -k2 -rn | head -6 | tr '\n' ' ')
    cn=$(for f in captures/*/styles.css; do
          h=$(grep -ohE "$pat" "$f" 2>/dev/null | wc -l | tr -d ' ')
          [ "$h" -gt 0 ] && echo "$(basename "$(dirname "$f")"):$h"
        done | sort -t: -k2 -rn | head -6 | tr '\n' ' ')
  fi
  printf '%-32s bundle=%-5s capture=%-5s\n' "$label" "$b" "$c"
  printf '%s\n' "    bundle側: ${bn:-—}"
  printf '%s\n' "    capture側: ${cn:-—}"
}

echo "########## H. 焦點順序由版面決定（不是 DOM 順序、不是 tabindex） ##########"
row "reading-flow"              'reading-flow'
row "reading-order"             'reading-order'
row "order (flex/grid 重排)"     'order'
row "tabindex 正值（對照：手設）" 'tabindex=.[1-9]' raw
echo
echo "########## I. 符號與編號由 CSS 計數器系統產生 ##########"
row "@counter-style"            '@counter-style\b' raw
row "counters( 嵌套編號"         'counters\(' raw
row "counter-reset"             'counter-reset'
row "counter-increment"         'counter-increment'
row "target-counter("           'target-counter\(' raw
row "string-set / content:string" 'string-set|content\s*:\s*[^;}]*string\(' raw
row "::marker"                  '::marker' raw
row "symbols("                  'symbols\(' raw
echo
echo "########## J. 顏色由 CSS 算出來而非作者挑 ##########"
row "color-mix("                'color-mix\(' raw
row "contrast-color("           'contrast-color\(' raw
row "light-dark("               'light-dark\(' raw
row "relative color (from)"     'oklch\(\s*from|oklab\(\s*from|hsl\(\s*from|rgb\(\s*from|color\(\s*from' raw
row "color-gamut 查詢"           'color-gamut\s*:' raw
row "dynamic-range 查詢"         'dynamic-range\s*:' raw
echo
echo "########## K. 條件與函式寫在 CSS 裡（2025 最新一批） ##########"
row "@function"                 '@function\b' raw
row "if("                       '[^-a-z]if\(' raw
row "sibling-index("            'sibling-index\(' raw
row "sibling-count("            'sibling-count\(' raw
row "@property"                 '@property\b' raw
row "attr() 帶型別"              'attr\([^)]*\btype\(|attr\([^)]*,\s*[a-z-]+,' raw
echo
echo "########## 對照組（證明尺沒壞） ##########"
row "line-height"               'line-height'
row "border-radius"             'border-radius'
row "content:"                  'content'
