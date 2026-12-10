#!/bin/bash
# 2026-09-20 缺席維度證據（可重跑）
# 問題：19 類配額全滿 → 依 G-19/G-25 量「哪個表達維度整個是空的」
cd ~/AIAgent/design-library

echo "bundles 總數: $(ls -d bundles/*/ | wc -l | tr -d ' ')"
echo "captures 總數: $(ls -d captures/*/ | wc -l | tr -d ' ')"
echo
echo "### A 浮層／頂層維度（anchor positioning + top layer）"
for t in 'anchor-name' 'position-anchor' 'position-area' 'anchor(' 'anchor-size(' '@starting-style' '::backdrop' ':popover-open' 'allow-discrete'; do
  b=$(grep -rlF --include='*.css' -- "$t" bundles 2>/dev/null | wc -l | tr -d ' ')
  c=$(grep -rlF --include='*.css' -- "$t" captures 2>/dev/null | wc -l | tr -d ' ')
  printf "  %-18s bundles=%-4s captures=%s\n" "$t" "$b" "$c"
done
echo "  [popover] 屬性選擇器   bundles=$(grep -rlF --include='*.css' -- '[popover' bundles | wc -l | tr -d ' ')  captures=$(grep -rlF --include='*.css' -- '[popover' captures | wc -l | tr -d ' ')"
echo
echo "### 庫目前的替代手法（浮層靠絕對定位 + z-index 硬算）"
echo "  position:absolute 宣告: $(grep -rhoE 'position: *absolute' bundles --include='*.css' | wc -l | tr -d ' ')"
echo "  position:fixed 宣告:    $(grep -rhoE 'position: *fixed' bundles --include='*.css' | wc -l | tr -d ' ')"
echo "  z-index 宣告:           $(grep -rhoE 'z-index: *[0-9-]' bundles --include='*.css' | wc -l | tr -d ' ')"
echo "  dialog 有樣式的 bundle: $(grep -rlE --include='*.css' 'dialog' bundles | wc -l | tr -d ' ')"
echo
echo "### B 印刷排版維度（對照組，排除 unset/normal 等重設值）"
for t in 'font-feature-settings' 'font-variant' 'initial-letter' 'hanging-punctuation' 'column-count' 'text-indent' 'hyphens'; do
  b=$(grep -rhoE "\b$t *:[^;{}]*" bundles --include='*.css' | grep -cvE ': *(unset|initial|normal|none|auto)')
  c=$(grep -rhoE "\b$t *:[^;{}]*" captures --include='*.css' | grep -cvE ': *(unset|initial|normal|none|auto)')
  printf "  %-24s bundles=%-5s captures=%s\n" "$t" "$b" "$c"
done
