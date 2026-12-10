#!/usr/bin/env bash
# 2026-10-19（第二輪）缺席維度量測
#
# 🔴 為什麼要第二輪：第一輪（_gap-2026-10-19.sh，R～W 六組）實測後**兩組叢集皆封鎖**：
#   R 表單自己回報尺寸／狀態（:placeholder-shown b=0 c=105、:autofill b=0 c=65）
#     → `_cand-fieldself-2026-10-19.mjs` 掃 50 站，最高分全部不可用：
#         kinfolk 42 / heroui 42 / radix-ui 20 / posthog 17 / daisyui 11 / bootstrap 10
#       🔴 posthog 的 17 是**假陽性**：逐一展開後全是 Tailwind utility
#          （`.placeholder-shown\:bottom-4`、`.\[field-sizing\:content\]`）＝產生器表面
#          不是第一方設計系統（同 valtown 的 G-7 否決形狀）
#       🔴 kinfolk / heroui / radix-ui / daisyui / beercss 皆**已是既有 capture**
#       ❌ bootstrap 的命中只在單一元件（`.form-floating`）＝試用
#   T 可用畫面範圍由 UA 回報（svh b=0 c=114、env(safe-area b=0 c=68）
#     → `_cand-viewport-2026-10-19.mjs` 掃 20 站，最高 core 僅 6（whatpwacando.today）
#       且 art.yale.edu 的 core=33 來自**已否決**的既有站
#   V 組 [data-state] b=1 c=635 量最大，**但不是維度缺口**：
#     同組 [aria-disabled] b=36 / [aria-current] 17 / [aria-selected] 14
#     ⇒ 本庫早就在教「樣式掛在屬性上」，再做一份只是換個屬性名
#
# ✅ 所以本輪再換一次提問（G-170 的真正教訓是「換問題」不是「換規格」）：
#   問「**哪一個設計決策維度，本庫 65 份一份都沒講**」，
#   且刻意挑**不是新規格**的（生態採用率才高）：
#     X. 書寫方向鏡像（RTL／bidi）—— 版面會不會跟著語言鏡像
#     Y. 顏色的插值空間 —— 漸層與過場在哪個色彩空間裡算
#     Z. 變形是獨立屬性還是一條 transform 字串
#     AA. 表格的版面機制 —— 欄寬誰決定、表頭怎麼固定
#     AB. 媒體的構圖控制 —— 裁切焦點與縮放品質
#
# 🔴 G-20：prop 模式一律排除 unset/initial/inherit/revert 的展開值
# 用法：bash scripts/_gap2-2026-10-19.sh
cd "$(dirname "$0")/.." || exit 1

echo "=== 範圍：$(ls -d bundles/*/ | wc -l | tr -d ' ') bundle / $(ls captures/*/styles.css | wc -l | tr -d ' ') capture ==="
echo "（🔴 ＝ bundle<=2 且 capture>=8，才算可以做得出來的缺口）"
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
        done | sort -t: -k2 -rn | head -5 | tr '\n' ' ')
    cn=$(for f in captures/*/styles.css; do
          h=$(grep -ohE "$pat\s*:\s*[^;}]{0,60}" "$f" 2>/dev/null | grep -vcE ':\s*(unset|initial|inherit|revert)')
          [ "$h" -gt 0 ] && echo "$(basename "$(dirname "$f")"):$h"
        done | sort -t: -k2 -rn | head -8 | tr '\n' ' ')
  else
    b=$(grep -rhoE "$pat" bundles/*/ --include=*.css 2>/dev/null | wc -l | tr -d ' ')
    c=$(grep -rhoE "$pat" captures/*/styles.css 2>/dev/null | wc -l | tr -d ' ')
    bn=$(for d in bundles/*/; do
          h=$(grep -rhoE "$pat" "$d" --include=*.css 2>/dev/null | wc -l | tr -d ' ')
          [ "$h" -gt 0 ] && echo "$(basename "$d"):$h"
        done | sort -t: -k2 -rn | head -5 | tr '\n' ' ')
    cn=$(for f in captures/*/styles.css; do
          h=$(grep -ohE "$pat" "$f" 2>/dev/null | wc -l | tr -d ' ')
          [ "$h" -gt 0 ] && echo "$(basename "$(dirname "$f")"):$h"
        done | sort -t: -k2 -rn | head -8 | tr '\n' ' ')
  fi
  if [ "$b" -le 2 ] && [ "$c" -ge 8 ]; then
    printf '🔴 %-36s bundle=%-4s capture=%-5s\n' "$label" "$b" "$c"
    printf '%s\n' "     bundle側: ${bn:-— (真空缺)}"
    printf '%s\n' "     capture側: ${cn:-—}"
  else
    printf '   %-36s bundle=%-4s capture=%-5s  (不是缺口)\n' "$label" "$b" "$c"
  fi
}

echo "########## X. 書寫方向鏡像（RTL／bidi）—— 版面跟著語言鏡像 ##########"
row ":dir("                        ':dir\s*\(' raw
row "[dir=rtl] / [dir=ltr]"        '\[dir\s*[~^|]?=\s*["'\'']?(rtl|ltr)' raw
row "direction 屬性"               'direction'
row "unicode-bidi"                 'unicode-bidi'
row "writing-mode"                 'writing-mode'
row "margin-inline / padding-inline" '(margin|padding)-inline'
row "border-inline / border-block" 'border-(inline|block)'
row "inset-inline"                 'inset-inline'
row "text-align: start|end"        'text-align\s*:\s*(start|end)' raw
row "float: inline-start|end"      'float\s*:\s*inline-(start|end)' raw
row "clear: inline-start|end"      'clear\s*:\s*inline-(start|end)' raw
echo
echo "########## Y. 顏色的插值空間 —— 漸層與過場在哪個空間裡算 ##########"
row "gradient in <colorspace>"     '\bin\s+(oklab|oklch|lab|lch|srgb|srgb-linear|hsl|hwb|xyz)' raw
row "color-interpolation"          'color-interpolation'
row "oklch( / oklab("              'okl(ch|ab)\s*\(' raw
row "color-mix("                   'color-mix\s*\(' raw
row "@property 宣告"               '@property\b' raw
row "syntax: <color>"              'syntax\s*:\s*["'\'']?<color>' raw
echo
echo "########## Z. 變形是獨立屬性還是一條 transform 字串 ##########"
row "translate 獨立屬性"           '(^|[;{])\s*translate\s*:' raw
row "rotate 獨立屬性"              '(^|[;{])\s*rotate\s*:' raw
row "scale 獨立屬性"               '(^|[;{])\s*scale\s*:' raw
row "transform-box"                'transform-box'
row "perspective-origin"           'perspective-origin'
row "transform（對照組）"          'transform\s*:' raw
echo
echo "########## AA. 表格的版面機制 —— 欄寬誰決定、表頭怎麼固定 ##########"
row "table-layout"                 'table-layout'
row "border-collapse"              'border-collapse'
row "border-spacing"               'border-spacing'
row "caption-side"                 'caption-side'
row "empty-cells"                  'empty-cells'
row "position:sticky 在 th/thead"  '(th|thead)[^{}]{0,40}\{[^{}]{0,200}position\s*:\s*sticky' raw
row "col / colgroup 選擇器"        '\b(colgroup|col)\b\s*[,{]' raw
echo
echo "########## AB. 媒體的構圖控制 —— 裁切焦點與縮放品質 ##########"
row "object-fit"                   'object-fit'
row "object-position"              'object-position'
row "image-rendering"              'image-rendering'
row "image-orientation"            'image-orientation'
row "object-view-box"              'object-view-box'
echo
echo "########## 對照組（證明尺沒壞） ##########"
row "line-height"                  'line-height'
row "border-radius"                'border-radius'
