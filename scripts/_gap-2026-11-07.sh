#!/usr/bin/env bash
# 2026-11-07 缺席維度量測（第八組新軸，BM～BS）
#
# 承 11-06：fragment-cloned 補滿後 `status.mjs --quota` 全滿；「未定義分類」只有
# unclassified／neobrutalism／framer-agency（後兩者 KNOWN-ISSUES 11-03 已查明刻意不入配額）。
# 已用 grep -ho '^row "[^"]*"' scripts/_gap*.sh scripts/_cand*.sh | sort -u 比對（約 290 列），以下軸**過去沒量過**：
#   BM. CSS 數學：步進函式 round()/mod()/rem()、三角 sin()/cos()/atan2()、指數 pow()/exp()/hypot()、abs()/sign()
#   BN. SVG 繪製屬性在 CSS 裡：fill / stroke / stroke-width / stroke-dasharray / vector-effect / currentColor
#   BO. 捲動驅動時間軸：animation-timeline / view-timeline / scroll-timeline / timeline-scope
#   BP. 字形渲染：text-rendering / -webkit-font-smoothing / font-smooth
#   BQ. 清單與編號：list-style-type 字串 / counter-set / ::marker content
#   BR. 錨定新語法：position-area / position-visibility
#   BS. View Transition 宣告：@view-transition / view-transition-name / view-transition-class
#
# 🔴 G-20：prop 模式排除 unset/initial/inherit/revert
# 🔴 G-200：這台儀器只看 captures/*/styles.css 文字，看不到 adoptedStyleSheets 與 JS 注入的 CSS
# 用法：bash scripts/_gap-2026-11-07.sh
cd "$(dirname "$0")/.." || exit 1
ROW_SRC=$(sed -n '/^row() {/,/^}/p' scripts/_gap-2026-10-22.sh)
eval "$ROW_SRC"

echo "=== 範圍：$(ls -d bundles/*/ | wc -l | tr -d ' ') bundle / $(ls captures/*/styles.css | wc -l | tr -d ' ') capture ==="
echo
echo "########## BM. CSS 數學函式 ##########"
row "round( / mod( / rem( 步進"       '[^a-z-](round|mod|rem)\((up|down|nearest|to-zero|[^)]{0,40},)' raw
row "sin( / cos( / tan( / atan2("     '[^a-z-](sin|cos|tan|asin|acos|atan|atan2)\(' raw
row "pow( / exp( / hypot( / sqrt("    '[^a-z-](pow|exp|hypot|sqrt|log)\(' raw
row "abs( / sign("                    '[^a-z-](abs|sign)\(' raw
echo
echo "########## BN. SVG 繪製屬性 ##########"
row "fill:"                           '[{;\s]fill'
row "stroke-width"                    'stroke-width'
row "stroke-dasharray / -dashoffset"  'stroke-dash(array|offset)'
row "vector-effect"                   'vector-effect'
row "currentColor"                    '[Cc]urrent[Cc]olor' raw
echo
echo "########## BO. 捲動驅動時間軸 ##########"
row "animation-timeline"              'animation-timeline'
row "view-timeline"                   'view-timeline(-name|-axis|-inset)?'
row "scroll-timeline"                 'scroll-timeline(-name|-axis)?'
row "timeline-scope"                  'timeline-scope'
echo
echo "########## BP. 字形渲染 ##########"
row "text-rendering"                  'text-rendering'
row "-webkit-font-smoothing"          '-webkit-font-smoothing'
echo
echo "########## BQ. 清單與編號 ##########"
row "list-style-type 字串"            'list-style(-type)?\s*:\s*"' raw
row "counter-set"                     'counter-set'
row "::marker"                        '::marker' raw
echo
echo "########## BR. 錨定新語法 ##########"
row "position-area / inset-area"      '(position|inset)-area'
row "position-visibility"             'position-visibility'
echo
echo "########## BS. View Transition ##########"
row "@view-transition"                '@view-transition' raw
row "view-transition-name"            'view-transition-name'
row "view-transition-class"           'view-transition-class'
echo
echo "########## 對照組 ##########"
row "line-height"                     'line-height'
