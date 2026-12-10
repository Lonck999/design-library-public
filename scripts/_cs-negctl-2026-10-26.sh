#!/usr/bin/env bash
# 2026-10-26 clamp-shelf 負向控制：每拆掉一個機制，對應的斷言必須轉紅
# 用法：bash scripts/_cs-negctl-2026-10-26.sh
cd "$(dirname "$0")/.." || exit 1
pass=0; total=0
expect() {  # $1=NEG 名稱  $2=必須出現在 FAIL 清單裡的斷言關鍵字
  local neg="$1" key="$2" out
  total=$((total+1))
  out=$(NEG="$neg" node scripts/_cs-claims-2026-10-26.mjs 2>&1)
  if printf '%s\n' "$out" | grep '^FAIL:' | grep -q -- "$key"; then
    pass=$((pass+1)); printf '✅ NEG=%-9s → 紅了「%s」\n' "$neg" "$key"
  else
    printf '🔴 NEG=%-9s → 預期紅「%s」但沒紅\n' "$neg" "$key"
    printf '%s\n' "$out" | grep -E '^FAIL:|^[0-9]+/' | sed 's/^/      /'
  fi
}
expect minw     "沒有水平捲動"           # 拿掉 flex/grid 子項的 min-inline-size:0 ⇒ 撐破
expect nowrap   "都是一行"               # 拿掉 nowrap ⇒ 換行，不是省略
expect clamp    "實際行數 = 它的 line-clamp"  # 拿掉 line-clamp ⇒ 長高
expect reserve  "佔滿 N 行高"            # 拿掉 N×1lh 預留 ⇒ 短卡片矮一截（等高那條是 grid stretch 給的，不受影響）
expect anywhere "網址／雜湊／檔名"        # 拿掉 overflow-wrap:anywhere ⇒ 網址撐破框
expect print    "print 下截斷全部解除"    # 紙上還在截
expect token    "內容角色決定"            # 元件覆寫成寫死的數字
expect title    "才有 title"             # JS 不補 title
echo
echo "$pass/$total"
[ "$pass" -eq "$total" ]
