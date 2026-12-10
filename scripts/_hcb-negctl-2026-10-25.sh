#!/usr/bin/env bash
# 2026-10-25 hard-copy 負向控制：每植入一個 bug，_hcb-claims 必須紅，而且紅在預期的那條。
# 植入在 bundles/_tmp-hc-negctl/（副本），不碰正本；結束刪副本（明確列舉路徑）。
# 外殼沿用 _pt-negctl-2026-10-24.sh（植入點必須恰好 1 處，否則報「植入失敗」—— G-135）。
set -u
cd "$(dirname "$0")/.."
SRC=bundles/hard-copy
DST=bundles/_tmp-hc-negctl
pass=0; total=0

plant() {  # $1=說明 $2=預期紅的主張關鍵字 $3=檔案(相對 bundle) $4=舊字串 $5=新字串
  total=$((total+1))
  rm -rf "$DST"; cp -R "$SRC" "$DST"
  python3 - "$DST/$3" "$4" "$5" <<'PYEOF'
import sys
p, old, new = sys.argv[1], sys.argv[2], sys.argv[3]
s = open(p).read()
n = s.count(old)
if n != 1:
    print(f"   ⚠ 植入點出現 {n} 次（必須 1 次）"); sys.exit(3)
open(p, "w").write(s.replace(old, new))
PYEOF
  if [ $? -ne 0 ]; then echo "🔴 [$1] 植入失敗"; return; fi
  out=$(node scripts/_hcb-claims-2026-10-25.mjs _tmp-hc-negctl 2>&1); rc=$?
  red=$(printf "%s\n" "$out" | grep "^  🔴" | sed 's/^  🔴 //')
  if [ $rc -ne 0 ] && printf "%s\n" "$red" | grep -q -- "$2"; then
    pass=$((pass+1)); echo "✅ [$1] 紅在：$(printf "%s\n" "$red" | grep -- "$2" | head -1)"
  else
    echo "🔴 [$1] 沒抓到（rc=${rc}）；紅的是：${red:-（全綠）}"
  fi
}

P=components/print.css
plant "正文不換襯線"           "正文 12pt"                    $P '  body { font-family: var(--hc-serif, "Linux Libertine", Georgia, Times, serif); background: #fff; color: #000; }' '  body { background: #fff; color: #000; }'
# 🔴 第一版植入「拿掉 font-size: 12pt」全綠：12pt＝16px，正好等於螢幕字級 —— 那個宣告在數值上冗餘（原站同）。
#    紙上真正改變的是行高（26px → 16pt＝21.33px）⇒ 改植入行高。
plant "正文行高不換 pt"         "正文 12pt"                    $P '.hc-body p { font-size: 12pt; line-height: 16pt;' '.hc-body p { font-size: 12pt;'
plant "h3 沒拉回無襯線"         "h3 無襯線"                    $P '  .hc-h3, figure, table, ul, ol, dl, .hc-printfooter { font-family: var(--hc-sans, sans-serif); }' '  figure, table, ul, ol, dl, .hc-printfooter { font-family: var(--hc-sans, sans-serif); }'
plant "h2 也被拉成無襯線"       "h2 仍是襯線"                  $P '  .hc-h3, figure, table, ul, ol, dl, .hc-printfooter { font-family: var(--hc-sans, sans-serif); }' '  .hc-h2, .hc-h3, figure, table, ul, ol, dl, .hc-printfooter { font-family: var(--hc-sans, sans-serif); }'
plant "外部連結不印網址"         "外部連結全部印網址"            $P '    content: " (" attr(href) ")";' '    content: "";'
plant "協定相對沒補 https:"      "補上 https:"                  $P '  .hc-ext[href^="//"]:not(.hc-ext--free)::after { content: " (https:" attr(href) ")"; }' ''
plant "通殺：所有連結都印"       "內部連結一個都不印"            $P '  .hc-ext:not(.hc-ext--free)::after {' '  .hc-body a:not(.hc-ext--free)::after {'
plant "裸網址也重印"             "裸網址連結"                    $P '  .hc-ext:not(.hc-ext--free)::after {' '  .hc-ext::after {'
plant "nourl 失效"               "hc-nourl"                     $P '  .hc-nourl .hc-ext::after { content: none; }' ''
plant "連結留藍色"               "連結字色跟正文"                $P '  a, .hc-wikilink, .hc-ext { color: inherit !important;' '  a, .hc-wikilink, .hc-ext {'
plant "printfooter 螢幕也顯示"   "screen 下 printfooter 不可見"  components/components.css '@media screen { .hc-printfooter { display: none; } }' ''
plant "printfooter 用一般規則藏" "printfooter 可見"              components/components.css '@media screen { .hc-printfooter { display: none; } }' '.hc-printfooter { display: none; }'
plant "noprint 沒 !important"    "全部消失"                      $P '.hc-collapsible__toggle, .hc-footer, nav { display: none !important; }' '.hc-collapsible__toggle, .hc-footer, nav { display: none; }'
plant "摺疊不展開"               "收起的內容展開"                $P '  .hc-collapsible[data-collapsed] .hc-collapsible__content { display: revert !important; }' ''
plant "表格可被切開"             "break-inside: avoid"          $P '  .hc-table { background: #fff; border: 1pt solid #aaa; font-size: 10pt; break-inside: avoid; }' '  .hc-table { background: #fff; border: 1pt solid #aaa; font-size: 10pt; }'
plant "表頭底色上紙"             "表頭底色白"                    $P '  .hc-table th, .hc-table td { border: 1pt solid #aaa; padding: .4em .6em; background: #fff !important; color: #000 !important; }' '  .hc-table td { border: 1pt solid #aaa; padding: .4em .6em; background: #fff !important; color: #000 !important; }'
# 🔴 第一版全綠：例頁網址都有「/」，Chrome 本來就能在那裡斷（paper-trail 同形）。
#    例頁 cite-note-2 補一條沒有斷點的長 query（vid=…，160 字元）才有鑑別力。
plant "長網址不斷行"             "超出紙寬"                      $P '    word-break: break-all; overflow-wrap: break-word;   /* 原站逐字 —— 長網址不撐破版心 */' ''
plant "token 不包 screen"        "night 不上紙"                  tokens/colors.css '@media screen {
  :root {
    color-scheme: light;' '@media all {
  :root {
    color-scheme: light;'
plant "JS 列印前切淺色"          "不處理列印"                    components/components.bundle.js '  window.HardCopy = api;' '  window.HardCopy = api; window.addEventListener("beforeprint", function () { setTheme(document, "day"); });'

rm -rf bundles/_tmp-hc-negctl
echo; echo "負向控制 $pass/$total"
[ $pass -eq $total ]
