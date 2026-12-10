#!/usr/bin/env bash
# 2026-09-27 缺席維度量測（G-25：提缺席維度必須附可重跑指令）
#
# 背景：status.mjs --quota 仍顯示 anchored-overlay 1/2，
# 但該缺口已於 2026-09-23 實測 44 站判定「找不到誠實的第 2 份」
# （見 _gap-2026-09-23.sh 檔頭與 status.mjs 的 QUOTA 註解），
# 2026-09-25 重新檢視維持該結論。依 G-19/G-25 改問「下一個整個空掉的維度」。
#
# 用法：bash scripts/_gap-2026-09-27.sh
cd "$(dirname "$0")/.." || exit 1

probe() {
  local label="$1" pat="$2"
  local b c
  b=$(grep -rhoE "$pat" bundles/*/ --include=*.css 2>/dev/null | wc -l | tr -d ' ')
  c=$(grep -rhoE "$pat" captures/*/styles.css 2>/dev/null | wc -l | tr -d ' ')
  local bn
  bn=$(grep -rlE "$pat" bundles/*/ --include=*.css 2>/dev/null | cut -d/ -f2 | sort -u | tr '\n' ' ')
  printf '%-26s bundle=%-6s capture=%-6s  份數：%s\n' "$label" "$b" "$c" "${bn:-—}"
}

echo "=== 表達維度掃描（bundle 出現次數 / 原站 capture 出現次數）==="
probe "@container 容器查詢"      '@container'
probe "style() 樣式查詢"         'style\(--'
probe "subgrid"                  'subgrid'
probe "@scope 作用域"            '@scope'
probe "masonry"                  'masonry'
probe "shape-outside 繞排"       'shape-outside'
probe "offset-path 動態路徑"     'offset-path|motion-path'
probe "mix-blend-mode 混色"      'mix-blend-mode'
probe "clip-path 裁形"           'clip-path'
probe "@page 分頁媒體"           '@page'
probe "forced-colors 強制色"     'forced-colors'
probe "prefers-reduced-motion"   'prefers-reduced-motion'
probe "oklch 色域"               'oklch\('
probe "color-mix()"              'color-mix\('
probe "@media color-gamut"       'color-gamut'
probe "scroll-snap 吸附"         'scroll-snap-type'
probe "::scroll-button 輪播"     '::scroll-button|::scroll-marker'
probe "field-sizing"             'field-sizing'
probe "text-wrap balance/pretty" 'text-wrap:\s*(balance|pretty)'
probe "@property 具型別自訂屬性" '@property'
probe "counter/CSS 計數器"       'counter-reset|counter-increment'
probe "writing-mode 直排"        'writing-mode:\s*vertical'
