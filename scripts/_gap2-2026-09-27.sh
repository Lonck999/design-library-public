#!/usr/bin/env bash
# 2026-09-27 第二批：設計語言層維度（不看單一冷門屬性，看「一整套做法」）
cd "$(dirname "$0")/.." || exit 1

probe() {
  local label="$1" pat="$2"
  local b c bn
  b=$(grep -rhoE "$pat" bundles/*/ --include=*.css 2>/dev/null | wc -l | tr -d ' ')
  c=$(grep -rhoE "$pat" captures/*/styles.css 2>/dev/null | wc -l | tr -d ' ')
  bn=$(grep -rlE "$pat" bundles/*/ --include=*.css 2>/dev/null | cut -d/ -f2 | sort -u | tr '\n' ' ')
  printf '%-30s bundle=%-5s capture=%-6s %s\n' "$label" "$b" "$c" "${bn:-—}"
}

echo "=== 設計語言層維度 ==="
probe "print 列印樣式表"        '@media[^{]*print'
probe "表單控制項樣式"          '(input|select|textarea)(\[|:|\s*[,{])'
probe ":user-invalid/:valid"    ':user-(in)?valid|:invalid'
probe "accent-color"            'accent-color'
probe "appearance:none"         'appearance:\s*none'
probe "caret-color"             'caret-color'
probe "::selection"             '::selection'
probe "::placeholder"           '::placeholder'
probe "::marker 清單記號"       '::marker'
probe "::first-letter 首字放大"  '::first-letter'
probe "::first-line"            '::first-line'
probe "list-style-type 自訂"    'list-style-type'
probe "columns 多欄"            '(^|[;{\s])columns\s*:|column-count'
probe "column-rule"             'column-rule'
probe "break-inside"            'break-inside|page-break-inside'
probe "hanging-punctuation"     'hanging-punctuation'
probe "initial-letter"          'initial-letter'
probe "tab-size"                'tab-size'
probe "font-variant-numeric"    'font-variant-numeric'
probe "text-emphasis 強調點"    'text-emphasis'
probe "text-decoration-skip"    'text-decoration-skip'
probe "text-underline-offset"   'text-underline-offset'
probe "quotes 引號"             '(^|[;{\s])quotes\s*:'
probe "aspect-ratio"            'aspect-ratio'
probe "object-fit"              'object-fit'
probe "filter: 濾鏡"            'filter:\s*(blur|grayscale|sepia|invert|contrast|saturate)'
probe "backdrop-filter"         'backdrop-filter'
probe "cursor 自訂游標"         'cursor:\s*url'
probe "touch-action"            'touch-action'
probe "overscroll-behavior"     'overscroll-behavior'
