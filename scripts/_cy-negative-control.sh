#!/usr/bin/env bash
# _cy-negative-control.sh — 證明 _cy-contrast.mjs 有鑑別力
#
# 🔴 為什麼需要：34/34 全綠，正是驗證器壞掉時會產生的畫面。
#    「該響時響」與「不該響時靜默」兩個方向都要測（scripts/AGENTS.md）。
#
# 做法：植入 7 個「我真的會犯」的 bug，每個都必須讓驗證器變紅；
#      全部還原後必須回到全綠。
#
# 🔴 每次植入前先斷言 old 字串真的存在且唯一 —— 否則 sed 沒改到，
#    驗證器照樣綠，而我會把它當成「沒抓到」。
set -u
cd "$(dirname "$0")/.." || exit 1

CSS=bundles/contrast-yield/tokens/colors.css
BAK=$(mktemp /tmp/cy-colors-XXXX.css)
cp "$CSS" "$BAK"
restore() { cp "$BAK" "$CSS"; }
trap 'restore; rm -f "$BAK"' EXIT

pass=0; fail=0

plant() {  # $1=說明  $2=old  $3=new
  local label="$1" old="$2" new="$3"
  restore
  local cnt
  cnt=$(grep -c -- "$old" "$CSS" || true)
  if [ "$cnt" != "1" ]; then
    echo "  🔴 植入失敗（'$old' 出現 $cnt 次，需剛好 1 次）— $label"
    fail=$((fail+1)); return
  fi
  # 用 python 做字面取代，避免 sed 的正則歧義
  python3 - "$CSS" "$old" "$new" <<'PY'
import sys
p, old, new = sys.argv[1], sys.argv[2], sys.argv[3]
t = open(p, encoding='utf-8').read()
assert t.count(old) == 1
open(p, 'w', encoding='utf-8').write(t.replace(old, new))
PY
  if node scripts/_cy-contrast.mjs >/dev/null 2>&1; then
    echo "  🔴 沒抓到：$label"
    fail=$((fail+1))
  else
    echo "  ✅ 抓到：$label"
    pass=$((pass+1))
  fi
  restore
}

echo "植入 7 個真的會犯的 bug ─────────────────────────────────"

# ① 用了一個看起來很正常但對比不足的灰（tategaki 那次就是這個形狀）
plant "muted 改成對比不足的 #8A8A8A（看起來很正常的灰）" \
      "--cy-muted:           #565C65;" \
      "--cy-muted:           #8A8A8A;"

# ② forced-colors 區塊漏掉一個 token → 該 token 會殘留死色碼
plant "forced-colors 漏掉 --cy-visited 的覆寫" \
      "    --cy-visited:       VisitedText;" \
      ""

# ③ forced-colors 裡殘留色碼（最像「已經處理過」的錯法）
plant "forced-colors 裡把 --cy-focus 寫成色碼而非 Highlight" \
      "    --cy-focus:         Highlight;" \
      "    --cy-focus:         #2491FF;"

# ④ prefers-contrast: more 把色相換掉（換色 ≠ 提高對比）
plant "more 模式把 success 從綠換成藍（換色相）" \
      "    --cy-success:       #0B3D14;" \
      "    --cy-success:       #0B1F3D;"

# ⑤ more 模式其實沒有變高（照抄一般模式的值）
plant "more 模式的 error 照抄一般模式（沒真的提高）" \
      "    --cy-error:         #6B1410;" \
      "    --cy-error:         #D83933;"

# ⑥ less 模式把文字變灰（那是變難讀，不是降對比）
plant "less 模式把文字改成 #9A9A9A（誤把降對比做成變難讀）" \
      "    --cy-ink:           #2E2E2E;" \
      "    --cy-ink:           #9A9A9A;"

# ⑦ 白字疊在對比不足的按鈕底上
plant "主按鈕底改成 #4D8FE8（白字踩線失敗）" \
      "  --cy-accent-strong:   #0050D8;" \
      "  --cy-accent-strong:   #4D8FE8;"

echo
echo "還原後必須回到全綠 ──────────────────────────────────────"
restore
if node scripts/_cy-contrast.mjs >/dev/null 2>&1; then
  echo "  ✅ 還原後全綠（驗證器不是「永遠都紅」）"
  pass=$((pass+1))
else
  echo "  🔴 還原後仍是紅的 —— 植入沒清乾淨或驗證器本來就壞"
  fail=$((fail+1))
fi

echo
echo "───────────────────────────────────────────────────────"
echo "$pass 通過 / $fail 失敗"
[ "$fail" -eq 0 ]
