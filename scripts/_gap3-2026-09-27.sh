#!/usr/bin/env bash
# 2026-09-27 第三批：「表單狀態設計」這個維度到底空到什麼程度
# G-25：提缺席維度要附可重跑指令
cd "$(dirname "$0")/.." || exit 1

probe() {
  local label="$1" pat="$2"
  local b c bn
  b=$(grep -rhoE "$pat" bundles/*/ --include=*.css 2>/dev/null | wc -l | tr -d ' ')
  c=$(grep -rhoE "$pat" captures/*/styles.css 2>/dev/null | wc -l | tr -d ' ')
  bn=$(grep -rlE "$pat" bundles/*/ --include=*.css 2>/dev/null | cut -d/ -f2 | sort -u | tr '\n' ' ')
  printf '%-28s bundle=%-5s capture=%-6s %s\n' "$label" "$b" "$c" "${bn:-—}"
}

echo "=== 表單「狀態」設計（不是表單 reset）==="
probe ":user-invalid"        ':user-invalid'
probe ":user-valid"          ':user-valid'
probe ":invalid / :valid"    ':invalid|:valid'
probe ":required / :optional" ':required|:optional'
probe ":checked"             ':checked'
probe ":indeterminate"       ':indeterminate'
probe ":disabled"            ':disabled'
probe ":read-only"           ':read-only'
probe ":placeholder-shown"   ':placeholder-shown'
probe ":focus-visible"       ':focus-visible'
probe ":focus-within"        ':focus-within'
probe ":has( 關聯選擇"        ':has\('
probe "accent-color"         'accent-color'
probe "caret-color"          'caret-color'
probe "field-sizing"         'field-sizing'
probe "appearance:none"      'appearance:\s*none'
probe "outline-offset"       'outline-offset'
probe "progress/meter"       '(^|[\s,{])(progress|meter)\s*[,{:]'
probe "input[type=range]"    'type=.?range'
probe "::file-selector-button" '::file-selector-button'
probe "::-webkit-slider"     '::-webkit-slider'
probe "[aria-invalid]"       'aria-invalid'
probe "[aria-describedby]"   'aria-describedby'

echo
echo "=== 庫內 45 份 bundle 有沒有哪一份以表單為主題（DESIGN.md 標題）==="
grep -l -iE '表單|form' bundles/*/DESIGN.md 2>/dev/null | head
