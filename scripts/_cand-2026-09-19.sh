#!/usr/bin/env bash
# 2026-09-19 cascade-layered 第 2 份候選站前提驗證（G-20）
# 判準：覆蓋權是否由具名層先後順序決定 → 必須有 @layer 且有具名層宣告
# 只讀服務端 CSS，不用瀏覽器。
set -u
UA='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36'

# 🔴 先建既有來源網域清單 —— 2026-09-19 踩雷：nerdy.dev 前提全部符合，
# 但它早就是 neon-notebook（scroll-linked）的來源，抓下去會覆蓋既有 capture。
# 前提驗證只驗了「這個站是不是這一類」，沒驗「這個站是不是已經收過」。
USED=$(for M in captures/*/meta.json; do
  [ -f "$M" ] || continue
  node -e "const m=require('$PWD/$M');const u=(m.sourceUrl||m.url||'');console.log(u.replace(/^https?:\/\//,'').replace(/^www\./,'').split('/')[0]+' '+'$M'.split('/')[1]+' ['+(m.style||'?')+']')" 2>/dev/null
done)

for URL in "$@"; do
  HOST=$(printf '%s' "$URL" | sed -E 's|^(https?://[^/]+).*|\1|')
  DOM=$(printf '%s' "$URL" | sed -E 's|^https?://||; s|^www\.||; s|/.*$||')
  DUP=$(printf '%s\n' "$USED" | awk -v d="$DOM" '$1==d')
  if [ -n "$DUP" ]; then
    echo "=== $URL"
    echo "  🔴 已收過，跳過： $DUP"
    continue
  fi
  HTML=$(curl -sL --max-time 30 -A "$UA" "$URL")
  # 抓所有 <link rel=stylesheet> 的 href
  CSS=$(printf '%s' "$HTML" \
    | tr '>' '\n' \
    | grep -i 'stylesheet' \
    | grep -oE 'href="[^"]+"' \
    | sed -E 's/href="//; s/"$//' \
    | sort -u)
  ALL=""
  # inline <style> 也算
  ALL+=$(printf '%s' "$HTML" | tr -d '\n' | grep -oE '<style[^>]*>.*</style>' || true)
  N=0
  for H in $CSS; do
    case "$H" in
      http*) FULL="$H" ;;
      //*)   FULL="https:$H" ;;
      /*)    FULL="$HOST$H" ;;
      *)     FULL="$HOST/$H" ;;
    esac
    ALL+=$(curl -sL --max-time 30 -A "$UA" "$FULL")
    N=$((N+1))
  done
  c() { printf '%s' "$ALL" | grep -oF "$1" | wc -l | tr -d ' '; }
  # 具名層宣告：@layer name, name...;  或 @layer name {
  NAMED=$(printf '%s' "$ALL" | grep -oE '@layer[[:space:]]+[a-zA-Z_-]+' | wc -l | tr -d ' ')
  echo "=== $URL  (css files: $N, bytes: ${#ALL})"
  echo "  @layer=$(c '@layer')  具名層=$NAMED  light-dark(=$(c 'light-dark(')  @property=$(c '@property')  oklch(=$(c 'oklch(')  color-mix(=$(c 'color-mix(')  :has(=$(c ':has(')"
  printf '%s' "$ALL" | grep -oE '@layer[[:space:]]+[a-zA-Z_., -]+[;{]' | sort -u | head -8 | sed 's/^/    層宣告: /'
done
