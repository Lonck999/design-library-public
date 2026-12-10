#!/usr/bin/env bash
# 2026-11-03 缺席維度量測（第六組新軸，AY～BE）
#
# 承 11-02：render-contained 補滿後 `status.mjs --quota` 全滿；
# 「未定義分類」剩 neobrutalism（capture 已由 press-block 消化、計入 brutalism）
# 與 framer-agency（omnira 四頁，Lonck 09-09 指定的詳查，不是配額格）。
# 已用 grep -ho '^row "[^"]*"' scripts/_gap*.sh scripts/_cand*.sh 比對，以下軸**過去沒量過**：
#   AY. Web Components 樣式邊界（::part / :host / ::slotted / :defined / :state）
#   AZ. 字型拼裝（unicode-range / @font-feature-values / font-variant-alternates）
#   BA. 對齊與字間（text-align-last / text-justify / word-spacing / letter-spacing）
#   BB. 空白與斷字（white-space-collapse / overflow-wrap / white-space: pre*）
#   BC. 指標回饋（cursor 自訂 / pointer-events）
#   BD. 腳本狀態查詢（@media (scripting / update)）
#   BE. 動畫合成（animation-composition / animation-range / @keyframes 數）
#
# 🔴 G-20：prop 模式排除 unset/initial/inherit/revert
# 用法：bash scripts/_gap-2026-11-03.sh
cd "$(dirname "$0")/.." || exit 1
ROW_SRC=$(sed -n '/^row() {/,/^}/p' scripts/_gap-2026-10-22.sh)
eval "$ROW_SRC"

echo "=== 範圍：$(ls -d bundles/*/ | wc -l | tr -d ' ') bundle / $(ls captures/*/styles.css | wc -l | tr -d ' ') capture ==="
echo
echo "########## AY. Web Components 樣式邊界 ##########"
row "::part("                      '::part\(' raw
row ":host"                        ':host(-context)?\b' raw
row "::slotted("                   '::slotted\(' raw
row ":defined"                     ':defined\b' raw
row ":state("                      ':state\(' raw
echo
echo "########## AZ. 字型拼裝 ##########"
row "unicode-range"                'unicode-range'
row "@font-feature-values"         '@font-feature-values' raw
row "font-variant-alternates"      'font-variant-alternates'
echo
echo "########## BA. 對齊與字間 ##########"
row "text-align-last"              'text-align-last'
row "text-justify"                 'text-justify'
row "word-spacing"                 'word-spacing'
row "text-align: justify"          'text-align\s*:\s*justify' raw
echo
echo "########## BB. 空白與斷字 ##########"
row "white-space-collapse"         'white-space-collapse'
row "overflow-wrap / word-wrap"    '(overflow-wrap|word-wrap)'
row "white-space: pre-*"           'white-space\s*:\s*(pre|break-spaces)' raw
echo
echo "########## BC. 指標回饋 ##########"
row "cursor: url("                 'cursor\s*:\s*url\(' raw
row "cursor 非 pointer/default"    'cursor\s*:\s*(grab|grabbing|not-allowed|help|wait|progress|zoom-in|zoom-out|col-resize|row-resize|ew-resize|ns-resize|crosshair|cell|copy|move|context-menu|text|vertical-text|alias|no-drop)' raw
row "pointer-events"               'pointer-events'
echo
echo "########## BD. 腳本狀態查詢 ##########"
row "@media (scripting"            'scripting\s*:' raw
row "@media (update"               '\(update\s*:' raw
row ".no-js / .js 前綴"            '\.(no-js|js-enabled|has-js)\b' raw
echo
echo "########## BE. 動畫合成 ##########"
row "animation-composition"        'animation-composition'
row "animation-range"              'animation-range'
row "@keyframes"                   '@keyframes' raw
echo
echo "########## 對照組 ##########"
row "line-height"                  'line-height'
