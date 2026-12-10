#!/usr/bin/env bash
# 2026-10-27 kinsoku-clamp 負向控制：每拆掉一個機制，對應的斷言必須轉紅
# 用法：bash scripts/_kc-negctl-2026-10-27.sh
cd "$(dirname "$0")/.." || exit 1
pass=0; total=0
expect() {  # $1=NEG 名稱  $2=必須出現在 FAIL 清單裡的斷言關鍵字
  local neg="$1" key="$2" out
  total=$((total+1))
  out=$(NEG="$neg" node scripts/_kc-claims-2026-10-27.mjs 2>&1)
  if printf '%s\n' "$out" | grep '^FAIL:' | grep -q -- "$key"; then
    pass=$((pass+1)); printf '✅ NEG=%-9s → 紅了「%s」\n' "$neg" "$key"
  else
    printf '🔴 NEG=%-9s → 預期紅「%s」但沒紅\n' "$neg" "$key"
    printf '%s\n' "$out" | grep -E '^FAIL:|^[0-9]+/' | sed 's/^/      /'
  fi
}
expect em       "繁中被截的元素也是完整 N 行"   # 原站退路 max-height:4.55em ⇒ 行高 1.7 時第 3 行被切半
expect anywhere "無斷點英數串"                   # 拿掉 overflow-wrap:anywhere ⇒ 長英數串撐出卡片
expect breakall "短英文單字"                   # 換成原站 .Wnq6kW_small 的 break-all ⇒ 放得下的英文字也被切
expect cq       "窄卡（< 15rem）"              # 拿掉容器 ⇒ 窄卡停在 3 行
expect minw     "沒有水平捲動"                 # 拿掉 flex 子項 min-inline-size:0 ⇒ 撐破
expect lang     "ja 與 zh-Hant 的行高不同"      # 繁中改用日文的行高與字型
expect strict   "行首沒有禁則字"               # line-break: anywhere ⇒ 。」可以落在行首
expect token    "行數由內容角色決定"           # 書名覆寫成寫死的 5 ⇒ 與 --kc-lines-book 不符
echo
echo "$pass/$total"
[ "$pass" -eq "$total" ]
