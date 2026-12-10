#!/usr/bin/env bash
# _cand-pref-2026-09-29.sh — 找「使用者偏好適配」維度的候選站
# 判準：不是「有沒有 prefers-reduced-motion」（全庫 121 處，人人都有），
# 而是 **顏色與密度是否也讓給使用者偏好** ——
#   prefers-contrast: more/less 各有一套 token
#   forced-colors: active 改用系統顏色關鍵字
#   prefers-reduced-data / prefers-reduced-transparency
set -u
cd "$(dirname "$0")/.." || exit 1

echo "== captures 側 prefers-contrast 分佈（每站真值數）=="
grep -rlE 'prefers-contrast' captures 2>/dev/null | while read -r f; do
  site=$(echo "$f" | sed 's|captures/||; s|/.*||')
  n=$(grep -coE 'prefers-contrast' "$f")
  echo "$site $n"
done | awk '{a[$1]+=$2} END {for (k in a) print a[k], k}' | sort -rn

echo
echo "== captures 側 forced-colors 分佈 =="
grep -rlE 'forced-colors' captures 2>/dev/null | while read -r f; do
  site=$(echo "$f" | sed 's|captures/||; s|/.*||')
  n=$(grep -coE 'forced-colors' "$f")
  echo "$site $n"
done | awk '{a[$1]+=$2} END {for (k in a) print a[k], k}' | sort -rn

echo
echo "== captures 側 prefers-reduced-data / transparency =="
grep -rlE 'prefers-reduced-(data|transparency)' captures 2>/dev/null | sed 's|captures/||; s|/.*||' | sort | uniq -c | sort -rn
