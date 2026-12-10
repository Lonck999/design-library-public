#!/bin/bash
# _ts-negative-2026-10-01.sh — 負向控制：驗證器對真的會犯的錯有沒有鑑別力
#
# 🔴 「10/10 全綠」本身不是證據 —— 一個永遠回綠的驗證器也是 10/10。
#    逐一植入會犯的 bug，每一個都必須被抓到；還原後必須回綠。
#
# 植入的六個 bug 全是「不改任何顏色值、不會 crash」的那種 ——
# 既有三關（verify / check-bundles / audit-render）對它們零鑑別力。
# 清單與後果見 scripts/_ts_inject_2026_10_01.py

set -u
cd "$(dirname "$0")/.." || exit 1

CLAIMS=scripts/_ts-claims-2026-10-01.mjs
INJECT=scripts/_ts_inject_2026_10_01.py
CSSDIR=bundles/tether-stack/components
EXPECT="12/12 通過"

BK=$(mktemp -d /tmp/ts-neg-XXXXXX)
cp "$CSSDIR/overlay.css" "$CSSDIR/top-layer.css" "$BK/"
restore() {
  cp "$BK/overlay.css"   "$CSSDIR/overlay.css"
  cp "$BK/top-layer.css" "$CSSDIR/top-layer.css"
}
trap 'restore; rm -rf "$BK"' EXIT

run() { node "$CLAIMS" 2>&1 | grep -oE '[0-9]+/[0-9]+ 通過' | tail -1; }

echo "### 基準（未植入）"
BASE=$(run)
echo "    ${BASE:-（沒抓到結果）}"
if [ "$BASE" != "$EXPECT" ]; then
  echo "🔴 基準不是 ${EXPECT}，負向控制無意義。先修好再跑。"
  exit 1
fi

# 🔴 key 由植入器自己列出，不在這裡寫死 —— 新增 probe 不用改這支
KEYS=$(python3 "$INJECT" list | cut -f1)

pass=0
total=0

echo
echo "### 逐一植入（每個都必須被抓到）"
for key in $KEYS; do
  total=$((total + 1))
  WHY=$(python3 "$INJECT" why "$key")
  if ! python3 "$INJECT" apply "$key"; then
    echo "🔴 [$key] 植入失敗 —— 這個 probe 沒有意義"
    restore
    continue
  fi
  R=$(run)
  if [ "${R:-}" = "$EXPECT" ]; then
    echo "🔴 [$key] 植入後仍 ${EXPECT} —— 對「${WHY}」沒有鑑別力"
  else
    echo "✅ [$key] 被抓到（${R:-驗證器自己掛了}）"
    echo "      ${WHY}"
    pass=$((pass + 1))
  fi
  restore
done

echo
echo "### 還原後回歸"
restore
FINAL=$(run)
echo "    ${FINAL:-（沒抓到結果）}"
if [ "$FINAL" != "$EXPECT" ]; then
  echo "🔴 還原後沒回綠 —— 備份/還原有問題，前面的結果都不可信"
  exit 1
fi
echo "✅ 還原後回綠"

echo
echo "鑑別力：$pass/$total"
[ "$pass" -eq "$total" ]
