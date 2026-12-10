#!/bin/bash
# 2026-09-21 round 2 —— 修正第一輪的判準錯誤 + 擴大候選
#
# 🔴 第一輪的 bug：把 `auto` 一律當重設值排除，但
#    `hyphens: auto` 正是「開啟斷字」的值（`none` 才是關閉），
#    `text-wrap` 的 `balance/pretty` 也不是 auto。
#    → 逐屬性各自定義「什麼值才算有意義」。
UA='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/192.0.2.1 Safari/537.36'
D=/tmp/cand2109b
mkdir -p "$D"

fetch_css() {
  name="$1"; url="$2"
  curl -sL --max-time 30 -A "$UA" "$url" -o "$D/$name.html" -w "  html http=%{http_code} bytes=%{size_download}\n"
  : > "$D/$name.css"
  : > "$D/$name.inline"
  python3 - "$D/$name.html" "$url" "$D/$name.inline" > "$D/$name.links" <<'PY'
import sys,re
from urllib.parse import urljoin
h=open(sys.argv[1],encoding='utf-8',errors='ignore').read()
base=sys.argv[2]
out=[]
for m in re.finditer(r'<link[^>]+>',h,re.I):
    t=m.group(0)
    if 'stylesheet' in t.lower():
        hm=re.search(r'href=["\']([^"\']+)',t,re.I)
        if hm: out.append(urljoin(base,hm.group(1)))
print('\n'.join(out))
with open(sys.argv[3],'w',encoding='utf-8') as f:
    for m in re.finditer(r'<style[^>]*>(.*?)</style>',h,re.I|re.S):
        f.write(m.group(1))
PY
  cat "$D/$name.inline" >> "$D/$name.css"
  while read -r l; do
    [ -z "$l" ] && continue
    curl -sL --max-time 25 -A "$UA" "$l" >> "$D/$name.css"
    printf '\n' >> "$D/$name.css"
  done < "$D/$name.links"
}

count() { # count <file> <prop> <有意義值的 regex>
  grep -rhoiE "[^-a-z]$2 *:[^;{}]*" "$1" | grep -ciE "$3"
}

probe() {
  name="$1"; url="$2"
  echo "================ $name  $url"
  fetch_css "$name" "$url"
  f="$D/$name.css"
  echo "  css bytes=$(wc -c < "$f" | tr -d ' ')  外部表=$(grep -c . "$D/$name.links")"
  printf "    %-24s %s\n" "font-feature-settings" "$(count "$f" 'font-feature-settings' '\"[a-z0-9]{4}\"')"
  printf "    %-24s %s\n" "font-variant-numeric"  "$(count "$f" 'font-variant-numeric' 'oldstyle|lining|tabular|proportional|diagonal|stacked|slashed|ordinal')"
  printf "    %-24s %s\n" "font-variant-caps"     "$(count "$f" 'font-variant-caps' 'small-caps|all-small|petite|titling|unicase')"
  printf "    %-24s %s\n" "font-variant(其他)"    "$(count "$f" 'font-variant' 'small-caps|oldstyle|lining|tabular|common-lig|discretionary|contextual|historical')"
  printf "    %-24s %s\n" "hyphens:auto"          "$(count "$f" 'hyphens' 'auto|manual')"
  printf "    %-24s %s\n" "hyphenate-*"           "$(count "$f" 'hyphenate-[a-z-]+' '.')"
  printf "    %-24s %s\n" "text-indent"           "$(count "$f" 'text-indent' '[0-9]')"
  printf "    %-24s %s\n" "hanging-punctuation"   "$(count "$f" 'hanging-punctuation' 'first|last|allow-end|force-end')"
  printf "    %-24s %s\n" "initial-letter"        "$(count "$f" 'initial-letter' '[0-9]')"
  printf "    %-24s %s\n" "column-count/width"    "$(count "$f" 'column-(count|width)' '[0-9]')"
  printf "    %-24s %s\n" "font-kerning"          "$(count "$f" 'font-kerning' 'normal|none')"
  printf "    %-24s %s\n" "text-wrap"             "$(count "$f" 'text-wrap[a-z-]*' 'balance|pretty|stable')"
  printf "    %-24s %s\n" "font-optical-sizing"   "$(count "$f" 'font-optical-sizing' 'auto|none')"
  printf "    %-24s %s\n" "font-synthesis"        "$(count "$f" 'font-synthesis[a-z-]*' '.')"
  printf "    %-24s %s\n" "ch 驅動行長"           "$(grep -rhoiE '(max-width|width|inline-size)[^;{}]*[0-9]+ch' "$f" | wc -l | tr -d ' ')"
  printf "    %-24s %s\n" "float:left/right"      "$(grep -rhoiE 'float: *(left|right|inline-)' "$f" | wc -l | tr -d ' ')"
  printf "    %-24s %s\n" "@font-face"            "$(grep -c '@font-face' "$f" | tr -d ' ')"
  printf "    %-24s %s\n" "CSS 變數定義"          "$(grep -rhoE '\-\-[a-zA-Z0-9-]+ *:' "$f" | wc -l | tr -d ' ')"
  echo
}

probe inter        "https://api.example.com/inter/"
probe klim         "https://api.example.com/"
probe tonsky       "https://api.example.com/"
probe latexcss     "https://latex.vercel.app/"
probe practicaltyp "https://api.example.com/"
