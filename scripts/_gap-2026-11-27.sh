#!/usr/bin/env bash
# 2026-11-27 缺席維度量測（DO～DT）—— 承 11-26 height-gated 2/2 後配額全滿
#   （未定義分類只有 unclassified／neobrutalism／framer-agency，11-03 查過刻意不入 ⇒ 沒有漏登記，G-201）
# 11-25 DM 組 `:only-child/:only-of-type` b=2／c=292（多站）是候選；本檔把它拆成「數量查詢」的各種寫法，
# 分清楚「只是 :only-child 去掉單一子項的外距」與「版面依兄弟數量分支」。
#   DO. :only-child / :only-of-type（重跑 DM，對照）
#   DP. 數量查詢經典式 :first-child:nth-last-child(
#   DQ. :nth-last-child(n+K)（至少 K 個）
#   DR. :has(… :nth-child( …)（父層看子數）
#   DS. :nth-last-child( 單獨（含條紋、最後 N 個）
#   DT. :nth-child(-n+K)／(n+K)（範圍選取）
# 🔴 G-200：只看 captures/*/styles.css 文字，看不到 adoptedStyleSheets 與 JS 注入的 CSS
# 🔴 G-212：本檔沒有 `-` 開頭的列
# 用法：bash scripts/_gap-2026-11-27.sh
cd "$(dirname "$0")/.." || exit 1
ROW_SRC=$(sed -n '/^row() {/,/^}/p' scripts/_gap-2026-10-22.sh)
eval "$ROW_SRC"

echo "=== 範圍：$(ls -d bundles/*/ | wc -l | tr -d ' ') bundle / $(ls captures/*/styles.css | wc -l | tr -d ' ') capture ==="
row ":only-child/:only-of-type" ':only-(child|of-type)' raw
row "first-child:nth-last-child(" ':first-(child|of-type):nth-last-(child|of-type)\(' raw
row ":nth-last-child(n+K)" ':nth-last-(child|of-type)\(\s*n\s*\+\s*[0-9]' raw
row ":has(:nth-child" ':has\([^{]*:nth-(last-)?(child|of-type)\(' raw
row ":nth-last-child(" ':nth-last-(child|of-type)\(' raw
row ":nth-child(-n+K)/(n+K)" ':nth-(child|of-type)\(\s*-?n\s*\+\s*[0-9]' raw
echo "########## 對照組（證明尺沒壞） ##########"
row "line-height" 'line-height'
