#!/usr/bin/env bash
# _gap2-2026-09-29.sh — 第二批缺席維度候選
# 第一批（_gap-2026-09-29.sh）結論：
#   D 非矩形版面  bundles 0，但 captures 真值只有 5 處 polygon（35/40 是 unset）
#                 且那 3 站 chriscoyier / oatly / yale-art 有兩站已收錄 → 來源太薄
#   E CSS 輪播    captures 的 5 處全是 nerdy.dev 文件裡的 <code> 文字，不是樣式
#   B 紙張版面    不是空的（latex-manuscript 有 widows/orphans、typeset-flow 有 @page）
# → 改問下列五軸。
set -u
cd "$(dirname "$0")/.." || exit 1

BUNDLE_CSS=$(find bundles -name '*.css' -not -path '*/node_modules/*' 2>/dev/null)
CAP_CSS=$(find captures -name '*.css' -o -name 'page.html' 2>/dev/null)

count() {
  local re="$1"; shift
  local n=0
  for f in $@; do
    n=$(( n + $(grep -oE "$re" "$f" 2>/dev/null \
        | grep -vE ':\s*(unset|initial|revert|revert-layer|inherit)' \
        | wc -l | tr -d ' ') ))
  done
  echo "$n"
}
row() { printf '  %-28s bundles → %-6s captures → %s\n' "$1" "$(count "$2" "$BUNDLE_CSS")" "$(count "$2" "$CAP_CSS")"; }

echo "F 微排版（OpenType 與斷行）--------------------------------"
row 'font-feature-settings'   'font-feature-settings[[:space:]]*:[[:space:]]*["a-z]'
row 'font-variant-numeric'    'font-variant-numeric[[:space:]]*:[[:space:]]*[a-z]'
row 'font-variant-ligatures'  'font-variant-(ligatures|alternates|caps)[[:space:]]*:[[:space:]]*[a-z]'
row 'hanging-punctuation'     'hanging-punctuation[[:space:]]*:[[:space:]]*[a-z]'
row 'text-wrap: balance/pretty' 'text-wrap[^:]*:[[:space:]]*(balance|pretty|stable)'
row 'initial-letter'          'initial-letter[[:space:]]*:[[:space:]]*[0-9]'
row 'font-kerning / optical'  '(font-kerning|font-optical-sizing)[[:space:]]*:[[:space:]]*[a-z]'

echo "G subgrid / masonry ---------------------------------------"
row 'grid-template-*: subgrid' 'grid-template-(rows|columns)[[:space:]]*:[[:space:]]*subgrid'
row 'masonry'                  'grid-template-rows[[:space:]]*:[[:space:]]*masonry'

echo "H 使用者偏好適配 -------------------------------------------"
row 'prefers-reduced-motion'  'prefers-reduced-motion'
row 'prefers-contrast'        'prefers-contrast'
row 'forced-colors'           'forced-colors'
row 'Highlight/CanvasText 等'  '(CanvasText|LinkText|ButtonText|Highlight)[[:space:];)]'
row 'prefers-reduced-data'    'prefers-reduced-(data|transparency)'

echo "I 容器查詢 ------------------------------------------------"
row '@container'              '@container[[:space:]]'
row 'container-type'          'container-type[[:space:]]*:[[:space:]]*[a-z]'
row 'cqw/cqi/cqb 單位'         '[0-9.]+cq[wibhmin]'
row 'style() 查詢'             '@container[^{]*style\('

echo "J 動態範圍與媒體 ------------------------------------------"
row 'dynamic-range / HDR'     '(dynamic-range|video-dynamic-range)'
row 'image-set'               'image-set\('
row 'aspect-ratio'            'aspect-ratio[[:space:]]*:[[:space:]]*[0-9a-z]'
