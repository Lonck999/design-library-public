#!/usr/bin/env bash
# 2026-10-07 缺席維度量測：四個候選叢集
#
# 為什麼今晚改問缺席維度（G-19/G-25）：
#   status.mjs --quota 四格缺 1，四格全部已被實測封鎖並寫進 BACKLOG：
#     form-stateful           09-28 實測 8 個 classless 框架，picocss 用 aria-invalid ＝定義排除
#     vertical-writing        09-28 實測 30 個日文站，只有 iwanami 真的渲染直排
#     metric-derived-spacing  10-04/10-06 兩度掃 100+ 站，補空洞軸最高只到「試用」
#     cjk-line-breaking       10-06 掃 30 站，核心軸非零 5 站除 ics.media 全不合格
#
# 四個候選叢集（都問「這個決定在誰手上」）：
#   D. 樣式的作用範圍由 CSS 自己界定 —— @scope / :scope / 不靠命名慣例隔離
#   E. 元件自己感知捲動狀態 —— container-type: scroll-state + @container scroll-state()
#   F. 尺寸與動畫的端點由內容決定 —— field-sizing / interpolate-size / calc-size()
#   G. 文字繞著形狀流 —— shape-outside / shape-margin / initial-letter
#
# 🔴 G-20：prop 模式一律排除 unset/initial/inherit/revert 的展開值
#    （09-28／09-29／10-02／10-04／10-06 五次假陽性都是 all:unset）
# 🔴 函式類用「函式名 + 左括號」當 pattern，不要只抓名字
# 🔴 at-rule 類要連條件一起抓，不要只抓 @container（那會命中所有尺寸查詢）
#
# 用法：bash scripts/_gap-2026-10-07.sh
cd "$(dirname "$0")/.." || exit 1

echo "=== 範圍：$(ls -d bundles/*/ | wc -l | tr -d ' ') bundle / $(ls captures/*/styles.css | wc -l | tr -d ' ') capture ==="
echo

# $1 標籤  $2 pattern  $3 mode(prop|raw)
row() {
  local label="$1" pat="$2" mode="${3:-prop}"
  local b c bn cn
  if [ "$mode" = "prop" ]; then
    b=$(grep -rhoE "$pat\s*:\s*[^;}]{0,60}" bundles/*/ --include=*.css 2>/dev/null | grep -vcE ':\s*(unset|initial|inherit|revert)')
    c=$(grep -rhoE "$pat\s*:\s*[^;}]{0,60}" captures/*/styles.css 2>/dev/null | grep -vcE ':\s*(unset|initial|inherit|revert)')
    bn=$(grep -rlE "$pat\s*:\s*[^;}]*" bundles/*/ --include=*.css 2>/dev/null | cut -d/ -f2 | sort -u | tr '\n' ' ')
    cn=$(for f in captures/*/styles.css; do
          h=$(grep -ohE "$pat\s*:\s*[^;}]{0,60}" "$f" 2>/dev/null | grep -vcE ':\s*(unset|initial|inherit|revert)')
          [ "$h" -gt 0 ] && echo "$(basename "$(dirname "$f")"):$h"
        done | sort -t: -k2 -rn | head -6 | tr '\n' ' ')
  else
    b=$(grep -rhoE "$pat" bundles/*/ --include=*.css 2>/dev/null | wc -l | tr -d ' ')
    c=$(grep -rhoE "$pat" captures/*/styles.css 2>/dev/null | wc -l | tr -d ' ')
    bn=$(grep -rlE "$pat" bundles/*/ --include=*.css 2>/dev/null | cut -d/ -f2 | sort -u | tr '\n' ' ')
    cn=$(for f in captures/*/styles.css; do
          h=$(grep -ohE "$pat" "$f" 2>/dev/null | wc -l | tr -d ' ')
          [ "$h" -gt 0 ] && echo "$(basename "$(dirname "$f")"):$h"
        done | sort -t: -k2 -rn | head -6 | tr '\n' ' ')
  fi
  printf '%-30s bundle=%-5s capture=%-5s\n' "$label" "$b" "$c"
  printf '%s\n' "    bundle側: ${bn:-—}"
  printf '%s\n' "    capture側: ${cn:-—}"
}

echo "########## D. 作用範圍由 CSS 界定（不靠 BEM／hash class） ##########"
row "@scope"                  '@scope\b' raw
row "@scope ... to (donut)"    '@scope[^{]*\bto\b' raw
row ":scope 偽類"              ':scope\b' raw
row "@container style(" 'container\s+style\(' raw
echo
echo "########## E. 元件自己感知捲動狀態 ##########"
row "container-type scroll-state" 'container-type\s*:\s*[^;}]*scroll-state' raw
row "@container scroll-state("  'scroll-state\(' raw
row "stuck / snapped / scrollable" '(stuck|snapped)\s*:\s*' raw
row "position-anchor"          'position-anchor'
echo
echo "########## F. 尺寸與動畫端點由內容決定 ##########"
row "field-sizing"             'field-sizing'
row "interpolate-size"         'interpolate-size'
row "calc-size("               'calc-size\(' raw
row "transition-behavior"      'transition-behavior'
row "@starting-style"          '@starting-style\b' raw
row "text-box(-trim/-edge)"    'text-box'
echo
echo "########## G. 文字繞著形狀流 ##########"
row "shape-outside"            'shape-outside'
row "shape-margin"             'shape-margin'
row "initial-letter"           'initial-letter'
row "::first-letter"           '::first-letter' raw
echo
echo "########## 對照組（證明尺沒壞） ##########"
row "line-height"              'line-height'
row "border-radius"            'border-radius'
row "prefers-reduced-motion"   'prefers-reduced-motion' raw
row "@container (尺寸查詢)"     '@container\b' raw
