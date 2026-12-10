#!/usr/bin/env bash
# 2026-11-05 缺席維度量測（第七組新軸，BF～BL）
#
# 承 11-04：part-exposed 補滿後 `status.mjs --quota` 全滿、無「未定義分類」異常。
# 已用 grep -ho '^row "[^"]*"' scripts/_gap*.sh scripts/_cand*.sh | sort -u 比對（287 列），以下軸**過去沒量過**：
#   BF. 跨行行內裝飾（box-decoration-break）
#   BG. CSS 原生輪播（::scroll-marker / ::scroll-button / scroll-marker-group）
#   BH. 語系選擇（:lang( / [lang] 屬性選擇器）
#   BI. 大小寫轉換（text-transform 非 none）
#   BJ. 背景固定與重複（background-attachment / background-repeat: space|round）
#   BK. 數學與註音（math-style / math-depth / ruby-position / ruby-align）
#   BL. details 原生樣式（::details-content / :open）
#
# 🔴 G-20：prop 模式排除 unset/initial/inherit/revert
# 用法：bash scripts/_gap-2026-11-05.sh
cd "$(dirname "$0")/.." || exit 1
ROW_SRC=$(sed -n '/^row() {/,/^}/p' scripts/_gap-2026-10-22.sh)
eval "$ROW_SRC"

echo "=== 範圍：$(ls -d bundles/*/ | wc -l | tr -d ' ') bundle / $(ls captures/*/styles.css | wc -l | tr -d ' ') capture ==="
echo
echo "########## BF. 跨行行內裝飾 ##########"
row "box-decoration-break"         '(-webkit-)?box-decoration-break'
echo
echo "########## BG. CSS 原生輪播 ##########"
row "::scroll-marker / -group"     '::scroll-marker|scroll-marker-group' raw
row "::scroll-button("             '::scroll-button\(' raw
echo
echo "########## BH. 語系選擇 ##########"
row ":lang("                       ':lang\(' raw
row "[lang] 屬性選擇器"             '\[lang[|^*$~]?=' raw
echo
echo "########## BI. 大小寫轉換 ##########"
row "text-transform 非 none"       'text-transform\s*:\s*(uppercase|lowercase|capitalize|full-width|full-size-kana)' raw
echo
echo "########## BJ. 背景固定與重複 ##########"
row "background-attachment"        'background-attachment'
row "background-repeat space/round" 'background-repeat\s*:\s*[^;}]*(space|round)' raw
echo
echo "########## BK. 數學與註音 ##########"
row "math-style / math-depth"      'math-(style|depth|shift)'
row "ruby-position / ruby-align"   'ruby-(position|align|overhang)'
echo
echo "########## BL. details 原生樣式 ##########"
row "::details-content"            '::details-content' raw
row ":open"                        ':open\b' raw
echo
echo "########## 對照組 ##########"
row "line-height"                  'line-height'
