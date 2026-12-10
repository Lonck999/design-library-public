#!/usr/bin/env bash
# 2026-09-28 第一批：找「下一個整個空掉的表達維度」
# G-19 配額滿額要改問缺席的設計語言 / G-25 要拿量得出來的數字當證據
# 用法：bash scripts/_gap-2026-09-28.sh
cd "$(dirname "$0")/.." || exit 1

probe() {
  local label="$1" pat="$2"
  local b c bn
  b=$(grep -rhoE "$pat" bundles/*/ --include=*.css 2>/dev/null | wc -l | tr -d ' ')
  c=$(grep -rhoE "$pat" captures/*/styles.css 2>/dev/null | wc -l | tr -d ' ')
  bn=$(grep -rlE "$pat" bundles/*/ --include=*.css 2>/dev/null | cut -d/ -f2 | sort -u | tr '\n' ' ')
  printf '%-30s bundle=%-5s capture=%-6s %s\n' "$label" "$b" "$c" "${bn:-—}"
}

echo "=== A 合成／混色作為圖層語言 ==="
probe "mix-blend-mode"            'mix-blend-mode'
probe "background-blend-mode"     'background-blend-mode'
probe "isolation"                 'isolation\s*:'
probe "filter: (非 drop-shadow)"  'filter\s*:\s*(blur|contrast|saturate|invert|hue-rotate|sepia|grayscale)'
probe "backdrop-filter"           'backdrop-filter'

echo
echo "=== B 顏色從單一來源推導 ==="
probe "color-mix()"               'color-mix\('
probe "oklch(from / 相對色"       'from\s+(var\(|--|#|oklch|hsl|rgb)'
probe "light-dark()"              'light-dark\('
probe "color()/lab()/lch()"       '(^|[^-a-z])(lab|lch|color)\('

echo
echo "=== C 型別化自訂屬性與可插值 ==="
probe "@property"                 '@property'
probe "syntax: <angle>/<length>"  'syntax\s*:'

echo
echo "=== D 幾何路徑 ==="
probe "offset-path/motion"        'offset-(path|distance|rotate)'
probe "clip-path"                 'clip-path'
probe "mask / mask-image"         'mask(-image|-composite|-size)?\s*:'
probe "shape-outside"             'shape-outside'

echo
echo "=== E 版面新機制 ==="
probe "subgrid"                   'subgrid'
probe "masonry"                   'masonry'
probe "@scope"                    '@scope'
probe "@container style()"        '@container\s+style\('
probe "grid-template-areas"       'grid-template-areas'

echo
echo "=== F 直排／東亞文字排版 ==="
probe "writing-mode"              'writing-mode'
probe "text-orientation"          'text-orientation'
probe "text-combine-upright"      'text-combine-upright'
probe "ruby / ruby-position"      'ruby-(position|align)'
probe "text-emphasis"             'text-emphasis'
probe "hanging-punctuation"       'hanging-punctuation'
probe "text-underline-offset"     'text-underline-offset'
probe "line-break/word-break"     '(line-break|word-break|overflow-wrap)\s*:'
probe "text-wrap balance/pretty"  'text-wrap\s*:\s*(balance|pretty)'

echo
echo "=== G 列印／分頁媒體 ==="
probe "@page"                     '@page'
probe "break-inside/before"       'break-(inside|before|after)\s*:'
probe "@media print"              '@media[^{]*print'
probe "orphans/widows"            '(orphans|widows)\s*:'
probe "columns / column-span"     '(columns|column-span|column-count)\s*:'

echo
echo "=== 庫內 46 份 bundle 有沒有哪一份以直排或列印為主題 ==="
grep -l -iE '直排|縱書|vertical-rl|列印|print' bundles/*/DESIGN.md 2>/dev/null | head
