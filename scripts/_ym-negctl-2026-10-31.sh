#!/usr/bin/env bash
# 2026-10-31 yakumono-trim 負向控制：每拆掉一個機制，對應的斷言必須轉紅
# 用法：bash scripts/_ym-negctl-2026-10-31.sh
cd "$(dirname "$0")/.." || exit 1
pass=0; total=0
expect() {  # $1=NEG  $2=必須出現在 FAIL 行裡的斷言編號
  local neg="$1" key="$2" out
  total=$((total+1))
  out=$(NEG="$neg" node scripts/_ym-claims-2026-10-31.mjs 2>&1)
  if printf '%s\n' "$out" | grep '^FAIL:' | grep -q -- "$key"; then
    pass=$((pass+1)); printf '✅ NEG=%-9s → 紅了「%s」\n' "$neg" "$key"
  else
    printf '🔴 NEG=%-9s → 預期紅「%s」但沒紅\n' "$neg" "$key"
    printf '%s\n' "$out" | grep -E '^FAIL:|^[0-9]+/' | sed 's/^/      /'
  fi
}
expect trim      " ②｜"   # .ym-prose 改 space-all ⇒ 行首括號回到 1em
expect inherit   " ①｜"   # 子元素各自蓋回 normal ⇒ 繼承斷掉
expect first     " ②｜"   # space-first ⇒ 段落第一行的行首括號不砍（只砍第二行起）
expect autospace " ⑦｜"   # 關掉 autospace ⇒ 庁A 交界少 1/8em
expect heiti     " ⑥｜"   # 繁中換成沒有 halt 的 Heiti TC ⇒ 第一順位沒用上
expect jafont    " ⑤｜"   # 繁中拿日文字型排 ⇒ 置中句號被擠
expect input     " ⑧｜"   # 輸入欄與 code 也吃 trim/autospace
expect strict    " ⑨｜"   # line-break: anywhere ⇒ ァ／。可以落在行首
expect raw       " ⑩｜"   # 對照組被蓋掉 ⇒ before/after 看起來一樣
expect focus     " ⑪｜"   # 焦點框拿掉
expect space     " ⑮｜"   # 內容植入「更新到 3.2 版」（手打半形空白）
echo
echo "$pass/$total"
[ "$pass" -eq "$total" ]
