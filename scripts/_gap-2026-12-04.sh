#!/usr/bin/env bash
# 2026-12-04 缺席維度量測 —— 承 12-03 gamut-graded 2/2 後配額全滿（52 類全滿、未定義分類無漏登記）
#   12-02 那張表的 🔴 只剩 all:unset 假命中（font-palette／dynamic-range）與單站（field-sizing 散、@media update airbnb 單站）
#   ⇒ 換一批 12-02 以前沒量過的列（G-19：缺口是表本身漏掉的維度）
# 🔴 G-200：只看 captures/*/styles.css 文字，看不到 adoptedStyleSheets 與 JS 注入的 CSS
# 用法：bash scripts/_gap-2026-12-04.sh
cd "$(dirname "$0")/.." || exit 1
ROW_SRC=$(sed -n '/^row() {/,/^}/p' scripts/_gap-2026-10-22.sh)
eval "$ROW_SRC"
echo "=== 範圍：$(ls -d bundles/*/ | wc -l | tr -d ' ') bundle / $(ls captures/*/styles.css | wc -l | tr -d ' ') capture ==="
row "mask-image（含 -webkit-）" '(-webkit-)?mask-image'
row "mask 漸層淡出 mask*: linear-gradient" '(-webkit-)?mask(-image)?\s*:\s*linear-gradient' raw
row "mask-composite" '(-webkit-)?mask-composite'
row "mix-blend-mode" 'mix-blend-mode'
row "background-blend-mode" 'background-blend-mode'
row "conic-gradient(" 'conic-gradient\(' raw
row "repeating-*-gradient(" 'repeating-(linear|radial|conic)-gradient\(' raw
row "@starting-style" '@starting-style' raw
row "transition-behavior allow-discrete" 'allow-discrete' raw
row "interpolate-size / calc-size(" '(interpolate-size|calc-size\()' raw
row "scrollbar-gutter" 'scrollbar-gutter'
row "scrollbar-color / scrollbar-width" 'scrollbar-(color|width)'
row "::-webkit-scrollbar" '::-webkit-scrollbar' raw
row "text-decoration-line: line-through" 'line-through' raw
row ":fullscreen / :modal" ':(fullscreen|modal)\b' raw
row "::backdrop" '::backdrop' raw
row "::selection" '::selection' raw
row "::marker" '::marker' raw
row "::placeholder" '::placeholder' raw
row "::first-letter / ::first-line" '::first-(letter|line)' raw
row "hanging-punctuation" 'hanging-punctuation'
row "initial-letter" 'initial-letter'
row "text-wrap: balance|pretty" 'text-wrap(-style)?\s*:\s*(balance|pretty)' raw
row "outline-offset 負值" 'outline-offset\s*:\s*-' raw
row "image-rendering: pixelated" 'image-rendering' 
row "cursor: url(" 'cursor\s*:\s*url\(' raw
row "touch-action" 'touch-action'
row "user-select" '(-webkit-)?user-select'
row "pointer-events: none" 'pointer-events\s*:\s*none' raw
row "isolation: isolate" 'isolation\s*:\s*isolate' raw
row "will-change" 'will-change'
row "filter: blur|grayscale|saturate（非 drop-shadow）" 'filter\s*:\s*(blur|grayscale|saturate|brightness|contrast|sepia|invert|hue-rotate)\(' raw
row "clip-path: polygon|circle|inset" 'clip-path\s*:\s*(polygon|circle|ellipse|inset|path)\(' raw
row "text-shadow 多層（逗號）" 'text-shadow\s*:\s*[^;]*,[^;]*' raw
row "@property" '@property' raw
row "counter-reset / counter-increment" 'counter-(reset|increment)'
row "list-style-type 字串" 'list-style(-type)?\s*:\s*"' raw
row "columns / column-count" '(column-count|columns)\s*:' raw
row "text-overflow: ellipsis" 'text-overflow' 
row "object-fit: contain|cover" 'object-fit'
echo "########## 對照組（證明尺沒壞） ##########"
row "line-height" 'line-height'
