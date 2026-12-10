#!/usr/bin/env bash
# 2026-10-08（第二輪）缺席維度量測：不再憑印象列候選軸，改用資料找缺口
#
# 🔴 為什麼要第二輪（第一輪的根因）：
#   _gap-2026-10-08.sh 的四個叢集（H reading-flow / I counter-style /
#   J contrast-color / K @function）是我**憑印象列的**，結果：
#     H  22 站核心軸全 0（_cand-flow-2026-10-08.mjs）
#     I  16 站最高 core=2 且 CSS 全 offsite（_cand-counter-2026-10-08.mjs）
#     J  21 站最高是 lea.verou.me 的 10 處，但 9 個選擇器裡 8 個是
#        🔴 Prism 語法高亮的 token 色 ＝ 第三方套件適配（G-7/G-88 來源污染）
#     K  同上，kizu.dev 的 if(style()) 7 處全在單一 @layer mixins.preview
#   ⚠️ 共同形狀：**我挑的軸都是「規格很新但生態還沒開始用」** ——
#      與 form-stateful 的 :user-invalid、@scope 完全同形。
#
# ✅ 所以本輪改變提問方式：
#   不問「哪個新規格很酷」，改問「**capture 側有真實訊號、而 bundle 側是 0** 的軸」。
#   capture 側非零 ＝ 真實網站確實在用（不是規格文件上的能力）
#   bundle 側 0    ＝ 這個庫沒有任何一份在講它
#   🔴 兩個條件同時成立，才是「可以做得出來的缺口」。
#
# 🔴 G-20：prop 模式一律排除 unset/initial/inherit/revert 的展開值
# 🔴 函式類用「函式名 + 左括號」當 pattern
#
# 用法：bash scripts/_gap2-2026-10-08.sh
cd "$(dirname "$0")/.." || exit 1

echo "=== 範圍：$(ls -d bundles/*/ | wc -l | tr -d ' ') bundle / $(ls captures/*/styles.css | wc -l | tr -d ' ') capture ==="
echo "（只印 bundle=0 或 bundle<=2 的軸；capture 側列出前 6 名集中處）"
echo

row() {
  local label="$1" pat="$2" mode="${3:-prop}"
  local b c bn cn
  if [ "$mode" = "prop" ]; then
    b=$(grep -rhoE "$pat\s*:\s*[^;}]{0,60}" bundles/*/ --include=*.css 2>/dev/null | grep -vcE ':\s*(unset|initial|inherit|revert)')
    c=$(grep -rhoE "$pat\s*:\s*[^;}]{0,60}" captures/*/styles.css 2>/dev/null | grep -vcE ':\s*(unset|initial|inherit|revert)')
    bn=$(for d in bundles/*/; do
          h=$(grep -rhoE "$pat\s*:\s*[^;}]{0,60}" "$d" --include=*.css 2>/dev/null | grep -vcE ':\s*(unset|initial|inherit|revert)')
          [ "$h" -gt 0 ] && echo "$(basename "$d"):$h"
        done | sort -t: -k2 -rn | head -4 | tr '\n' ' ')
    cn=$(for f in captures/*/styles.css; do
          h=$(grep -ohE "$pat\s*:\s*[^;}]{0,60}" "$f" 2>/dev/null | grep -vcE ':\s*(unset|initial|inherit|revert)')
          [ "$h" -gt 0 ] && echo "$(basename "$(dirname "$f")"):$h"
        done | sort -t: -k2 -rn | head -6 | tr '\n' ' ')
  else
    b=$(grep -rhoE "$pat" bundles/*/ --include=*.css 2>/dev/null | wc -l | tr -d ' ')
    c=$(grep -rhoE "$pat" captures/*/styles.css 2>/dev/null | wc -l | tr -d ' ')
    bn=$(for d in bundles/*/; do
          h=$(grep -rhoE "$pat" "$d" --include=*.css 2>/dev/null | wc -l | tr -d ' ')
          [ "$h" -gt 0 ] && echo "$(basename "$d"):$h"
        done | sort -t: -k2 -rn | head -4 | tr '\n' ' ')
    cn=$(for f in captures/*/styles.css; do
          h=$(grep -ohE "$pat" "$f" 2>/dev/null | wc -l | tr -d ' ')
          [ "$h" -gt 0 ] && echo "$(basename "$(dirname "$f")"):$h"
        done | sort -t: -k2 -rn | head -6 | tr '\n' ' ')
  fi
  # 🔴 只印缺口：bundle 側 <=2 且 capture 側 >=8（真實網站在用）
  if [ "$b" -le 2 ] && [ "$c" -ge 8 ]; then
    printf '🔴 %-30s bundle=%-4s capture=%-5s\n' "$label" "$b" "$c"
    printf '%s\n' "     bundle側: ${bn:-— (真空缺)}"
    printf '%s\n' "     capture側: ${cn:-—}"
  else
    printf '   %-30s bundle=%-4s capture=%-5s  (不是缺口)\n' "$label" "$b" "$c"
  fi
}

echo "########## L. 文字的細節排版（不是版面，是字與字之間） ##########"
row "font-variant-numeric"      'font-variant-numeric'
row "font-feature-settings"     'font-feature-settings'
row "font-variant-ligatures"    'font-variant-ligatures'
row "font-kerning"              'font-kerning'
row "font-optical-sizing"       'font-optical-sizing'
row "font-synthesis"            'font-synthesis'
row "text-underline-offset"     'text-underline-offset'
row "text-decoration-skip-ink"  'text-decoration-skip-ink'
row "text-underline-position"   'text-underline-position'
row "text-emphasis"             'text-emphasis'
row "font-palette"              'font-palette'
row "text-wrap"                 'text-wrap'
row "hyphens / hyphenate-"      'hyphens|hyphenate-'
echo
echo "########## M. 列印與分頁媒體 ##########"
row "@page"                     '@page\b' raw
row "break-inside / -before"    'break-(inside|before|after)'
row "orphans / widows"          'orphans|widows'
row "@media print"              '@media[^{]*\bprint\b' raw
echo
echo "########## N. 輸入裝置與互動能力查詢 ##########"
row "@media (hover:"            '@media[^{]*\bhover\s*:' raw
row "@media (pointer:"          '@media[^{]*\bpointer\s*:' raw
row "any-hover / any-pointer"   'any-(hover|pointer)\s*:' raw
row "touch-action"              'touch-action'
row "overscroll-behavior"       'overscroll-behavior'
row "scrollbar-gutter"          'scrollbar-gutter'
row "scrollbar-color / -width"  'scrollbar-(color|width)'
row "::-webkit-scrollbar"       '::-webkit-scrollbar' raw
echo
echo "########## O. 遮罩、裁切、混合 ##########"
row "mask / mask-image"         'mask(-image|-composite|-mode)?'
row "clip-path"                 'clip-path'
row "mix-blend-mode"            'mix-blend-mode'
row "background-blend-mode"     'background-blend-mode'
row "backdrop-filter"           'backdrop-filter'
row "filter"                    'filter'
row "isolation"                 'isolation'
echo
echo "########## P. 無障礙與使用者偏好（非色彩） ##########"
row "prefers-contrast"          'prefers-contrast' 
row "forced-colors"             'forced-colors'
row "prefers-reduced-transparency" 'prefers-reduced-transparency'
row "prefers-reduced-data"      'prefers-reduced-data'
row "inverted-colors"           'inverted-colors'
row "accent-color"              'accent-color'
row "caret-color"               'caret-color'
row "::selection"               '::selection' raw
row "::target-text"             '::target-text' raw
row "::highlight("              '::highlight\s*\(' raw
row "::spelling/grammar-error"  '::(spelling|grammar)-error' raw
echo
echo "########## Q. 版面的新原語 ##########"
row "grid-template-areas"       'grid-template-areas'
row "subgrid"                   'subgrid' raw
row "masonry / grid-template-rows: masonry" 'masonry' raw
row "aspect-ratio"              'aspect-ratio'
row "inset-inline / inset-block" 'inset-(inline|block)'
row "margin-trim"               'margin-trim'
row "contain-intrinsic-size"    'contain-intrinsic-size'
row "content-visibility"        'content-visibility'
row "overflow-clip-margin"      'overflow-clip-margin'
row "anchor-size("              'anchor-size\s*\(' raw
echo
echo "########## 對照組（證明尺沒壞） ##########"
row "line-height"               'line-height'
row "border-radius"             'border-radius'
