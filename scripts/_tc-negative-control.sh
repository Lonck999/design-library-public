#!/usr/bin/env bash
# _tc-negative-control.sh — 證明 _tc-vertical-verify.mjs 真的抓得到問題
#
# 🔴 存在理由：29/29 全綠正是「驗證器壞掉時」會做的事。
#    修完偵測腳本不可只看它變綠 —— 要植入 bug → 跑 → 還原 → 再跑。
#    而且要**確認植入真的生效**，不然「還原後全綠」證明不了任何事。
#
# 用法：bash scripts/_tc-negative-control.sh
set -u
cd "$(dirname "$0")/.." || exit 1

LAYOUT=bundles/tategaki-column/components/layout.css
COMP=bundles/tategaki-column/components/components.css
JS=bundles/tategaki-column/components/components.bundle.js
BK=/tmp/tc-neg-backup-$$
mkdir -p "$BK"
cp "$LAYOUT" "$BK/layout.css"
cp "$COMP" "$BK/components.css"
cp "$JS" "$BK/components.bundle.js"

restore() { cp "$BK/layout.css" "$LAYOUT"; cp "$BK/components.css" "$COMP"; cp "$BK/components.bundle.js" "$JS"; }
trap 'restore; rm -rf "$BK"' EXIT INT TERM

# 基準：必須先是全綠，否則後面的紅燈分不出是植入造成的還是本來就紅
echo "=== 基準（應全綠）"
if node scripts/_tc-vertical-verify.mjs >/tmp/tc-base.txt 2>&1; then
  echo "  ✓ 基準全綠：$(tail -1 /tmp/tc-base.txt)"
else
  echo "  ✗ 基準就不是全綠，先修好再跑負向控制"; tail -3 /tmp/tc-base.txt; exit 2
fi

FAILED=0
probe() {           # probe <名稱> <檔案> <old> <new> <該變紅的關鍵字>
  local name="$1" file="$2" old="$3" new="$4" expect="$5"
  # 🔴 先確認植入真的生效（字串存在且唯一）。
  #    ⚠ 不可用 `grep -cF` —— 它算的是**符合的行數**，
  #      多行植入字串會被拆成好幾行各自比對，回報的數字毫無意義
  #      （本檔初版就是這樣，3 個多行植入全部被誤判成「植入無效」）。
  #      計數與替換一律交給 python 做整體字串比對。
  if ! OLD="$old" NEW="$new" python3 - "$file" <<'PY'
import os, sys
p = sys.argv[1]
o, n = os.environ['OLD'], os.environ['NEW']
t = open(p, encoding='utf-8').read()
c = t.count(o)
if c != 1:
    print(f'COUNT={c}', file=sys.stderr)
    sys.exit(1)
open(p, 'w', encoding='utf-8').write(t.replace(o, n, 1))
PY
  then
    echo "  ✗ [$name] 植入字串在 $file 不是恰好出現 1 次 —— 這個植入無效，不是程式沒問題"
    FAILED=$((FAILED+1)); return
  fi
  local out rc
  out=$(node scripts/_tc-vertical-verify.mjs 2>&1); rc=$?
  restore
  if [ $rc -eq 0 ]; then
    echo "  ✗ [$name] 植入後仍然全綠 —— 驗證器對這個問題是盲的"
    FAILED=$((FAILED+1))
  elif echo "$out" | grep -q "✗.*$expect"; then
    echo "  ✓ [$name] 該紅的紅了：$(echo "$out" | grep "✗" | head -1 | sed 's/^ *//')"
  else
    echo "  ⚠ [$name] 有紅但不是預期那一項（預期含「$expect」）："
    echo "$out" | grep "✗" | head -3 | sed 's/^/      /'
    FAILED=$((FAILED+1))
  fi
}

echo
echo "=== 植入 1：把軸向映射改回錯的（padding-inline-start → padding-block-start）"
echo "    這是本次真的犯過的 bug —— 圖標留白跑到右側，畫面不壞也不報錯"
probe "軸向映射" "$LAYOUT" \
  "padding-inline-start: var(--tc-space-2xl);" \
  "padding-block-start: var(--tc-space-2xl);" \
  "窄而高"

echo
echo "=== 植入 2：把 .tc-horizontal 的 specificity 降回打不贏的寫法"
echo "    這也是真的犯過的 —— class 加上去了但 computed 沒變"
probe "切換 specificity" "$LAYOUT" \
  ".tc-horizontal.tc-horizontal {" \
  ".tc-horizontal {" \
  "horizontal-tb"

echo
echo "=== 植入 3：把 line-break 的選擇器拿掉 .tc-column-page"
echo "    真的犯過 —— 禁則在唯一排本文的容器上從未生效"
probe "禁則選擇器" "$LAYOUT" \
  ".tc-prose,
.tc-column-page {
  line-break: strict;" \
  ".tc-prose {
  line-break: strict;" \
  "JIS 禁則"

echo
echo "=== 植入 4：讓 columnPage 退回 tcy(ruby(x)) 的雙重逃脫（真的犯過的寫法）"
echo "    ⚠ 初版的植入是「把非 ruby 區段多包一層 esc()」—— 那對純文字是無害的"
echo "      no-op，所以「植入後全綠」證明不了驗證器是盲的。要植入真的那個寫法。"
probe "雙重逃脫" "$JS" \
  "           inline(list[i]) + '</p>';" \
  "           tcy(ruby(list[i])) + '</p>';" \
  "逃脫"

echo
echo "=== 植入 5：拿掉 --tc-spine，讓所有書脊同色"
probe "書脊色" "$COMP" \
  "border-inline-start: 6px solid var(--tc-spine, var(--tc-series-bun));" \
  "border-inline-start: 6px solid var(--tc-series-bun);" \
  "書脊色因叢書而異"

echo
echo "=== 植入 6：拿掉傍点（讓 <em> 的合成斜體回來）"
probe "傍点" "$COMP" \
  "  text-emphasis-style: filled dot;       /* 実線の丸 —— 最常見的傍点 */" \
  "  text-emphasis-style: none;" \
  "傍点"

echo
echo "=== 植入 7：關掉 assertNoWritingModeChange 的擋阻（負向控制的負向控制）"
probe "自我防線" "$JS" \
    "    if (before !== after) {
      throw new Error(" \
    "    if (false) {
      throw new Error(" \
  "會被擋下"

echo
if [ $FAILED -eq 0 ]; then
  echo "✅ 7 個植入全部被抓到 —— 驗證器有鑑別力"
else
  echo "🔴 $FAILED 個植入沒被抓到 —— 那幾項是假的綠燈"
fi
exit $FAILED
