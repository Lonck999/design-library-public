#!/usr/bin/env bash
# 2026-10-28 xheight-tie 負向控制：每拆掉一個機制，對應的斷言必須轉紅
# 用法：bash scripts/_xt-negctl-2026-10-28.sh
cd "$(dirname "$0")/.." || exit 1
pass=0; total=0
expect() {  # $1=NEG 名稱  $2=必須出現在 FAIL 清單裡的斷言關鍵字
  local neg="$1" key="$2" out
  total=$((total+1))
  out=$(NEG="$neg" node scripts/_xt-claims-2026-10-28.mjs 2>&1)
  if printf '%s\n' "$out" | grep '^FAIL:' | grep -q -- "$key"; then
    pass=$((pass+1)); printf '✅ NEG=%-7s → 紅了「%s」（共 %s 條紅）\n' "$neg" "$key" "$(printf '%s\n' "$out" | grep -c '^FAIL:')"
  else
    printf '🔴 NEG=%-7s → 預期紅「%s」但沒紅\n' "$neg" "$key"
    printf '%s\n' "$out" | grep -E '^FAIL:|^[0-9]+/' | sed 's/^/      /'
  fi
}
expect fsa    "換五個系統字型"         # 拿掉 font-size-adjust ⇒ 系統字型 x-height 各自為政
expect tier   "三個字重角色"           # 全部用內文比例 ⇒ 只剩一檔
expect em     "那些元素的段距仍是 0.5lh"  # 換回原站被蓋掉的 0.75em ⇒ 行高 1.25em 的元素段距錯
expect nudge  "icon 位移"             # 位移歸零 ⇒ icon 對齊行盒中線不是小寫中線
expect sizeem "icon 尺寸"             # icon 改 1em ⇒ 不再問 cap
expect trim   "Copy 鈕高度"           # 拿掉 text-box-trim ⇒ 行盒的 half-leading 回來
expect weight "點 radio）內文字重"     # 手動深色時字重沒降
expect minw   "沒有水平捲動"           # 主欄最小寬 30rem ⇒ 390 撐破
echo
# 基準：不植入時必須全綠
base=$(node scripts/_xt-claims-2026-10-28.mjs 2>&1 | tail -1)
total=$((total+1))
if [ "${base%%/*}" = "${base##*/}" ]; then pass=$((pass+1)); echo "✅ 基準（無植入）$base"; else echo "🔴 基準（無植入）$base"; fi
echo "$pass/$total"
[ "$pass" -eq "$total" ]
