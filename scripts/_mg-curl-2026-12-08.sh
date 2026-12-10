#!/usr/bin/env bash
# 2026-12-08 list-style-type 字串（marker-glyphed 新分類）選站量測（文字層，curl）
#   承 _gap-2026-12-04.sh：`list-style-type 字串` bundle=0／capture=29 —— 12-04 表上還沒開的 🔴
#   🔴 G-200：只看服務端 HTML＋<link rel=stylesheet>＋內嵌 <style>，看不到 JS 注入的 CSS
#   欄位定義（G-233：寫出每一欄實際量什麼）：
#     LSS  ＝ CSS 裡 `list-style(-type): "…"` 或 `'…'` 的次數（字串記號；含 "" 空字串）
#     LSE  ＝ 其中字串是空的（"" / ''）—— 那是「去掉記號」不是「換記號」，要分開
#     MRK  ＝ CSS 裡 `::marker` 出現次數
#     MRKV ＝ `::marker` 規則 {…} 內讀 var(--…) 的次數（記號色／字是 token？）
#     MCON ＝ `::marker` 規則內有 content: 的次數
#     LI   ＝ HTML 裡 <li 數
#     RLST ＝ HTML 裡 role="list" 數（去掉記號後補回清單語意的做法）
# 被擋（HTML 或 CSS <5KB、rate_limited、Access Denied）⇒ 印「沒量到」不印 0（G-234 動作 4）
UA='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36'
T="${TMPDIR:-/tmp}/mg-curl"; mkdir -p "$T"
printf '%-46s %4s %4s %4s %4s %4s %5s %4s %s\n' URL LSS LSE MRK MRKV MCON LI RLST CSS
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
    printf '%-46s 沒量到（HTML %s bytes、CSS %s bytes）\n' "$(echo "$u" | cut -c1-46)" "$HSZ" "$CSZ"; continue
  fi
  LSS=$(grep -oE "list-style(-type)?\s*:\s*[\"']" "$T/$k.css" | wc -l | tr -d ' ')
  LSE=$(grep -oE "list-style(-type)?\s*:\s*(\"\"|'')" "$T/$k.css" | wc -l | tr -d ' ')
  MRK=$(grep -o '::marker' "$T/$k.css" | wc -l | tr -d ' ')
  MRKV=$(perl -0ne 'while(/::marker[^{}]*\{([^{}]*)\}/g){my $b=$1; $c++ if $b=~/var\(--/}END{print $c+0}' "$T/$k.css")
  MCON=$(perl -0ne 'while(/::marker[^{}]*\{([^{}]*)\}/g){my $b=$1; $c++ if $b=~/content\s*:/}END{print $c+0}' "$T/$k.css")
  LI=$(grep -oE '<li[ >]' "$T/$k.html" | wc -l | tr -d ' ')
  RLST=$(grep -oE 'role="list"' "$T/$k.html" | wc -l | tr -d ' ')
  printf '%-46s %4s %4s %4s %4s %4s %5s %4s %s\n' "$(echo "$u" | cut -c1-46)" "$LSS" "$LSE" "$MRK" "$MRKV" "$MCON" "$LI" "$RLST" "$CSZ"
done
