#!/usr/bin/env bash
# _cy-verify-negative.sh — 證明 _cy-verify.mjs 有鑑別力
#
# 🔴 40/40 全綠正是驗證器壞掉時的畫面。
#    「該響時響」與「不該響時靜默」兩個方向都要測。
#
# 植入的 7 個 bug 全部是**我真的會犯、而且五支通用驗證器都抓不到**的：
# 它們的共同點是「畫面在一般模式下完全正常，只有高對比模式壞掉」。
#
# 🔴 每次植入前斷言 old 出現剛好 1 次 —— 否則沒改到而驗證器照樣綠，
#    我會誤以為「驗證器沒抓到」。
set -u
cd "$(dirname "$0")/.." || exit 1

B=bundles/contrast-yield
FILES=("$B/tokens/colors.css" "$B/components/components.css" "$B/components/layout.css")
BAKDIR=$(mktemp -d /tmp/cy-neg-XXXX)
for f in "${FILES[@]}"; do cp "$f" "$BAKDIR/$(basename "$f")"; done
restore() { for f in "${FILES[@]}"; do cp "$BAKDIR/$(basename "$f")" "$f"; done; }
trap 'restore; rm -rf "$BAKDIR"' EXIT

pass=0; fail=0

plant() {  # $1=說明 $2=檔案 $3=old $4=new
  local label="$1" file="$2" old="$3" new="$4"
  restore
  python3 - "$file" "$old" "$new" <<'PY' || { echo "  🔴 植入失敗（字串不唯一或不存在）— $label"; return 1; }
import sys
p, old, new = sys.argv[1], sys.argv[2], sys.argv[3]
t = open(p, encoding='utf-8').read()
n = t.count(old)
if n != 1:
    print(f"       old 出現 {n} 次（需 1 次）")
    sys.exit(1)
open(p, 'w', encoding='utf-8').write(t.replace(old, new))
PY
  if [ $? -ne 0 ]; then fail=$((fail+1)); restore; return; fi

  if node scripts/_cy-verify.mjs >/dev/null 2>&1; then
    echo "  🔴 沒抓到：$label"
    fail=$((fail+1))
  else
    echo "  ✅ 抓到：$label"
    pass=$((pass+1))
  fi
  restore
}

echo "植入 7 個「一般模式看不出來」的 bug ────────────────────"

# ① 四個 alert 的圖示撞成同一個
#    ⚠ 初版我把 success 的 "✓" 改成 "•"，但基底 .cy-alert::before 本來就是 "•"，
#      改完四個仍是 {i, •, !, ✕} 四種 —— **植入無效，不是驗證器失職**。
#      改成撞 warning 的 "!"，才是真的碰撞。
plant "success 與 warning 用同一個圖示（顏色一塌就無法區分）" \
      "$B/components/components.css" \
      '.cy-alert--success::before { content: "✓"; }' \
      '.cy-alert--success::before { content: "!"; }'

# ② 焦點環改用 box-shadow（forced-colors 下整個消失）
plant "焦點環改用 box-shadow（高對比下沒有焦點指示）" \
      "$B/components/layout.css" \
      "  outline: var(--cy-focus-width) solid var(--cy-focus);" \
      "  box-shadow: 0 0 0 var(--cy-focus-width) var(--cy-focus);"

# ③ 連結拿掉底線（顏色失效後沒有連結訊號）
plant "連結拿掉底線（顏色失效後沒有連結訊號）" \
      "$B/components/layout.css" \
      "  text-decoration: underline;
  text-underline-offset: 2px;" \
      "  text-decoration: none;"

# ④ forced-colors 下不補 border（inset 陰影被移除後外框消失）
plant "forced-colors 下不補 border（外框按鈕整個消失）" \
      "$B/components/components.css" \
      "    border: var(--cy-bw) solid ButtonText;
    padding: calc(var(--cy-space-xs) - var(--cy-bw)) calc(var(--cy-space-s) - var(--cy-bw));" \
      ""

# ⑤ 補了 border 但沒扣 padding（尺寸跑掉 4px，一般模式看不到）
plant "補 border 卻沒扣 padding（高對比下版面位移）" \
      "$B/components/components.css" \
      "    padding: calc(var(--cy-space-xs) - var(--cy-bw)) calc(var(--cy-space-s) - var(--cy-bw));" \
      "    padding: var(--cy-space-xs) var(--cy-space-s);"

# ⑥ 標籤在 forced-colors 下不換線型（四個一模一樣的框）
plant "標籤在 forced-colors 下不換線型（四個變成一樣）" \
      "$B/components/components.css" \
      "  .cy-tag--success { border-style: double; border-width: 3px; }" \
      "  .cy-tag--success { border-style: solid; }"

# ⑦ prefers-contrast: less 把文字變灰（誤把降對比做成變難讀）
plant "less 模式把文字改成 #9A9A9A（降對比 ≠ 變難讀）" \
      "$B/tokens/colors.css" \
      "    --cy-ink:           #2E2E2E;" \
      "    --cy-ink:           #9A9A9A;"

echo
echo "還原後必須回到全綠 ──────────────────────────────────────"
restore
if node scripts/_cy-verify.mjs >/dev/null 2>&1; then
  echo "  ✅ 還原後全綠（驗證器不是「永遠都紅」）"
  pass=$((pass+1))
else
  echo "  🔴 還原後仍是紅的"
  fail=$((fail+1))
fi

echo
echo "───────────────────────────────────────────────────────"
echo "$pass 通過 / $fail 失敗"
[ "$fail" -eq 0 ]
