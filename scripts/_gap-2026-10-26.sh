#!/usr/bin/env bash
# 2026-10-26 缺席維度量測（第四組新軸，AK～AQ）
#
# 承 10-22：AC～AJ 八組，AD 做成 metric-matched-fallback、AH 做成 print-adaptive（皆滿額）。
# 三格配額缺口（vertical-writing / metric-derived-spacing / cjk-line-breaking）
# BACKLOG 09-28／10-04／10-06 皆已實測封鎖，10-19／10-22 維持 ⇒ 依 G-19/G-25 改問缺席維度。
#
# 挑軸原則沿用 10-19：「它取代了一段本來要手寫 JS 的做法」且不是新規格。
# 已用 search_files 比對 _gap*.sh 全部 row，以下軸**過去沒量過**：
#   AK. 截斷由 CSS 決定（line-clamp / text-overflow，取代 JS 數字數截字）
#   AL. 錨點落點（scroll-margin / scroll-padding，取代 JS 算 sticky header offset）
#   AM. 捲動吸附（scroll-snap-*，取代 JS 輪播套件）
#   AN. 功能偵測（@supports，取代 Modernizr 加 class）
#   AO. 鍵盤焦點範圍（:focus-within / :focus-visible，取代 JS focus/blur 加 class）
#   AP. 目標狀態（:target / scroll-behavior，取代 JS hash router 高亮）
#   AQ. 裝置／顯示模式（display-mode / orientation / image-set）
#
# 🔴 G-20：prop 模式排除 unset/initial/inherit/revert
# 用法：bash scripts/_gap-2026-10-26.sh
cd "$(dirname "$0")/.." || exit 1
ROW_SRC=$(sed -n '/^row() {/,/^}/p' scripts/_gap-2026-10-22.sh)
eval "$ROW_SRC"

echo "=== 範圍：$(ls -d bundles/*/ | wc -l | tr -d ' ') bundle / $(ls captures/*/styles.css | wc -l | tr -d ' ') capture ==="
echo
echo "########## AK. 截斷 ##########"
row "line-clamp"                   '(-webkit-)?line-clamp'
row "text-overflow"                'text-overflow'
row "-webkit-box-orient"           '-webkit-box-orient'
echo
echo "########## AL. 錨點落點 ##########"
row "scroll-margin"                'scroll-margin(-top|-block|-block-start)?'
row "scroll-padding"               'scroll-padding(-top|-block|-block-start)?'
echo
echo "########## AM. 捲動吸附 ##########"
row "scroll-snap-type"             'scroll-snap-type'
row "scroll-snap-align"            'scroll-snap-align'
row "scroll-snap-stop"             'scroll-snap-stop'
echo
echo "########## AN. 功能偵測 ##########"
row "@supports"                    '@supports\b' raw
row "@supports not"                '@supports\s+not\b' raw
row "@supports selector("          '@supports[^{]*selector\(' raw
echo
echo "########## AO. 焦點範圍 ##########"
row ":focus-within"                ':focus-within' raw
row ":focus-visible"               ':focus-visible' raw
echo
echo "########## AP. 目標狀態 ##########"
row ":target"                      ':target\b' raw
row "scroll-behavior"              'scroll-behavior'
echo
echo "########## AQ. 裝置／顯示模式 ##########"
row "display-mode"                 'display-mode\s*:' raw
row "orientation"                  '\(\s*orientation\s*:' raw
row "image-set("                   'image-set\(' raw
row "resize"                       '(^|[;{ ])resize'
row "user-select"                  '(-webkit-)?user-select'
echo
echo "########## 對照組 ##########"
row "line-height"                  'line-height'
row "border-radius"                'border-radius'
