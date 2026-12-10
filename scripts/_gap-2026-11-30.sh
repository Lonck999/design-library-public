#!/usr/bin/env bash
# 2026-11-30 缺席維度量測 —— 承 11-29 count-adaptive 2/2 後配額全滿
#   （G-201：未定義分類先看 status.mjs --quota 下半）
# 🔴 G-200：只看 captures/*/styles.css 文字，看不到 adoptedStyleSheets 與 JS 注入的 CSS
# 用法：bash scripts/_gap-2026-11-30.sh
cd "$(dirname "$0")/.." || exit 1
ROW_SRC=$(sed -n '/^row() {/,/^}/p' scripts/_gap-2026-10-22.sh)
eval "$ROW_SRC"
echo "=== 範圍：$(ls -d bundles/*/ | wc -l | tr -d ' ') bundle / $(ls captures/*/styles.css | wc -l | tr -d ' ') capture ==="
row ":focus-visible" ':focus-visible' raw
row "font-variant-numeric" 'font-variant-numeric'
row "tabular-nums" 'tabular-nums' raw
row "aspect-ratio" 'aspect-ratio'
row "object-fit" 'object-fit'
row "object-position" 'object-position'
row "::marker" '::marker' raw
row "::selection" '::selection' raw
row "mix-blend-mode" 'mix-blend-mode'
row "mask-image" '(-webkit-)?mask-image'
row "counter-reset" 'counter-reset'
row "counter-increment" 'counter-increment'
row "counter(" 'counters?\(' raw
row "caret-color" 'caret-color'
row "accent-color" 'accent-color'
row "image-set(" 'image-set\(' raw
row "allow-discrete" 'allow-discrete' raw
row "@starting-style" '@starting-style' raw
row ":target" ':target' raw
row "scrollbar-gutter" 'scrollbar-gutter'
row "outline-offset" 'outline-offset'
row "list-style-type" 'list-style(-type)?'
row "text-wrap" 'text-wrap(-style)?'
row "column-count/columns" '(column-count|columns)'
row "font-feature-settings" 'font-feature-settings'
row "tab-size" 'tab-size'
row "text-emphasis" 'text-emphasis'
row "hanging-punctuation" 'hanging-punctuation'
row "initial-letter" 'initial-letter'
row "::first-letter" '::?first-letter' raw
row "@media (hover" '@media[^{]*\(hover' raw
row "will-change" 'will-change'
row "isolation" 'isolation'
row "@container style(" '@container[^{]*style\(' raw
row "image-rendering" 'image-rendering'
row "font-synthesis" 'font-synthesis'
row "touch-action" 'touch-action'
row "user-select" 'user-select'
echo "########## 對照組（證明尺沒壞） ##########"
row "line-height" 'line-height'
