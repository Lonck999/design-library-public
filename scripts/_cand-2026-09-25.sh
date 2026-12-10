#!/bin/bash
# 2026-09-25 候選站實測（可重跑）
# 背景：唯一配額缺口 anchored-overlay(1/2) 已於 2026-09-23 實測 44 站後
#   判定「找不到誠實的第 2 份」（見 scripts/_gap-2026-09-23.sh 檔頭與 G-124）。
#   依 G-19/G-25 改問「下一個整個空掉的表達維度」。
#
# 量測結果（scripts/_gap-2026-09-23.sh，48 bundle / 58 capture）：
#   view-transition-name  → bundles=0   captures=8
#   @view-transition      → bundles=0   captures=0   ← 跨文件轉場完全空白
#   ::view-transition-*   → bundles=0   captures=8
#   view-transition-class → bundles=0   captures=0
#
# 本腳本：抓每個候選站的 HTML + 所有第一方 <link rel=stylesheet>，
# 統計檢視轉場訊號，並標示 CSS 是否來自第一方網域（G-7 污染防線）。
#
# ⚠ G-20：排除 none/auto/unset 這類重設值。
# 🔴 G-121：CSS 裡有 ≠ 線上渲染得出來 —— 選定後仍須開真瀏覽器量 computed。

set -u
UA='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36'
TMP=$(mktemp -d)

probe() {
  local url="$1"
  local host; host=$(echo "$url" | sed -E 's|https?://([^/]+).*|\1|')
  local html="$TMP/h.html"; local css="$TMP/a.css"; : > "$css"
  curl -sL --max-time 25 -A "$UA" "$url" -o "$html" || { printf '  %-42s FETCH-FAIL\n' "$host"; return; }

  # 收集 <link rel=stylesheet> 的 href（只取第一方 / 相對路徑）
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
  # inline <style> 也算第一方
  sed -n 's/.*<style[^>]*>//p' "$html" >> "$css" 2>/dev/null
  cat "$html" >> "$css"   # 有些站把 @view-transition 寫在 inline style

  local kb; kb=$(( $(wc -c < "$css") / 1024 ))
  local vtnav vtname vtclass vtpseudo
  vtnav=$(grep -coE '@view-transition' "$css")
  vtname=$(grep -ohE 'view-transition-name *: *[^;}]*' "$css" | grep -cvE ': *(none|auto|unset|initial)')
  vtclass=$(grep -ohE 'view-transition-class *: *[^;}]*' "$css" | grep -cvE ': *(none|auto|unset|initial)')
  vtpseudo=$(grep -coE '::view-transition' "$css")

  printf '  %-42s css=%-5s @vt=%-4s name=%-5s class=%-4s ::vt=%-4s 1st/3rd=%s/%s\n' \
    "$host" "${kb}KB" "$vtnav" "$vtname" "$vtclass" "$vtpseudo" "$first" "$third"
}

echo "=== 批次 A：已知用 MPA 檢視轉場的第一方站 ==="
for u in \
  https://api.example.com \
  https://api.example.com \
  https://api.example.com \
  https://api.example.com \
  https://nuxt.com \
  https://api.example.com \
  https://api.example.com \
  https://api.example.com \
  ; do probe "$u"; done

echo
echo "=== 批次 B：設計系統／產品站 ==="
for u in \
  https://api.example.com \
  https://api.example.com \
  https://api.example.com \
  https://api.example.com \
  https://api.example.com \
  https://spectrum.adobe.com \
  https://api.example.com \
  https://api.example.com \
  ; do probe "$u"; done

echo
echo "=== 批次 C：內容／媒體站（跨文件導覽最自然的場景） ==="
for u in \
  https://api.example.com \
  https://api.example.com \
  https://api.example.com \
  https://api.example.com \
  https://api.example.com \
  https://api.example.com \
  https://api.example.com \
  https://api.example.com/codrops \
  ; do probe "$u"; done

rm -rf "$TMP"
