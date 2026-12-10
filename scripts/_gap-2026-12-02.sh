#!/usr/bin/env bash
# 2026-12-02 缺席維度量測 —— 承 12-01 focal-framed 2/2 後配額全滿
#   11-30 那張表剩下的 🔴（caret-color／image-set／tab-size／text-emphasis）BACKLOG 465／825 行已判「單站來源、不是生態」
#   ⇒ 這張表換一批 11-30 沒量過的列（G-19：缺口是表本身漏掉的維度）
# 🔴 G-200：只看 captures/*/styles.css 文字，看不到 adoptedStyleSheets 與 JS 注入的 CSS
# 用法：bash scripts/_gap-2026-12-02.sh
cd "$(dirname "$0")/.." || exit 1
ROW_SRC=$(sed -n '/^row() {/,/^}/p' scripts/_gap-2026-10-22.sh)
eval "$ROW_SRC"
echo "=== 範圍：$(ls -d bundles/*/ | wc -l | tr -d ' ') bundle / $(ls captures/*/styles.css | wc -l | tr -d ' ') capture ==="
row "color-mix(" 'color-mix\(' raw
row "relative color (rgb|hsl|oklch)(from" '(rgb|hsl|oklch|oklab|lch|lab)\(\s*from ' raw
row "env(safe-area-inset" 'env\(\s*safe-area-inset' raw
row "dvh/svh/lvh" '[0-9.]+(dvh|svh|lvh)\b' raw
row "scroll-snap-type" 'scroll-snap-type'
row "scroll-snap-align" 'scroll-snap-align'
row "scroll-margin/padding" 'scroll-(margin|padding)(-[a-z-]+)?'
row "shape-outside" 'shape-outside'
row "@counter-style" '@counter-style' raw
row "@supports" '@supports' raw
row "@scope" '@scope' raw
row "field-sizing" 'field-sizing'
row "text-decoration-skip-ink" 'text-decoration-skip-ink'
row "font-palette / @font-palette-values" '(font-palette|@font-palette-values)' raw
row "@media (prefers-reduced-transparency" 'prefers-reduced-transparency' raw
row "@media (prefers-reduced-data" 'prefers-reduced-data' raw
row "@media (update" '@media[^{]*\(update' raw
row "@media (dynamic-range" 'dynamic-range' raw
row "color-gamut / display-p3" '(color-gamut|display-p3)' raw
row "text-rendering" 'text-rendering'
row "-webkit-font-smoothing" '-webkit-font-smoothing'
row "hyphenate-character/limit" 'hyphenate-(character|limit-chars)'
row "math-style/math-depth" 'math-(style|depth)'
row "ruby-position" 'ruby-(position|align)'
row "text-justify" 'text-justify'
row "letter-spacing 負值 em" 'letter-spacing\s*:\s*-[0-9.]+em' raw
row "-webkit-tap-highlight-color" '-webkit-tap-highlight-color'
row "-webkit-text-size-adjust" '-webkit-text-size-adjust|text-size-adjust'
row "@page" '@page' raw
row "content: \"\" / alt" 'content\s*:\s*[^;]*/\s*"' raw
echo "########## 對照組（證明尺沒壞） ##########"
row "line-height" 'line-height'
