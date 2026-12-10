#!/usr/bin/env bash
# 2026-10-02 缺席維度量測（G-25：提缺席維度必須附可重跑指令）
#
# 背景：status.mjs --quota 顯示 25 類中三格缺 1，但三格都不是「還沒找」——
#   anchored-overlay  09-23 實測 44 站判定找不到誠實的第 2 份（G-124），
#                     09-25/27/28/29 四度維持；10-01 又踩 G-143
#                     （oddbird 已兩度否決，我換 slug 重抓）
#   form-stateful     09-28 實測 8 個 classless 框架，picocss 用作者手設
#                     aria-invalid 控狀態＝把 class 換成屬性，定義明文排除
#   vertical-writing  09-28 實測 30 個日文站，只有 iwanami 真的渲染直排
# 依 G-19/G-25 改問「下一個整個空掉的維度」。
#
# 用法：bash scripts/_gap-2026-10-02.sh
cd "$(dirname "$0")/.." || exit 1

NB=$(ls -d bundles/*/ 2>/dev/null | wc -l | tr -d ' ')
NC=$(ls captures/*/styles.css 2>/dev/null | wc -l | tr -d ' ')
echo "=== 範圍：$NB 個 bundle 目錄 / $NC 份 capture styles.css ==="
echo

probe() {
  local label="$1" pat="$2"
  local b c bn
  b=$(grep -rhoE "$pat" bundles/*/ --include=*.css 2>/dev/null | wc -l | tr -d ' ')
  c=$(grep -rhoE "$pat" captures/*/styles.css 2>/dev/null | wc -l | tr -d ' ')
  bn=$(grep -rlE "$pat" bundles/*/ --include=*.css 2>/dev/null | cut -d/ -f2 | sort -u | tr '\n' ' ')
  printf '%-32s bundle=%-5s capture=%-6s %s\n' "$label" "$b" "$c" "${bn:-—}"
}

echo "=== A. 分頁媒體 / 列印 ==="
probe "@page"                    '@page'
probe "@media print"             '@media[^{]*print'
probe "break-before/after/inside" 'break-(before|after|inside)\s*:'
probe "orphans/widows"           '(orphans|widows)\s*:'
probe "counter-reset/increment"  'counter-(reset|increment)\s*:'
probe "content: counter()"       'counter\('
probe "target-counter()"         'target-counter\('
probe "string-set / running hdr" 'string-set\s*:|element\(\s*running'

echo
echo "=== B. CSS 原生輪播（滾動序列） ==="
probe "scroll-snap-type"         'scroll-snap-type\s*:'
probe "scroll-snap-align"        'scroll-snap-align\s*:'
probe "::scroll-marker"          '::scroll-marker'
probe "::scroll-button"          '::scroll-button'
probe "scroll-marker-group"      'scroll-marker-group\s*:'
probe "overflow: auto + snap 容器" 'scroll-padding|scroll-margin'

echo
echo "=== C. 版面：遮形 / 非矩形流 ==="
probe "shape-outside"            'shape-outside\s*:'
probe "shape-margin"             'shape-margin\s*:'
probe "clip-path"                'clip-path\s*:'
probe "mask / mask-image"        'mask(-image|-composite)?\s*:'
probe "float + shape"            'float\s*:\s*(inline-)?(start|end|left|right)'

echo
echo "=== D. 色彩：廣色域與色彩運算 ==="
probe "oklch("                   'oklch\('
probe "oklab("                   'oklab\('
probe "color-mix("               'color-mix\('
probe "@media color-gamut"       'color-gamut'
probe "light-dark()"             'light-dark\('
probe "相對色 from"              'from\s+var\(--'
probe "color-contrast()"         'color-contrast\('

echo
echo "=== E. 型別化自訂屬性與可動畫 token ==="
probe "@property"                '@property'
probe "syntax: 描述符"           'syntax\s*:\s*.<'
probe "offset-path / motion"     'offset-path\s*:|offset-distance\s*:'
probe "@keyframes 動 var"        'from\s*\{[^}]*--'

echo
echo "=== F. 混色與合成層 ==="
probe "mix-blend-mode"           'mix-blend-mode\s*:'
probe "background-blend-mode"    'background-blend-mode\s*:'
probe "filter:"                  'filter\s*:'
probe "backdrop-filter"          'backdrop-filter\s*:'
probe "isolation"                'isolation\s*:'

echo
echo "=== G. 作用域與層疊（@scope 補充） ==="
probe "@scope"                   '@scope'
probe "subgrid"                  'subgrid'
probe "masonry"                  'masonry'
probe ":has()"                   ':has\('

echo
echo "=== H. 原生互動元件（零 JS） ==="
probe "popover 屬性樣式"          '\[popover\]|:popover-open'
probe "details/summary"          '(details|summary)(\[|:|\s*[,{])'
probe "::details-content"        '::details-content'
probe "dialog"                   'dialog(\[|:|\s*[,{])|::backdrop'
probe "interpolate-size"         'interpolate-size|calc-size\('

echo
echo "=== 對照組（證明尺沒壞）==="
probe "prefers-reduced-motion"   'prefers-reduced-motion'
probe "display: grid"            'display\s*:\s*grid'
