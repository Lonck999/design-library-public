#!/bin/bash
# 2026-09-24 候選站實測 —— 補 spatial-depth 第 2 份（可重跑）
#
# 背景：status.mjs --quota 顯示兩個缺口 anchored-overlay(1/2)、spatial-depth(1/2)。
#   anchored-overlay 本次不碰 —— 唯一實測命中的 anchor-positioning.oddbird.net
#   已於 2026-09-23 被 _gap-2026-09-23.sh 明確否決為「polyfill 測試夾具」，
#   重做等於推翻既有決定（見本日 handoff fail 理由）。
#
# 🔴 沿用 _cand3d-2026-09-23.sh 的判準，不自己另訂：
#   要的是「深度當座標系」，不是 GPU 加速 hack。
#   translate3d(0,0,0) / 單獨的 backface-visibility → 不算。
#   真訊號：perspective 具長度 + transform-style:preserve-3d + rotateX/Y 具角度。
# 🔴 排除昨天已跑過的 18 站（rauno…keithclark）與已收錄的 cssbattle。
UA='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/192.0.2.1 Safari/537.36'
D=/tmp/cand2409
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
  printf "    %-26s %s\n" "perspective: <長度>"    "$(real "$f" 'perspective' '[0-9]')"
  printf "    %-26s %s\n" "perspective-origin"     "$(real "$f" 'perspective-origin' '.')"
  printf "    %-26s %s\n" "transform-style:pre-3d" "$(real "$f" 'transform-style' 'preserve-3d')"
  printf "    %-26s %s\n" "rotateX/Y 具角度"       "$(grep -rhoiE 'rotate[XY]\( *-?[0-9.]+(deg|turn|rad)' "$f" | wc -l | tr -d ' ')"
  printf "    %-26s %s\n" "rotate3d()"             "$(grep -rhoc 'rotate3d(' "$f" | paste -sd+ - | bc 2>/dev/null || echo 0)"
  printf "    %-26s %s\n" "translateZ 非 0"        "$(grep -rhoiE 'translateZ\( *-?[0-9.]*[1-9]' "$f" | wc -l | tr -d ' ')"
  printf "    %-26s %s\n" "perspective() 函式"     "$(grep -rhoiE 'transform[^;{}]*perspective\(' "$f" | wc -l | tr -d ' ')"
  echo "  --- 假陽性對照（GPU hack，不算）---"
  printf "    %-26s %s\n" "translate3d(0,0,0)"     "$(grep -rhoiE 'translate3d\( *0[^)]*\)' "$f" | wc -l | tr -d ' ')"
  printf "    %-26s %s\n" "backface-visibility"    "$(real "$f" 'backface-visibility' '.')"
  echo "  --- 輔助 ---"
  printf "    %-26s %s\n" "box-shadow"             "$(grep -rhoc 'box-shadow' "$f" | paste -sd+ - | bc 2>/dev/null || echo 0)"
  printf "    %-26s %s\n" "CSS 變數定義"           "$(grep -rhoE '\-\-[a-zA-Z0-9-]+ *:' "$f" | wc -l | tr -d ' ')"
  echo
}

probe tridiv      "https://api.example.com/"
probe desandro3d  "https://api.example.com/"
probe csscube     "https://api.example.com/"
probe animista    "https://api.example.com/"
probe cssanimate  "https://api.example.com/"
probe uiverse     "https://api.example.com/"
probe unicornstd  "https://api.example.com/"
probe lusion      "https://api.example.com/"
probe activetheory "https://api.example.com/"
probe mrdoob      "https://api.example.com/"
