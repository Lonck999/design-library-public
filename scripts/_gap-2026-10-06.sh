#!/usr/bin/env bash
# 2026-10-06 缺席維度量測：三個候選叢集，問「這個決定是誰做的」
#
# 為什麼今晚改問缺席維度（G-19/G-25）：
#   status.mjs --quota 三格缺 1，三格都不是「還沒找」——
#     form-stateful     09-28 實測 8 個 classless 框架，定義明文排除 picocss
#     vertical-writing  09-28 實測 30 個日文站，只有 iwanami 真的渲染
#     metric-derived-spacing  10-06 本次又掃 50 站（_cand-metric2-2026-10-06.mjs）
#                       補空洞軸（margin-trim/font-size-adjust）最高只有
#                       pangrampangram 的 2 個選擇器與 bell.bz 的 body 一處 ＝ 試用
#
# 三個候選叢集（都問「唯一真相在誰手上」，與 ua-generated-ui 同家族但對象不同）：
#   A. 顏色是「算出來的」還是「挑出來的」—— 相對色彩語法 / color-mix / contrast-color
#   B. 圓角的「形狀」是不是一個獨立變數 —— corner-shape / shape() / superellipse
#   C. 斷行與標點的位置由誰決定 —— text-wrap pretty|balance / hanging-punctuation
#                                 / text-spacing-trim / hyphenate-limit-chars
#
# 🔴 G-20：每一項都排除 unset/initial/inherit/revert 的展開值
#    （09-28／09-29／10-02／10-04 四次假陽性都是 all:unset）
# 🔴 函式類用「函式名 + 左括號」當 pattern，不要只抓名字
#
# 用法：bash scripts/_gap-2026-10-06.sh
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
  printf '%-28s bundle=%-5s capture=%-5s\n' "$label" "$b" "$c"
  printf '%s\n' "    bundle側: ${bn:-—}"
  printf '%s\n' "    capture側: ${cn:-—}"
}

echo "########## A. 顏色是算出來的（關係）而非挑出來的（字面） ##########"
row "相對色彩 rgb(from"      'rgba?\(\s*from\b' raw
row "相對色彩 hsl(from"      'hsla?\(\s*from\b' raw
row "相對色彩 oklch(from"    'okl(ch|ab)\(\s*from\b' raw
row "color-mix("             'color-mix\(' raw
row "contrast-color("        'contrast-color\(' raw
row "color-contrast(舊名"    'color-contrast\(' raw
row "@property"              '@property\b' raw
echo
echo "########## B. 圓角的形狀是獨立變數（不只半徑） ##########"
row "corner-shape"           'corner-shape'
row "corner-\*-shape 單角"   'corner-(top|bottom)-(left|right)-shape'
row "superellipse("          'superellipse\(' raw
row "shape( 函式"            '[^-]shape\(' raw
row "squircle 字樣"          'squircle' raw
echo
echo "########## C. 斷行與標點由 UA 決定 ##########"
row "text-wrap(含簡寫)"      'text-wrap'
row "text-wrap-style"        'text-wrap-style'
row "hanging-punctuation"    'hanging-punctuation'
row "text-spacing-trim"      'text-spacing-trim'
row "hyphenate-limit-chars"  'hyphenate-limit-chars'
row "text-autospace"         'text-autospace'
row "line-break"             'line-break'
row "word-break"             'word-break'
echo
echo "########## 對照組（證明尺沒壞） ##########"
row "line-height"            'line-height'
row "border-radius"          'border-radius'
row "prefers-reduced-motion" 'prefers-reduced-motion' raw
