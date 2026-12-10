#!/usr/bin/env bash
# 2026-10-04 缺席維度驗真（G-20：bundle=0 不等於真空缺，要排除 all:unset 展開）
#
# 背景：三格配額缺口全部不是「還沒找」——
#   anchored-overlay  09-23 實測 44 站，G-124 判定找不到誠實的第 2 份，已五度維持
#   form-stateful     09-28 實測 8 個 classless 框架，picocss 用作者手設
#                     aria-invalid ＝ 把 class 換成屬性，定義明文排除（BACKLOG）
#   vertical-writing  09-28 實測 30 個日文站，只有 iwanami 真的渲染（已收）
#   ua-generated-ui   10-04 本次掃 28 站，最高 matthiasott 3/6 機制，
#                     而那 3 格全是 light-dark/anchor（已被 preference-adaptive
#                     與 anchored-overlay 佔掉），①③⑤ 三個核心機制全 0 → 不誠實
# 依 G-19/G-25 改問缺席維度。
#
# 🔴 本腳本與 _gap-2026-10-02.sh 的差別：對每個 bundle=0 的維度，
#    把 capture 側的命中逐一印出前後文，人工判斷是不是 all:unset 展開
#    （09-28／09-29／10-02 三次假陽性都是這個形狀）。
#
# 用法：bash scripts/_gap-2026-10-04.sh
cd "$(dirname "$0")/.." || exit 1

echo "=== 範圍：$(ls -d bundles/*/ | wc -l | tr -d ' ') bundle / $(ls captures/*/styles.css | wc -l | tr -d ' ') capture ==="
echo

# $1 標籤  $2 pattern
verify() {
  local label="$1" pat="$2"
  local b c
  b=$(grep -rhoE "$pat" bundles/*/ --include=*.css 2>/dev/null | wc -l | tr -d ' ')
  c=$(grep -rhoE "$pat" captures/*/styles.css 2>/dev/null | wc -l | tr -d ' ')
  echo "---- $label : bundle=$b capture=$c"
  if [ "$c" -gt 0 ]; then
    echo "     命中的 capture（站 × 次數）："
    grep -rcE "$pat" captures/*/styles.css 2>/dev/null | grep -v ':0$' |
      sed 's|captures/||; s|/styles.css||' | sort -t: -k2 -rn | head -8 | sed 's/^/       /'
    echo "     🔴 G-20 檢查：命中處實際寫的值（看是不是 unset/initial/revert）"
    grep -rhoE "$pat\s*:\s*[^;}]{0,40}" captures/*/styles.css 2>/dev/null |
      sed 's/[[:space:]]\+/ /g' | sort | uniq -c | sort -rn | head -6 | sed 's/^/       /'
  fi
  echo
}

echo "########## 一、_gap-2026-10-02.sh 報 bundle=0 的六個維度，逐一驗真 ##########"
echo
verify "shape-outside"          'shape-outside'
verify "shape-margin"           'shape-margin'
verify "background-blend-mode"  'background-blend-mode'
verify "@media color-gamut"     'color-gamut'
verify "@scope"                 '@scope'
verify "masonry"                'masonry'

echo "########## 二、本次新增的候選維度（前幾晚沒量過的） ##########"
echo
verify "field-sizing"           'field-sizing'
verify "text-box-trim/edge"     'text-box(-trim|-edge)?'
verify "@container style()"     '@container[^{]*style\('
verify "corner-shape"           'corner-shape'
verify "contrast-color()"       'contrast-color\('
verify "reading-flow/order"     'reading-(flow|order)'
verify "sibling-index/count"    'sibling-(index|count)\('
verify "::target-text"          '::target-text'
verify "::highlight()"          '::highlight\('
verify "::spelling|grammar-error" '::(spelling|grammar)-error'
verify "overflow: clip + margin" 'overflow-clip-margin'
verify "ruby-align/overhang"    'ruby-(align|overhang)'
verify "hyphenate-character"    'hyphenate-(character|limit-chars)'
verify "font-variant-emoji"     'font-variant-emoji'
verify "scrollbar-color/width"  'scrollbar-(color|width|gutter)'
verify "view-transition-class"  'view-transition-class'
verify "@view-transition"       '@view-transition'
verify "transition allow-discrete" 'allow-discrete'
verify "@media scripting"       'scripting\s*:'
verify "@media inverted-colors" 'inverted-colors'
verify "@media dynamic-range"   'dynamic-range'
verify "@media update(slow/fast)" 'update\s*:\s*(slow|fast)'
verify "@media pointer/hover"   '(any-)?(pointer|hover)\s*:\s*(coarse|fine|none|hover)'

echo "########## 三、對照組（證明尺沒壞，這幾個必須有數字） ##########"
echo
verify "prefers-reduced-motion" 'prefers-reduced-motion'
verify "display: grid"          'display\s*:\s*grid'
