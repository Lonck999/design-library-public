#!/bin/bash
# 2026-09-22 候選站實測 —— 缺席維度「錨定浮層 / 頂層」
#
# 🔴 G-20 教訓：不可用「這站看起來很現代」選站，要 curl 原站 CSS 實測。
# 🔴 判準分兩軸，必須同時有分量：
#    軸 A 錨定：anchor-name / position-anchor / position-area / anchor() / anchor-size()
#    軸 B 頂層：popover / :popover-open / ::backdrop / @starting-style /
#              transition-behavior: allow-discrete / overlay
# ⚠ 排除假陽性：
#    - `@supports (not (position-area:...))` 是瀏覽器偵測 hack，不是用法
#    - `anchor-name: inherit / unset / none` 是重設值
UA='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/192.0.2.1 Safari/537.36'
D=/tmp/cand2209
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

# real <file> <prop> <有意義值 regex>  —— 先砍掉 @supports 那一行再數
real() {
  grep -rhoiE "[^-a-z]$2 *:[^;{}]*" "$1" \
    | grep -viE '@supports' \
    | grep -ciE "$3"
}

probe() {
  name="$1"; url="$2"
  echo "================ $name  $url"
  fetch_css "$name" "$url"
  f="$D/$name.css"
  echo "  css bytes=$(wc -c < "$f" | tr -d ' ')  外部表=$(grep -c . "$D/$name.links")"
  echo "  --- 軸 A 錨定 ---"
  printf "    %-24s %s\n" "anchor-name: --x"     "$(real "$f" 'anchor-name' '\-\-[a-z0-9]')"
  printf "    %-24s %s\n" "position-anchor: --x" "$(real "$f" 'position-anchor' '\-\-[a-z0-9]')"
  printf "    %-24s %s\n" "position-area"        "$(real "$f" 'position-area' 'top|bottom|left|right|block|inline|center|span|self|start|end|var')"
  printf "    %-24s %s\n" "anchor() 函式"        "$(grep -rhoiE 'anchor\( *(--|[a-z])' "$f" | grep -vc 'position-anchor' )"
  printf "    %-24s %s\n" "anchor-size()"        "$(grep -rhocE 'anchor-size\(' "$f" | paste -sd+ - | bc 2>/dev/null || echo 0)"
  printf "    %-24s %s\n" "@position-try"        "$(grep -c '@position-try' "$f" | tr -d ' ')"
  printf "    %-24s %s\n" "position-try-*"       "$(real "$f" 'position-try[a-z-]*' '.')"
  echo "  --- 軸 B 頂層 ---"
  printf "    %-24s %s\n" ":popover-open"        "$(grep -rhoc ':popover-open' "$f" | paste -sd+ - | bc 2>/dev/null || echo 0)"
  printf "    %-24s %s\n" "[popover] 選擇器"     "$(grep -rhoc '\[popover' "$f" | paste -sd+ - | bc 2>/dev/null || echo 0)"
  printf "    %-24s %s\n" "::backdrop"           "$(grep -rhoc '::backdrop' "$f" | paste -sd+ - | bc 2>/dev/null || echo 0)"
  printf "    %-24s %s\n" "@starting-style"      "$(grep -c '@starting-style' "$f" | tr -d ' ')"
  printf "    %-24s %s\n" "allow-discrete"       "$(grep -rhoc 'allow-discrete' "$f" | paste -sd+ - | bc 2>/dev/null || echo 0)"
  printf "    %-24s %s\n" "transition overlay"   "$(grep -rhoiE 'transition[^;{}]*\boverlay\b' "$f" | wc -l | tr -d ' ')"
  printf "    %-24s %s\n" "dialog 規則"          "$(grep -rhoiE '(^|[,}{ >])dialog[ .:,\[{]' "$f" | wc -l | tr -d ' ')"
  echo "  --- 對照：舊手法 ---"
  printf "    %-24s %s\n" "z-index"              "$(grep -rhoiE 'z-index: *[0-9-]' "$f" | wc -l | tr -d ' ')"
  printf "    %-24s %s\n" "CSS 變數定義"         "$(grep -rhoE '\-\-[a-zA-Z0-9-]+ *:' "$f" | wc -l | tr -d ' ')"
  echo
}

probe openui        "https://api.example.com/"
probe una           "https://api.example.com/"
probe primer        "https://api.example.com/"
probe anchortool    "https://api.example.com/"
probe chromestatus  "https://api.example.com/"
probe carbonplan    "https://api.example.com/"
probe wa2           "https://api.example.com/"
