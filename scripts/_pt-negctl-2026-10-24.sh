#!/usr/bin/env bash
# 2026-10-24 paper-trail 負向控制：每植入一個 bug，_pt-claims 必須紅，而且紅在預期的那條。
# 植入在 bundles/_tmp-pt-negctl/（副本），不碰正本；結束刪副本（明確列舉路徑）。
set -u
cd "$(dirname "$0")/.."
SRC=bundles/paper-trail
DST=bundles/_tmp-pt-negctl
pass=0; total=0

plant() {  # $1=說明 $2=預期紅的主張關鍵字 $3=檔案(相對 bundle) $4=舊字串 $5=新字串
  total=$((total+1))
  rm -rf "$DST"; cp -R "$SRC" "$DST"
  python3 - "$DST/$3" "$4" "$5" <<'EOF'
import sys
p, old, new = sys.argv[1], sys.argv[2], sys.argv[3]
s = open(p).read()
n = s.count(old)
if n != 1:
    print(f"   ⚠ 植入點出現 {n} 次（必須 1 次）"); sys.exit(3)
open(p, "w").write(s.replace(old, new))
EOF
  if [ $? -ne 0 ]; then echo "🔴 [$1] 植入失敗"; return; fi
  out=$(node scripts/_pt-claims-2026-10-24.mjs _tmp-pt-negctl 2>&1); rc=$?
  red=$(printf "%s\n" "$out" | grep "^  🔴" | sed 's/^  🔴 //')
  if [ $rc -ne 0 ] && printf "%s\n" "$red" | grep -q -- "$2"; then
    pass=$((pass+1)); echo "✅ [$1] 紅在：$(printf "%s\n" "$red" | grep -- "$2" | head -1)"
  else
    echo "🔴 [$1] 沒抓到（rc=${rc}）；紅的是：${red:-（全綠）}"
  fi
}

plant "摺疊不展開"        "面板全部展開"           components/print.css '.pt-accordion__panel[hidden] { display: block; }' '.pt-accordion__panel[hidden] { }'
# 🔴 第一版這條是「拿掉 !important」→ 全綠。那行本來就冗餘（UA 的 [hidden] 輸給作者一般宣告），
#    不是斷言不夠 ⇒ 改成驗「為什麼面板用 hidden 不用 inline style」這個主張：inline 一出現，紙上規則就輸。
plant "JS 改寫 inline style" "面板全部展開"        examples/content.html 'id="acc-1" hidden>' 'id="acc-1" hidden style="display:none">'
plant "details 不展開"    "closed details 內容有高度" components/print.css '.pt-disclosure::details-content { content-visibility: visible; display: block; }' ''
plant "表格不攤平"        "捲動容器 visible"        components/print.css '.pt-table-scroll { overflow: visible; border: 0; }' '.pt-table-scroll { border: 0; }'
plant "表格最小寬沒解除"  "右緣不超出紙寬"          components/print.css '.pt-table { min-inline-size: 0; font-size: 9.5pt; }' '.pt-table { font-size: 9.5pt; }'
plant "相對路徑不補網域"  "補上網域"               components/print.css '    content: " <" var(--pt-print-host) attr(href) ">";
  }' '  }'
plant "錨點也印"          "錨點）不印"             components/print.css '  .pt-toc .pt-link::after,
  .pt-link[href^="#"]::after,' '  .pt-nothing::after,
  .pt-nothing2::after,'
plant "screen-only 沒藏"  "screen-only 全部消失"   components/print.css '  .pt-screen-only { display: none !important; }' ''
plant "button 留在紙上"   "按鈕全部隱藏"           components/print.css '  button.pt-btn { display: none; }' ''
plant "卡片覆蓋層沒拿掉"  "覆蓋層移除"             components/print.css '  .pt-card__title a::before { content: none; }' ''
plant "hero 底色沒拿掉"   "hero 底色拿掉"          components/print.css '  .pt-hero { background: none; color: #000;' '  .pt-hero { color: #000;'
plant "長網址不斷行"      "超出紙寬"               components/print.css '    overflow-wrap: anywhere;   /* 長網址不要撐破版心 */' ''
plant "JS 處理列印"       "不處理列印"             components/components.bundle.js '  window.PaperTrail = api;' '  window.PaperTrail = api; window.addEventListener("beforeprint", function () {});'

rm -rf bundles/_tmp-pt-negctl
echo; echo "負向控制 $pass/$total"
[ $pass -eq $total ]
