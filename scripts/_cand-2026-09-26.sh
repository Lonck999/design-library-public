#!/bin/bash
# 2026-09-26 候選站實測（可重跑）
# 目標：view-transitioned 第 2 份（現況 1/2 = transit-sequence / chriscoyier.net）
#
# 同 _cand-2026-09-25.sh 的量法，但候選集不重複：
#   09-25 已測過 24 站（批次 A/B/C），本批換成
#   ① 已公開寫過「我們用 MPA view transitions」的個人／工作室站
#   ② Astro/Nuxt/SvelteKit 官方範例站與 docs（SPA 版 view transitions）
#   ③ 日文／歐洲設計工作室（英語圈之外比較少被測過）
#
# ⚠ G-20：排除 none/auto/unset 這類重設值。
# 🔴 G-121：CSS 裡有 ≠ 線上渲染得出來 —— 選定後仍須開真瀏覽器量 computed。
# 🔴 G-7：CSS 來自第三方網域的不算（污染防線），故印出 1st/3rd。

set -u
UA='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36'
TMP=$(mktemp -d)

probe() {
  local url="$1"
  local host; host=$(echo "$url" | sed -E 's|https?://([^/]+).*|\1|')
  local html="$TMP/h.html"; local css="$TMP/a.css"; : > "$css"
  curl -sL --max-time 25 -A "$UA" "$url" -o "$html" || { printf '  %-42s FETCH-FAIL\n' "$host"; return; }

  local first=0 third=0
  local hrefs; hrefs=$(grep -oE '<link[^>]+rel="?stylesheet"?[^>]*>' "$html" \
      | grep -oE 'href="[^"]+"' | sed 's/href="//;s/"$//' | head -25)
  for h in $hrefs; do
    local full=""
    case "$h" in
      http*)  full="$h"; echo "$h" | grep -q "$host" && first=$((first+1)) || { third=$((third+1)); continue; } ;;
      //*)    full="https:$h"; echo "$h" | grep -q "$host" && first=$((first+1)) || { third=$((third+1)); continue; } ;;
      /*)     full="https://$host$h"; first=$((first+1)) ;;
      *)      full="$url/$h";          first=$((first+1)) ;;
    esac
    curl -sL --max-time 20 -A "$UA" "$full" >> "$css" 2>/dev/null
  done
  sed -n 's/.*<style[^>]*>//p' "$html" >> "$css" 2>/dev/null
  cat "$html" >> "$css"

  local kb; kb=$(( $(wc -c < "$css") / 1024 ))
  local vtnav vtname vtclass vtpseudo
  vtnav=$(grep -coE '@view-transition' "$css")
  vtname=$(grep -ohE 'view-transition-name *: *[^;}]*' "$css" | grep -cvE ': *(none|auto|unset|initial)')
  vtclass=$(grep -ohE 'view-transition-class *: *[^;}]*' "$css" | grep -cvE ': *(none|auto|unset|initial)')
  vtpseudo=$(grep -coE '::view-transition' "$css")

  printf '  %-42s css=%-6s @vt=%-4s name=%-5s class=%-4s ::vt=%-4s 1st/3rd=%s/%s\n' \
    "$host" "${kb}KB" "$vtnav" "$vtname" "$vtclass" "$vtpseudo" "$first" "$third"
}

echo "=== 批次 D：公開寫過用 MPA view transitions 的個人／工作室站 ==="
for u in \
  https://api.example.com \
  https://api.example.com \
  https://api.example.com \
  https://api.example.com \
  https://api.example.com \
  https://api.example.com \
  https://api.example.com \
  https://developer.mozilla.org \
  ; do probe "$u"; done

echo
echo "=== 批次 E：框架官方站／docs（SPA 版 view transitions） ==="
for u in \
  https://api.example.com \
  https://api.example.com \
  https://api.example.com \
  https://api.example.com \
  https://api.example.com \
  https://api.example.com \
  https://api.example.com \
  https://api.example.com \
  ; do probe "$u"; done

echo
echo "=== 批次 F：設計工作室／作品集（英語圈之外） ==="
for u in \
  https://api.example.com \
  https://api.example.com \
  https://api.example.com \
  https://api.example.com \
  https://api.example.com \
  https://api.example.com \
  https://api.example.com \
  https://api.example.com \
  ; do probe "$u"; done

rm -rf "$TMP"
