#!/usr/bin/env bash
# 深查一個站的 @layer 實作深度：層序宣告、每層規則數、巢狀層
# 判準（cascade-layered）：覆蓋權是否由具名層先後順序決定
# → 要看到「層序宣告」或多層各自承載規則，而不是只有一個容器層
set -u
URL="$1"
UA='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36'
HOST=$(printf '%s' "$URL" | sed -E 's|^(https?://[^/]+).*|\1|')
HTML=$(curl -sL --max-time 30 -A "$UA" "$URL")
OUT=/tmp/_layerdeep.css
: > "$OUT"
printf '%s' "$HTML" | tr -d '\n' | grep -oE '<style[^>]*>[^<]*</style>' >> "$OUT" || true
for H in $(printf '%s' "$HTML" | tr '>' '\n' | grep -i stylesheet | grep -oE 'href="[^"]+"' | sed -E 's/href="//; s/"$//' | sort -u); do
  case "$H" in
    http*) FULL="$H" ;; //*) FULL="https:$H" ;; /*) FULL="$HOST$H" ;; *) FULL="$HOST/$H" ;;
  esac
  echo "/* ==== $FULL ==== */" >> "$OUT"
  curl -sL --max-time 30 -A "$UA" "$FULL" >> "$OUT"
done
echo "總 CSS bytes: $(wc -c < "$OUT" | tr -d ' ')"
echo
echo "— 層序宣告（@layer a, b, c;）—"
grep -oE '@layer[[:space:]]+[a-zA-Z0-9_.,[:space:]-]+;' "$OUT" | sort -u || echo "  （無）"
echo
echo "— 具名層區塊（@layer name {）—"
grep -oE '@layer[[:space:]]+[a-zA-Z0-9_.-]+[[:space:]]*\{' "$OUT" \
  | sed -E 's/@layer[[:space:]]+//; s/[[:space:]]*\{//' | sort | uniq -c | sort -rn
echo
echo "— 巢狀（點號）層名 —"
grep -oE '@layer[[:space:]]+[a-zA-Z0-9_-]+(\.[a-zA-Z0-9_-]+)+' "$OUT" | sed -E 's/@layer[[:space:]]+//' | sort -u
echo
echo "— 每層規則數（粗估：層區塊內 { 數）—"
node -e '
const fs=require("fs"), s=fs.readFileSync("/tmp/_layerdeep.css","utf8");
const re=/@layer\s+([a-zA-Z0-9_.-]+)\s*\{/g; let m, tot={};
while((m=re.exec(s))){
  let i=re.lastIndex-1, d=0, start=i;
  for(;i<s.length;i++){ if(s[i]==="{")d++; else if(s[i]==="}"){d--; if(d===0)break;} }
  const body=s.slice(start+1,i);
  const rules=(body.match(/\{/g)||[]).length;
  tot[m[1]]=(tot[m[1]]||0)+rules;
}
const e=Object.entries(tot).sort((a,b)=>b[1]-a[1]);
for(const [k,v] of e) console.log(String(v).padStart(6), k);
console.log("層數:", e.length, " 總規則:", e.reduce((a,b)=>a+b[1],0));
'
