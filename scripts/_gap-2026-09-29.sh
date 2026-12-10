#!/usr/bin/env bash
# _gap-2026-09-29.sh — 量「下一個整個空掉的表達維度」
#
# 背景：2026-09-29 時 24 類中三格缺 1（anchored-overlay / form-stateful /
# vertical-writing），但三格都已實測判定「找不到誠實的第 2 份」
# （G-124；anchored-overlay 已四度維持）。依 G-19/G-25 改問缺席維度。
#
# 本次候選的五個軸（各自問「bundles 側是不是 0」）：
#   A 計算色彩   relative color syntax rgb(from …) / color-mix() / oklch 推導
#   B 紙張版面   @page / break-* / paged media
#   C 具型別變數 @property + 可插值的自訂屬性
#   D 非矩形版面 shape-outside / clip-path 參與版面而非裝飾
#   E CSS 輪播   ::scroll-button / ::scroll-marker / scroll-snap 群組
#
# 判準：只算「有真正值的宣告」，排除 unset/initial/revert/inherit
#      （G-20：all: unset 會把一堆屬性展開成假陽性）。
set -u
cd "$(dirname "$0")/.." || exit 1

BUNDLE_CSS=$(find bundles -name '*.css' -not -path '*/node_modules/*' 2>/dev/null)
CAP_CSS=$(find captures -name '*.css' -o -name 'page.html' 2>/dev/null)

count() {   # $1=正則  $2=檔案清單
  local re="$1"; shift
  local n=0
  for f in $@; do
    n=$(( n + $(grep -oE "$re" "$f" 2>/dev/null \
        | grep -vE ':\s*(unset|initial|revert|revert-layer|inherit)' \
        | wc -l | tr -d ' ') ))
  done
  echo "$n"
}

row() {  # $1=標籤 $2=正則
  printf '  %-26s bundles → %-6s captures → %s\n' \
    "$1" "$(count "$2" "$BUNDLE_CSS")" "$(count "$2" "$CAP_CSS")"
}

echo "A 計算色彩 ------------------------------------------------"
row 'rgb(from / hsl(from'   '(rgb|hsl|oklch|oklab|lch|lab|color)\(\s*from[[:space:]]'
row 'color-mix('            'color-mix\('
row 'oklch('                'oklch\('
row 'light-dark('           'light-dark\('

echo "B 紙張版面 ------------------------------------------------"
row '@page'                 '@page[[:space:]{:]'
row 'break-inside/after'    'break-(inside|after|before)[[:space:]]*:[[:space:]]*[a-z]'
row 'widows/orphans'        '(widows|orphans)[[:space:]]*:[[:space:]]*[0-9]'
row '@media print'          '@media[^{]*\bprint\b'

echo "C 具型別變數 ----------------------------------------------"
row '@property'             '@property[[:space:]]+--'
row 'syntax: <angle> 等'    'syntax[[:space:]]*:[[:space:]]*.<'

echo "D 非矩形版面 ----------------------------------------------"
row 'shape-outside'         'shape-outside[[:space:]]*:[[:space:]]*[a-z(]'
row 'shape-margin'          'shape-margin[[:space:]]*:[[:space:]]*[0-9.]'
row 'clip-path'             'clip-path[[:space:]]*:[[:space:]]*[a-z(]'

echo "E CSS 輪播 ------------------------------------------------"
row '::scroll-button'       '::scroll-button'
row '::scroll-marker'       '::scroll-marker'
row 'scroll-snap-type'      'scroll-snap-type[[:space:]]*:[[:space:]]*[a-z]'
row 'overflow: auto 群組'   'scroll-snap-align[[:space:]]*:[[:space:]]*[a-z]'
