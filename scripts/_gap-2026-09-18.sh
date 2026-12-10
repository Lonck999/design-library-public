#!/bin/bash
# 2026-09-18 缺席維度證據（可重跑）
cd ~/AIAgent/design-library
echo "bundles 總數: $(ls -d bundles/*/ | wc -l | tr -d ' ')"
echo "bundles @layer 檔數:        $(grep -rl --include='*.css' -F '@layer' bundles | wc -l | tr -d ' ')"
echo "bundles light-dark() 檔數:  $(grep -rl --include='*.css' -F 'light-dark(' bundles | wc -l | tr -d ' ')"
echo "bundles @property 檔數:     $(grep -rl --include='*.css' -F '@property' bundles | wc -l | tr -d ' ')"
echo "bundles :has() 檔數:        $(grep -rl --include='*.css' -F ':has(' bundles | wc -l | tr -d ' ')"
echo "bundles oklch() 檔數:       $(grep -rl --include='*.css' -F 'oklch(' bundles | wc -l | tr -d ' ')"
echo "--- 對照：原站 capture（排除 all:unset 型重設值）---"
n=0
for f in captures/*/styles.css; do
  if grep -oE '@layer[^{;]*[;{]' "$f" >/dev/null 2>&1 && [ -n "$(grep -oE '@layer[^{;]*[;{]' "$f")" ]; then
    n=$((n+1))
  fi
done
echo "captures 真的有 @layer 宣告: $n 站"
echo "--- bundles 靠 class 排列組合做變體的數量（層級的替代手法）---"
grep -rhoE '\.[a-z-]+--?(primary|secondary|danger|ghost|outline|active|open|selected)\b' bundles --include='*.css' | wc -l
