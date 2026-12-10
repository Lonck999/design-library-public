#!/usr/bin/env bash
# 2026-12-09 marker-glyphed 第 2 份選站量測（文字層，curl）
#   承 _mg-curl-2026-12-08.sh；BACKLOG 12-08 第 2 份表第一列 🔴「::marker 自己有樣式（色／字重／字級跟內文分開）」
#   🔴 G-200：只看服務端 HTML＋<link rel=stylesheet>＋內嵌 <style>，看不到 JS 注入的 CSS
#   欄位定義（G-233：寫出每一欄實際量什麼）：
#     MRK  ＝ CSS 裡 `::marker` 出現次數
#     MCOL ＝ `::marker` 規則 {…} 內有 color: 的規則數
#     MFNT ＝ `::marker` 規則 {…} 內有 font-weight／font-size／font-family／font-variant 的規則數
#     MVAR ＝ `::marker` 規則 {…} 內讀 var(--…) 的規則數（記號樣式是 token？）
#     MCON ＝ `::marker` 規則內有 content: 的規則數
#     LSS  ＝ `list-style(-type): "…"` 字串記號次數（不含空字串）
#     LI   ＝ HTML 裡 <li 數
# 被擋（HTML 或 CSS <5KB、rate_limited、Access Denied）⇒ 印「沒量到」不印 0（G-234 動作 4）
# 正向對照：ishadeed.com/article/aligning-list-icons/ 12-09 手讀原文有 2 條 ::marker{color:…} ⇒ MCOL 應 ≥2
UA='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36'
T="${TMPDIR:-/tmp}/mg2-curl"; mkdir -p "$T"
printf '%-50s %4s %4s %4s %4s %4s %4s %5s %s\n' URL MRK MCOL MFNT MVAR MCON LSS LI CSS
for u in "$@"; do
  k=$(echo "$u" | sed 's#[^A-Za-z0-9]#_#g' | cut -c1-80)
  curl -sL -m 25 -A "$UA" "$u" -o "$T/$k.html"
  base=$(echo "$u" | sed -E 's#^(https?://[^/]+).*#\1#')
  : > "$T/$k.css"
  grep -oE '<link[^>]+>' "$T/$k.html" | grep -i 'stylesheet' | grep -oE 'href="[^"]+"' | sed 's/href="//;s/"$//;s/&amp;/\&/g' | head -40 | while read -r h; do
    case "$h" in //*) h="https:$h";; /*) h="$base$h";; http*) ;; *) h="$base/$h";; esac
    curl -sL -m 20 -A "$UA" "$h" >> "$T/$k.css"; echo >> "$T/$k.css"
  done
  perl -0ne 'while(/<style[^>]*>(.*?)<\/style>/gs){print "$1\n"}' "$T/$k.html" >> "$T/$k.css"
  HSZ=$(wc -c < "$T/$k.html" | tr -d ' '); CSZ=$(wc -c < "$T/$k.css" | tr -d ' ')
  if [ "$HSZ" -lt 5000 ] || [ "$CSZ" -lt 5000 ] || grep -qiE 'rate_limited|access denied' "$T/$k.html"; then
    printf '%-50s 沒量到（HTML %s bytes、CSS %s bytes）\n' "$(echo "$u" | cut -c1-50)" "$HSZ" "$CSZ"; continue
  fi
  MRK=$(grep -o '::marker' "$T/$k.css" | wc -l | tr -d ' ')
  read MCOL MFNT MVAR MCON < <(perl -0ne 'while(/::marker[^{}]*\{([^{}]*)\}/g){my $b=$1; $a++ if $b=~/(^|[;{\s])color\s*:/; $f++ if $b=~/font-(weight|size|family|variant)/; $v++ if $b=~/var\(--/; $c++ if $b=~/content\s*:/}END{print(($a+0)," ",($f+0)," ",($v+0)," ",($c+0))}' "$T/$k.css")
  LSS=$(grep -oE "list-style(-type)?\s*:\s*[\"'][^\"']" "$T/$k.css" | wc -l | tr -d ' ')
  LI=$(grep -oE '<li[ >]' "$T/$k.html" | wc -l | tr -d ' ')
  printf '%-50s %4s %4s %4s %4s %4s %4s %5s %s\n' "$(echo "$u" | cut -c1-50)" "$MRK" "$MCOL" "$MFNT" "$MVAR" "$MCON" "$LSS" "$LI" "$CSZ"
done
