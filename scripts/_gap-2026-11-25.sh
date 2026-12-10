#!/usr/bin/env bash
# 2026-11-25 缺席維度量測（第十三組新軸，DE～DN）
#
# 承 11-24：direction-mirrored 2/2 後 `status.mjs --quota` 全滿（未定義分類只有 unclassified／neobrutalism／framer-agency，
#   後兩者 11-03 查過是刻意不入配額 ⇒ 沒有漏登記，G-201）。
# 已用 grep -ho '^row "[^"]*"' scripts/_gap*.sh scripts/_cand*.sh | sort -u（373 列）比對，以下軸**過去沒量過**：
#   DE. @media 高度查詢（(max-height / (min-height / height <=）
#   DF. @media (monochrome
#   DG. 貓頭鷹選擇器 `* + *`（流向間距）
#   DH. ::picker( / appearance: base-select（可客製 select）
#   DI. content: attr(（無型別）
#   DJ. position: sticky（一般用途，非 th/thead）
#   DK. outline … transparent（forced-colors 下才顯形的透明外框）
#   DL. @media aspect-ratio 查詢
#   DM. :only-child / :only-of-type
#   DN. line-through（刪除線：原價、已完成）
#
# 🔴 G-20：prop 模式排除 unset/initial/inherit/revert
# 🔴 G-200：只看 captures/*/styles.css 文字，看不到 adoptedStyleSheets 與 JS 注入的 CSS
# 🔴 G-212：樣式以 `-` 開頭一律寫成 `[-]…`；本檔沒有這種列
# 用法：bash scripts/_gap-2026-11-25.sh
cd "$(dirname "$0")/.." || exit 1
ROW_SRC=$(sed -n '/^row() {/,/^}/p' scripts/_gap-2026-10-22.sh)
eval "$ROW_SRC"

echo "=== 範圍：$(ls -d bundles/*/ | wc -l | tr -d ' ') bundle / $(ls captures/*/styles.css | wc -l | tr -d ' ') capture ==="
echo "########## DE. @media 高度查詢 ##########"
row "@media 高度查詢" '@media[^{]*\((max-height|min-height|height\s*[<>]=?)' raw
echo "########## DF. @media (monochrome ##########"
row "@media (monochrome" '\(monochrome' raw
echo "########## DG. 貓頭鷹 * + * ##########"
row "* + * 流向間距" '\*\s*\+\s*\*' raw
echo "########## DH. ::picker( / base-select ##########"
row "::picker( / base-select" '(::picker\(|base-select)' raw
echo "########## DI. content: attr( ##########"
row "content: attr(" 'content\s*:[^;}]*attr\(' raw
echo "########## DJ. position: sticky ##########"
row "position: sticky" 'position\s*:\s*(-webkit-)?sticky' raw
echo "########## DK. outline transparent ##########"
row "outline … transparent" 'outline(-color)?\s*:[^;}]*transparent' raw
echo "########## DL. @media aspect-ratio ##########"
row "@media aspect-ratio" '@media[^{]*aspect-ratio' raw
echo "########## DM. :only-child / :only-of-type ##########"
row ":only-child/:only-of-type" ':only-(child|of-type)' raw
echo "########## DN. line-through ##########"
row "line-through" 'line-through' raw
