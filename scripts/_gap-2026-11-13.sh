#!/usr/bin/env bash
# 2026-11-13 缺席維度量測（第十組新軸，CB～CL）
#
# 承 11-12：spring-eased 補滿後 `status.mjs --quota` 全滿。
# 已用 grep -ho '^row "[^"]*"' scripts/_gap*.sh scripts/_cand*.sh | sort -u 比對，以下軸**過去沒量過**：
#   CB. 字距：letter-spacing 負 em／letter-spacing 走 var() 或 calc()
#   CC. 疊層序：z-index 走 var()／z-index ≥ 1000 字面值
#   CD. 漸層邊框：background-origin: border-box／background-clip 多層 padding-box, border-box
#   CE. 髮絲線：0.5px 邊框／@media (min-resolution | -webkit-min-device-pixel-ratio)
#   CF. 觸控：-webkit-tap-highlight-color／text-size-adjust
#   CG. 文字裝飾：text-decoration-line／text-decoration 帶 wavy|dotted|dashed|double
#   CH. 動作時長 token：transition-duration: var(／transition-delay
#   CI. 字填色：-webkit-text-fill-color
#   CJ. 列印色：print-color-adjust
#   CK. overflow-anchor
#   CL. zoom
#
# 🔴 G-20：prop 模式排除 unset/initial/inherit/revert
# 🔴 G-200：這台儀器只看 captures/*/styles.css 文字，看不到 adoptedStyleSheets 與 JS 注入的 CSS
# ⚠️ 樣式以 `-` 開頭會被 grep 當成選項 ⇒ 靜默回 0。一律寫成 `[-]webkit-…`（11-13 第一輪就中了兩條）
# 用法：bash scripts/_gap-2026-11-13.sh
cd "$(dirname "$0")/.." || exit 1
ROW_SRC=$(sed -n '/^row() {/,/^}/p' scripts/_gap-2026-10-22.sh)
eval "$ROW_SRC"

echo "=== 範圍：$(ls -d bundles/*/ | wc -l | tr -d ' ') bundle / $(ls captures/*/styles.css | wc -l | tr -d ' ') capture ==="
echo
echo "########## CB. 字距 ##########"
row "letter-spacing 負 em"               'letter-spacing\s*:\s*-[0-9.]+em' raw
row "letter-spacing var()/calc()"        'letter-spacing\s*:\s*(var|calc|clamp)\(' raw
echo
echo "########## CC. 疊層序 ##########"
row "z-index: var("                      'z-index\s*:\s*var\(' raw
row "z-index ≥1000 字面值"              'z-index\s*:\s*[0-9]{4,}' raw
echo
echo "########## CD. 漸層邊框 ##########"
row "background-origin: border-box"      'background-origin\s*:\s*border-box' raw
row "background-clip 多層 pad,border"    'background-clip\s*:\s*padding-box\s*,\s*border-box' raw
echo
echo "########## CE. 髮絲線 ##########"
row "0.5px 邊框"                         'border[a-z-]*\s*:\s*\.?0?\.5px' raw
row "@media resolution / dpr"           '(min-resolution|device-pixel-ratio)' raw
echo
echo "########## CF. 觸控 ##########"
row "-webkit-tap-highlight-color"        '[-]webkit-tap-highlight-color'
row "text-size-adjust"                   '(-webkit-)?text-size-adjust'
echo
echo "########## CG. 文字裝飾 ##########"
row "text-decoration-line"               'text-decoration-line'
row "decoration wavy/dotted/dashed/double" 'text-decoration[a-z-]*\s*:[^;}]*(wavy|dotted|dashed|double)' raw
echo
echo "########## CH. 動作時長 token ##########"
row "transition-duration: var("          'transition-duration\s*:\s*var\(' raw
row "transition-delay"                   'transition-delay'
echo
echo "########## CI. 字填色 ##########"
row "-webkit-text-fill-color"            '[-]webkit-text-fill-color'
echo
echo "########## CJ. 列印色 ##########"
row "print-color-adjust"                 '(-webkit-)?print-color-adjust'
echo
echo "########## CK / CL ##########"
row "overflow-anchor"                    'overflow-anchor'
row "zoom"                               '[^a-z-]zoom\s*:\s*[0-9.]' raw
echo
echo "########## 對照組 ##########"
row "line-height"                        'line-height'
