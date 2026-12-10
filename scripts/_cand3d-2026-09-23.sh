#!/bin/bash
# 2026-09-23 候選站實測 —— 缺席維度「空間深度 / 3D 座標系」
#
# 背景：anchored-overlay（唯一配額缺口）本日實測 44 站找不到誠實的第 2 份，
#   依 G-19/G-25 改量下一個空維度。_gap-2026-09-23.sh 量到：
#     bundles perspective=0 / transform-style=0 / rotateX=0
#     captures perspective=90 / transform-style=54 / rotateX=63（25 站在用）
#   → 「深度是座標系」這件事，原站早就在做，庫一份都沒收。
#
# 🔴 G-20：不可用「這站看起來很立體」選站，要 curl 原站 CSS 實測。
# 🔴 判準：要的是「深度當座標系」，不是「GPU 加速 hack」。
#    translate3d(0,0,0) / backface-visibility 單獨出現 → 不算（那是效能寫法）
#    真正要看：perspective + transform-style:preserve-3d + rotateX/rotateY 具角度
UA='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/192.0.2.1 Safari/537.36'
D=/tmp/cand2309e
mkdir -p "$D"

fetch_css() {
  name="$1"; url="$2"
  curl -sL --max-time 30 -A "$UA" "$url" -o "$D/$name.html" -w "  html http=%{http_code} bytes=%{size_download}\n"
  : > "$D/$name.css"; : > "$D/$name.inline"
  python3 - "$D/$name.html" "$url" "$D/$name.inline" > "$D/$name.links" <<'PY'
import sys,re
from urllib.parse import urljoin
h=open(sys.argv[1],encoding='utf-8',errors='ignore').read()
base=sys.argv[2]; out=[]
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
    curl -sL --max-time 25 -A "$UA" "$l" >> "$D/$name.css"; printf '\n' >> "$D/$name.css"
  done < "$D/$name.links"
}

# real <file> <prop> <有意義值 regex> —— 砍掉重設值與 @supports 偵測
real() {
  grep -rhoiE "[^-a-z]$2 *:[^;{}]*" "$1" | grep -viE '@supports' | grep -ciE "$3"
}

probe() {
  name="$1"; url="$2"
  echo "================ $name  $url"
  fetch_css "$name" "$url"
  f="$D/$name.css"
  echo "  css bytes=$(wc -c < "$f" | tr -d ' ')  外部表=$(grep -c . "$D/$name.links")  最終網域=$(curl -sI -L -o /dev/null -w '%{url_effective}' --max-time 15 "$url" | sed 's|\(https\?://[^/]*\).*|\1|')"
  echo "  --- 真 3D（深度當座標系）---"
  printf "    %-26s %s\n" "perspective: <長度>"   "$(real "$f" 'perspective' '[0-9]')"
  printf "    %-26s %s\n" "perspective-origin"    "$(real "$f" 'perspective-origin' '.')"
  printf "    %-26s %s\n" "transform-style:pre-3d" "$(real "$f" 'transform-style' 'preserve-3d')"
  printf "    %-26s %s\n" "rotateX/Y 具角度"      "$(grep -rhoiE 'rotate[XY]\( *-?[0-9.]+(deg|turn|rad)' "$f" | wc -l | tr -d ' ')"
  printf "    %-26s %s\n" "rotate3d()"            "$(grep -rhoc 'rotate3d(' "$f" | paste -sd+ - | bc 2>/dev/null || echo 0)"
  printf "    %-26s %s\n" "translateZ 非 0"       "$(grep -rhoiE 'translateZ\( *-?[0-9.]*[1-9]' "$f" | wc -l | tr -d ' ')"
  printf "    %-26s %s\n" "perspective() 函式"    "$(grep -rhoiE 'transform[^;{}]*perspective\(' "$f" | wc -l | tr -d ' ')"
  echo "  --- 假陽性對照（GPU hack，不算）---"
  printf "    %-26s %s\n" "translate3d(0,0,0)"    "$(grep -rhoiE 'translate3d\( *0[^)]*\)' "$f" | wc -l | tr -d ' ')"
  printf "    %-26s %s\n" "backface-visibility"   "$(real "$f" 'backface-visibility' '.')"
  echo "  --- 輔助：立體感是不是也靠陰影 ---"
  printf "    %-26s %s\n" "box-shadow"            "$(grep -rhoc 'box-shadow' "$f" | paste -sd+ - | bc 2>/dev/null || echo 0)"
  printf "    %-26s %s\n" "CSS 變數定義"          "$(grep -rhoE '\-\-[a-zA-Z0-9-]+ *:' "$f" | wc -l | tr -d ' ')"
  echo
}

probe rauno       "https://api.example.com/"
probe interfaces  "https://api.example.com/"
probe poolsuite   "https://api.example.com/"
probe codrops     "https://api.example.com/codrops/"
probe bradwoods   "https://api.example.com/"
probe cassie      "https://api.example.com/"
probe tobias      "https://api.example.com/"
probe paco        "https://api.example.com/"
probe spline      "https://api.example.com/"
probe framer      "https://api.example.com/"
probe josh        "https://api.example.com/"
probe buildui     "https://api.example.com/"
probe minecraft   "https://api.example.com/"
probe cardsdev    "https://api.example.com/"
probe hyperplexed "https://api.example.com/"
probe amiresponsive "https://api.example.com/amiresponsive"
probe cubes       "https://api.example.com/"
probe keithclark  "https://api.example.com/"
