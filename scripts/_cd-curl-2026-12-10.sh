#!/usr/bin/env bash
# 2026-12-10 cursor: url(（cursor-drawn 新分類）選站量測（文字層，curl）
#   承 _gap-2026-12-04.sh：`cursor: url(` bundle=0／capture=28 —— 12-04 表上還沒開的 🔴
#   （同表另兩條：background-blend-mode 0/28 ⇒ G-20 已三度確認多為 all:unset 展開值；
#    :fullscreen／:modal 0/48 ⇒ aeon 23 條全是 Tailwind group-[:fullscreen] 工具類、dads 2 條是 html:has(:modal) 捲動鎖）
#   🔴 G-200：只看服務端 HTML＋<link rel=stylesheet>＋內嵌 <style>，看不到 JS 注入的 CSS
#   欄位定義（G-233：寫出每一欄實際量什麼）：
#     CUR  ＝ CSS 裡 `cursor: url(` 次數（含 -webkit-image-set 以外的寫法）
#     URLS ＝ 其中 url(...) 內容相異的數目（幾種游標圖）
#     HOT  ＝ `url(...)` 後面緊接兩個數字（熱點座標）的次數
#     FB   ＝ cursor 宣告裡 url(...) 之後有 `, <關鍵字>` 退回值的次數（規格要求；缺了整條宣告失效）
#     ST   ＝ 選擇器含 :active / :hover / grabbing / dragging / disabled 的 cursor:url 規則數（狀態換游標）
#     CPT  ＝ 全部 `cursor:` 宣告數（分母：站上有多少游標宣告）
# 被擋（HTML 或 CSS <5KB、rate_limited、Access Denied）⇒ 印「沒量到」不印 0（G-234 動作 4）
UA='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36'
T="${TMPDIR:-/tmp}/cd-curl"; mkdir -p "$T"
printf '%-46s %4s %4s %4s %4s %4s %5s %s\n' URL CUR URLS HOT FB ST CPT CSS
for u in "$@"; do
  k=$(echo "$u" | sed 's#[^A-Za-z0-9]#_#g' | cut -c1-80)
  curl -sL -m 25 -A "$UA" "$u" -o "$T/$k.html"
  base=$(echo "$u" | sed -E 's#^(https?://[^/]+).*#\1#')
  dir=$(echo "$u" | sed -E 's#[^/]*$##')
  : > "$T/$k.css"
  grep -oE '<link[^>]+>' "$T/$k.html" | grep -i 'stylesheet' | grep -oE 'href="[^"]+"' | sed 's/href="//;s/"$//;s/&amp;/\&/g' | head -40 | while read -r h; do
    case "$h" in //*) h="https:$h";; /*) h="$base$h";; http*) ;; *) h="$dir$h";; esac
    curl -sL -m 20 -A "$UA" "$h" >> "$T/$k.css"; echo >> "$T/$k.css"
  done
  perl -0ne 'while(/<style[^>]*>(.*?)<\/style>/gs){print "$1\n"}' "$T/$k.html" >> "$T/$k.css"
  # inline style="cursor:url(...)" 也算
  grep -oE 'style="[^"]*cursor[^"]*"' "$T/$k.html" >> "$T/$k.css"
  HSZ=$(wc -c < "$T/$k.html" | tr -d ' '); CSZ=$(wc -c < "$T/$k.css" | tr -d ' ')
  if [ "$HSZ" -lt 5000 ] || [ "$CSZ" -lt 2000 ] || grep -qiE 'rate_limited|access denied' "$T/$k.html"; then
    printf '%-46s 沒量到（HTML %s bytes、CSS %s bytes）\n' "$(echo "$u" | cut -c1-46)" "$HSZ" "$CSZ"; continue
  fi
  CUR=$(grep -oE 'cursor\s*:\s*url\(' "$T/$k.css" | wc -l | tr -d ' ')
  # grep -E 的 {m,n} 上限 255（12-10 第一版撞到）⇒ 改 perl
  URLS=$(perl -0ne 'while(/cursor\s*:\s*url\(([^)]*)\)/g){$h{$1}=1}END{print scalar(keys %h)}' "$T/$k.css")
  HOT=$(perl -0ne 'while(/cursor\s*:\s*url\([^)]*\)\s*-?[0-9.]+\s+-?[0-9.]+/g){$c++}END{print $c+0}' "$T/$k.css")
  FB=$(perl -0ne 'while(/cursor\s*:\s*url\([^)]*\)[^;},]*,\s*[a-z-]+/g){$c++}END{print $c+0}' "$T/$k.css")
  ST=$(perl -0ne 'while(/([^{}]*)\{([^{}]*)\}/g){my($s,$b)=($1,$2); $c++ if $b=~/cursor\s*:\s*url\(/ && $s=~/(:active|:hover|grabb|dragg|disabled)/}END{print $c+0}' "$T/$k.css")
  CPT=$(grep -oE 'cursor\s*:' "$T/$k.css" | wc -l | tr -d ' ')
  printf '%-46s %4s %4s %4s %4s %4s %5s %s\n' "$(echo "$u" | cut -c1-46)" "$CUR" "$URLS" "$HOT" "$FB" "$ST" "$CPT" "$CSZ"
done
