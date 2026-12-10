#!/usr/bin/env bash
# 2026-12-06 line-through 選站量測（文字層，curl）
#   承 _gap-2026-12-04.sh：`text-decoration-line: line-through` bundle=1／capture=124 —— 12-04 表上還沒開的 🔴
#   🔴 G-200：只看服務端 HTML＋<link rel=stylesheet>，看不到 JS 注入的 CSS 與 adoptedStyleSheets
#   欄位定義（G-233：寫出每一欄實際量什麼）：
#     LT    ＝ CSS 文字裡 `line-through` 出現次數（含 utility class、含 @media 重複）
#     LTV   ＝ 其中同一條規則 `{…}` 內 text-decoration 讀 var(--…) 的次數（線色／粗細是 token？）
#     THK   ＝ 全 CSS `text-decoration-thickness` 出現次數
#     S/DEL ＝ HTML 裡 `<s>`／`<s ` 與 `<del` 標籤數（語意元素）
#     VH    ＝ HTML 裡 visually-hidden／sr-only／screen-reader 字樣出現數
#     SOLD  ＝ HTML 裡 sold out／售完／disabled 選項附近（只數字樣，不判語意）
# 用法：bash scripts/_lt-curl-2026-12-06.sh url1 url2 ...
UA='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36'
T="${TMPDIR:-/tmp}/lt-curl"; mkdir -p "$T"
printf '%-44s %5s %4s %4s %5s %4s %4s %4s %s\n' URL LT LTV THK S DEL VH SOLD CSS
for u in "$@"; do
  k=$(echo "$u" | sed 's#[^A-Za-z0-9]#_#g' | cut -c1-80)
  curl -sL -m 25 -A "$UA" "$u" -o "$T/$k.html"
  base=$(echo "$u" | sed -E 's#^(https?://[^/]+).*#\1#')
  : > "$T/$k.css"
  n=0
  grep -oE '<link[^>]+>' "$T/$k.html" | grep -i 'stylesheet' | grep -oE 'href="[^"]+"' | sed 's/href="//;s/"$//;s/&amp;/\&/g' | head -40 | while read -r h; do
    case "$h" in //*) h="https:$h";; /*) h="$base$h";; http*) ;; *) h="$base/$h";; esac
    curl -sL -m 20 -A "$UA" "$h" >> "$T/$k.css"; echo >> "$T/$k.css"
  done
  # 內嵌 <style>
  perl -0ne 'while(/<style[^>]*>(.*?)<\/style>/gs){print "$1\n"}' "$T/$k.html" >> "$T/$k.css"
  LT=$(grep -o 'line-through' "$T/$k.css" | wc -l | tr -d ' ')
  LTV=$(perl -0ne 'while(/\{([^{}]*line-through[^{}]*)\}/g){my $b=$1; $c++ if $b=~/text-decoration[-a-z]*\s*:[^;]*var\(--/}END{print $c+0}' "$T/$k.css")
  THK=$(grep -o 'text-decoration-thickness' "$T/$k.css" | wc -l | tr -d ' ')
  S=$(grep -oE '<s[ >]' "$T/$k.html" | wc -l | tr -d ' ')
  DEL=$(grep -oE '<del[ >]' "$T/$k.html" | wc -l | tr -d ' ')
  VH=$(grep -oiE 'visually-hidden|sr-only|screen-reader|visuallyhidden' "$T/$k.html" | wc -l | tr -d ' ')
  SOLD=$(grep -oiE 'sold out|售完|已售完|out of stock' "$T/$k.html" | wc -l | tr -d ' ')
  CSZ=$(wc -c < "$T/$k.css" | tr -d ' ')
  # KNOWN-ISSUES 11-27 WATCH／G-234：被擋或限流的站寫「沒量到」不寫 0
  HSZ=$(wc -c < "$T/$k.html" | tr -d ' ')
  CSZ0=$(wc -c < "$T/$k.css" | tr -d ' ')
  if [ "$HSZ" -lt 5000 ] || [ "$CSZ0" -lt 5000 ] || grep -qiE 'rate_limited|access denied' "$T/$k.html"; then
    printf '%-44s 沒量到（HTML %s bytes、CSS %s bytes：%s）\n' "$(echo "$u" | cut -c1-44)" "$HSZ" "$CSZ0" "$(head -c 60 "$T/$k.html" | tr '\n' ' ')"; continue
  fi
  printf '%-44s %5s %4s %4s %5s %4s %4s %4s %s\n' "$(echo "$u" | cut -c1-44)" "$LT" "$LTV" "$THK" "$S" "$DEL" "$VH" "$SOLD" "$CSZ"
done
