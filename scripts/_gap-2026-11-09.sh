#!/usr/bin/env bash
# 2026-11-09 缺席維度量測（第九組新軸，BT～CA）
#
# 承 11-08：css-painted-icon 補滿後 `status.mjs --quota` 全滿。
# 已用 grep -ho '^row "[^"]*"' scripts/_gap*.sh scripts/_cand*.sh | sort -u 比對（約 300 列），以下軸**過去沒量過**：
#   BT. 緩動函式：linear( 多停點（彈簧）/ steps( / cubic-bezier(
#   BU. 媒體查詢範圍語法：(width >= …) / (400px <= width <= …)
#   BV. 濾鏡：drop-shadow( / filter: url(#svg)
#   BW. 遮罩合成：mask-composite / -webkit-mask-composite
#   BX. 3D 背面：backface-visibility / transform-style
#   BY. :nth-child(… of S)
#   BZ. @font-face 範圍：font-weight: 100 900 / font-style: oblique 範圍
#   CA. 動畫控制：animation-play-state / animation-delay 負值 / animation-fill-mode
#
# 🔴 G-20：prop 模式排除 unset/initial/inherit/revert
# 🔴 G-200：這台儀器只看 captures/*/styles.css 文字，看不到 adoptedStyleSheets 與 JS 注入的 CSS
# 用法：bash scripts/_gap-2026-11-09.sh
cd "$(dirname "$0")/.." || exit 1
ROW_SRC=$(sed -n '/^row() {/,/^}/p' scripts/_gap-2026-10-22.sh)
eval "$ROW_SRC"

echo "=== 範圍：$(ls -d bundles/*/ | wc -l | tr -d ' ') bundle / $(ls captures/*/styles.css | wc -l | tr -d ' ') capture ==="
echo
echo "########## BT. 緩動函式 ##########"
row "linear( 多停點"                   'linear\([^)]*,[^)]*,[^)]*\)' raw
row "steps("                           '[^a-z-]steps\(' raw
row "cubic-bezier("                    'cubic-bezier\(' raw
echo
echo "########## BU. 媒體查詢範圍語法 ##########"
row "(width >= / <= …)"                '\((min-|max-)?(width|height|inline-size)\s*[<>]=?' raw
row "(… <= width <= …)"                '[0-9a-z]\s*<=?\s*(width|height)\s*<=?' raw
echo
echo "########## BV. 濾鏡 ##########"
row "drop-shadow("                     'drop-shadow\(' raw
row "filter: url("                     'filter\s*:\s*url\(' raw
echo
echo "########## BW. 遮罩合成 ##########"
row "mask-composite"                   '(-webkit-)?mask-composite'
echo
echo "########## BX. 3D 背面 ##########"
row "backface-visibility"              '(-webkit-)?backface-visibility'
row "transform-style"                  'transform-style'
echo
echo "########## BY. :nth-child(of S) ##########"
row ":nth-child(… of S)"               ':nth-(last-)?child\([^)]* of ' raw
echo
echo "########## BZ. @font-face 範圍 ##########"
row "font-weight 範圍（100 900）"      'font-weight\s*:\s*[0-9]{3}\s+[0-9]{3}' raw
row "font-style: oblique 範圍"         'font-style\s*:\s*oblique\s+-?[0-9]' raw
echo
echo "########## CA. 動畫控制 ##########"
row "animation-play-state"             'animation-play-state'
row "animation-delay 負值"             'animation-delay\s*:\s*-' raw
row "animation-fill-mode"              'animation-fill-mode'
echo
echo "########## 對照組 ##########"
row "line-height"                      'line-height'
