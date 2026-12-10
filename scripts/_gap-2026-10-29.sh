#!/usr/bin/env bash
# 2026-10-29 缺席維度量測（第五組新軸，AR～AX）
#
# 承 10-26：AK 做成 overflow-truncated（滿額），metric-derived-spacing 10-28 補滿。
# 剩兩格配額缺口（vertical-writing / cjk-line-breaking）BACKLOG 09-28／10-06 實測封鎖。
# 已用 grep '^row "' scripts/_gap*.sh 比對全部既有 row，以下軸**過去沒量過**：
#   AR. 多欄排版（column-count / column-width / columns / column-rule / column-span）
#   AS. 字身描邊與剪裁文字（-webkit-text-stroke / background-clip:text / paint-order）
#   AT. CSS 畫的圖樣底紋（repeating-*-gradient / conic-gradient）
#   AU. 動線路徑（offset-path / offset-distance）
#   AV. 印刷字形變體（font-variant-caps / small-caps / quotes / text-indent / font-variant-east-asian）
#   AW. 邊框圖像（border-image / mask-border / outline-offset）
#   AX. 字影（text-shadow）/ tab-size
#
# 🔴 G-20：prop 模式排除 unset/initial/inherit/revert
# 用法：bash scripts/_gap-2026-10-29.sh
cd "$(dirname "$0")/.." || exit 1
ROW_SRC=$(sed -n '/^row() {/,/^}/p' scripts/_gap-2026-10-22.sh)
eval "$ROW_SRC"

echo "=== 範圍：$(ls -d bundles/*/ | wc -l | tr -d ' ') bundle / $(ls captures/*/styles.css | wc -l | tr -d ' ') capture ==="
echo
echo "########## AR. 多欄 ##########"
row "column-count"                 'column-count'
row "column-width"                 'column-width'
row "columns 簡寫"                 '(^|[;{ ])columns'
row "column-rule"                  'column-rule(-[a-z]+)?'
row "column-span"                  'column-span'
row "column-fill"                  'column-fill'
echo
echo "########## AS. 描邊／剪裁文字 ##########"
row "-webkit-text-stroke"          '-webkit-text-stroke(-[a-z]+)?'
row "background-clip: text"        '(-webkit-)?background-clip\s*:\s*text' raw
row "paint-order"                  'paint-order'
echo
echo "########## AT. CSS 圖樣底紋 ##########"
row "repeating-linear-gradient("   'repeating-linear-gradient\(' raw
row "repeating-radial-gradient("   'repeating-radial-gradient\(' raw
row "conic-gradient("              '(repeating-)?conic-gradient\(' raw
echo
echo "########## AU. 動線路徑 ##########"
row "offset-path"                  'offset-path'
row "offset-distance"              'offset-distance'
echo
echo "########## AV. 印刷字形變體 ##########"
row "font-variant-caps"            'font-variant-caps'
row "small-caps（任何寫法）"       '(all-)?small-caps' raw
row "quotes"                       '(^|[;{ ])quotes'
row "open-quote/close-quote"       '(open|close)-quote' raw
row "text-indent"                  'text-indent'
row "font-variant-east-asian"      'font-variant-east-asian'
row "font-variant-position"        'font-variant-position'
echo
echo "########## AW. 邊框圖像 ##########"
row "border-image"                 'border-image(-[a-z]+)?'
row "mask-border"                  'mask-border(-[a-z]+)?'
row "outline-offset"               'outline-offset'
echo
echo "########## AX. 其他 ##########"
row "text-shadow"                  'text-shadow'
row "tab-size"                     '(-moz-)?tab-size'
row "font-stretch / font-width"    'font-(stretch|width)'
echo
echo "########## 對照組 ##########"
row "line-height"                  'line-height'
