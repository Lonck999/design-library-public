#!/usr/bin/env bash
# 2026-11-02 bulkhead 負向控制：每個植入都要讓 _bh-claims 轉紅，而且掉在預期那一條
# 用法：bash scripts/_bh-negctl-2026-11-02.sh
# 🔴 先斷言植入真的寫進檔案且只命中一次；還原後逐檔與快照比對（不靠 git，避免吃掉未提交的改動）
set -u
cd "$(dirname "$0")/.."
B=bundles/bulkhead
SNAP=$(mktemp -d /tmp/_tmp-bh-negctl-XXXX)
cp -R "$B" "$SNAP/"
restore() { rm -rf "$B"; cp -R "$SNAP/bulkhead" "$B"; }
trap 'restore; rm -rf "$SNAP"' EXIT

pass=0; total=0
plant() { # name file python-old python-new expected-ids
  local name=$1 file=$2 old=$3 new=$4 expect=$5
  total=$((total+1))
  local n
  n=$(python3 -c "import sys;print(open(sys.argv[1]).read().count(sys.argv[2]))" "$B/$file" "$old")
  if [ "$n" != "1" ]; then echo "  ⚠️ ${name}：植入點命中 ${n} 次（要 1）—— 植入無效"; return; fi
  python3 -c "import sys;p=sys.argv[1];t=open(p).read();open(p,'w').write(t.replace(sys.argv[2],sys.argv[3],1))" "$B/$file" "$old" "$new"
  local out ids
  out=$(node scripts/_bh-claims-2026-11-02.mjs 2>&1); local rc=$?
  ids=$(echo "$out" | sed -n 's/^FAILED_IDS=//p')
  restore
  local hit=1
  for e in $(echo "$expect" | tr "," " "); do case ",$ids," in *",$e,"*) ;; *) hit=0;; esac; done
  if [ $rc -eq 1 ] && [ $hit -eq 1 ]; then echo "  ✅ ${name} → 紅在 [${ids}]（預期含 ${expect}）"; pass=$((pass+1));
  else echo "  🔴 ${name} → rc=$rc 紅在 [${ids}]（預期含 ${expect}）"; fi
}

plant widgetpaint   tokens/bulkhead.css "contain: layout style;   /*" "contain: layout style paint;   /*" 2,10
plant stripnoinline tokens/bulkhead.css "contain: inline-size layout paint;" "contain: layout paint;" 3,6,7
plant stripnowidth  tokens/bulkhead.css "contain: inline-size layout paint;
  /* inline-size containment 下盒子沒有內在寬度 ⇒ 必須給它一個外在寬度，否則塌成 0 */
  inline-size: 100%;" "contain: layout paint;
  inline-size: auto;" 3
plant noclipmargin  tokens/bulkhead.css "  overflow-clip-margin: var(--bh-ring-room);" "" 5,9
plant calcmargin    tokens/bulkhead.css "--bh-ring-room: .375rem;" "--bh-ring-room: calc(.2rem + .175rem);" 5,9
plant nodefercis    tokens/bulkhead.css "  contain-intrinsic-size: var(--bh-defer-size);
}" "}" 4
plant firstdeferred tokens/bulkhead.css ".bh-page > main > article + article,
.bh-footnotes," ".bh-page > main > article,
.bh-footnotes," 4
plant noprint       tokens/bulkhead.css "    contain: none;
  }" "  }" 13
plant nodark        tokens/colors.css "    --bh-bg:          #1B1B1B;" "    --bh-bg:          #FFFFFF;" 12
plant nofont        tokens/fonts.css "url(\"../assets/fonts/rubik-var.woff2\") format(\"woff2-variations\"),
       url(\"../assets/fonts/rubik-var.woff2\") format(\"woff2\");" "url(\"../assets/fonts/_missing.woff2\") format(\"woff2\");" 8
plant roomlayoutonly tokens/bulkhead.css ".bh-room,
.bh-page > header," ".bh-room-x { contain: content; }
.bh-page > header { contain: style; }
.bh-room," 1
plant codenoinline  tokens/bulkhead.css "  contain: inline-size layout paint style;" "  contain: content;" 14,16
plant resetonroom   components/components.css ".bh-code > code { counter-reset: step; }" ".bh-code { counter-reset: step; }" 17

echo
echo "  $pass/$total"
[ "$pass" -eq "$total" ]
