#!/usr/bin/env bash
# 2026-11-21：既有 bundle 裡 visually-hidden／skip link 的現況（判斷「是不是缺口」用）
cd "$(dirname "$0")/.." || exit 1
for d in bundles/*/; do
  n=$(grep -rhoE "sr-only|visually-hidden|skip" "$d" --include=*.css --include=*.html 2>/dev/null | wc -l | tr -d ' ')
  if [ "$n" -gt 0 ]; then
    sk=$(grep -rhoE 'skip[a-z-]*' "$d" --include=*.css 2>/dev/null | sort -u | tr '\n' ' ')
    foc=$(grep -rhoE '(sr-only|visually-hidden)[a-z-]*:(focus|focus-within|focus-visible|active)' "$d" --include=*.css 2>/dev/null | sort -u | tr '\n' ' ')
    echo "$(basename "$d"):$n skip=[${sk}] focus=[${foc}]"
  fi
done
