#!/bin/bash
# 2026-09-23 缺席維度證據（可重跑）
# 背景：21 類中 20 類滿額，僅 anchored-overlay 缺 1。
#   但本日 44 站實測（_cand-2026-09-23.sh 三批 + /tmp/b2,b3,b4）找不到誠實的第 2 份：
#   命中錨定軸的站不是已收錄（oddbird / nerdy-dev）、就是 polyfill 測試夾具
#   （anchor-positioning.oddbird.net：--my-anchor / fake.css / invalid-anchor.css）、
#   就是第三方污染（paste.twilio.design 會 302 到 github.com，CSS 全是 Primer ＝ G-7）。
# → 依 G-19/G-25 改問「下一個整個空掉的表達維度是什麼」。
#
# ⚠ G-20：一律排除 unset/initial/none 這類重設值，否則 `all: unset` 會製造假陽性。
cd ~/AIAgent/design-library

echo "bundles 總數: $(ls -d bundles/*/ | wc -l | tr -d ' ')"
echo "captures 總數: $(ls -d captures/*/ | wc -l | tr -d ' ')"
echo

# real_count <dir> <prop-regex>  —— 數「有意義的值」，砍掉重設值
real_count() {
  grep -rhoE "\b$2 *:[^;{}]*" "$1" --include='*.css' 2>/dev/null \
    | grep -cvE ': *(unset|initial|normal|none|auto|inherit|revert)'
}
real_files() {
  grep -rlE --include='*.css' "\b$2 *: *[^;{}]*" "$1" 2>/dev/null | wc -l | tr -d ' '
}

echo "### A 檢視轉場維度（view transitions：狀態之間的連續性）"
for t in 'view-transition-name' 'view-transition-class' '@view-transition'; do
  printf "  %-24s bundles=%-5s captures=%s\n" "$t" "$(real_count bundles "$t")" "$(real_count captures "$t")"
done
printf "  %-24s bundles=%-5s captures=%s\n" '::view-transition*' \
  "$(grep -rhoc '::view-transition' bundles --include='*.css' | paste -sd+ - | bc 2>/dev/null || echo 0)" \
  "$(grep -rhoc '::view-transition' captures --include='*.css' | paste -sd+ - | bc 2>/dev/null || echo 0)"
echo

echo "### B 廣色域／感知色維度"
for t in 'oklch' 'oklab' 'color-mix' 'color\(display-p3'; do
  printf "  %-24s bundles=%-5s captures=%s\n" "$t" \
    "$(grep -rhoc "$t" bundles --include='*.css' | paste -sd+ - | bc 2>/dev/null || echo 0)" \
    "$(grep -rhoc "$t" captures --include='*.css' | paste -sd+ - | bc 2>/dev/null || echo 0)"
done
echo

echo "### C 立體／深度維度（3D 變換、透視）"
for t in 'perspective' 'transform-style' 'backface-visibility' 'rotate3d' 'translate3d' 'rotateX' 'rotateY'; do
  printf "  %-24s bundles=%-5s captures=%s\n" "$t" \
    "$(grep -rhoc "$t" bundles --include='*.css' | paste -sd+ - | bc 2>/dev/null || echo 0)" \
    "$(grep -rhoc "$t" captures --include='*.css' | paste -sd+ - | bc 2>/dev/null || echo 0)"
done
echo

echo "### D 遮罩／濾鏡質感維度"
for t in 'mask-image' 'mask-composite' 'clip-path' 'backdrop-filter' 'mix-blend-mode' 'feTurbulence' 'filter: *url'; do
  printf "  %-24s bundles=%-5s captures=%s\n" "$t" \
    "$(grep -rhoc "$t" bundles --include='*.css' | paste -sd+ - | bc 2>/dev/null || echo 0)" \
    "$(grep -rhoc "$t" captures --include='*.css' | paste -sd+ - | bc 2>/dev/null || echo 0)"
done
echo

echo "### E 紙張／分頁維度（print-first）"
for t in '@page' 'break-inside' 'break-after' 'break-before' 'widows' 'orphans' '@media *print'; do
  printf "  %-24s bundles=%-5s captures=%s\n" "$t" \
    "$(grep -rhoc "$t" bundles --include='*.css' | paste -sd+ - | bc 2>/dev/null || echo 0)" \
    "$(grep -rhoc "$t" captures --include='*.css' | paste -sd+ - | bc 2>/dev/null || echo 0)"
done
