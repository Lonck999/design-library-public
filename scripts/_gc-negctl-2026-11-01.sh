#!/usr/bin/env bash
# _gc-negctl-2026-11-01.sh — genko-cell 主張驗證的負向控制
# 每個植入（scripts/_gc-claims-2026-11-01.mjs 的 PLANTS）都是真的會犯的錯，必須轉紅（rc≠0）。
# 🔴 G-199：植入值先問 CSS.supports —— 這裡的植入全是瀏覽器支援的值（line-height／letter-spacing／
#    display／text-combine-upright: none／text-spacing-trim: normal／forced-color-adjust: auto），
#    且 _gc-claims 的斷言讀 computed／rect，所以植入沒生效就不會轉紅 ⇒ 轉紅本身即生效證據。
# 只跑 manifesto＋column 的 1440 與 forced-colors 以節省時間（QUICK 不跑 forced，故 forced 類另跑）。
set -u
cd "$(dirname "$0")/.."
pass=0; fail=0
run(){ # $1=NEG $2=env
  out=$(env NEG="$1" $2 node scripts/_gc-claims-2026-11-01.mjs 2>&1); rc=$?
  first=$(printf '%s\n' "$out" | grep -m1 '✗' | sed 's/^ *//' | cut -c1-90)
  if [ $rc -ne 0 ] && [ -n "$first" ]; then pass=$((pass+1)); echo "  ✓ 轉紅  $1  ← $first";
  else fail=$((fail+1)); echo "  ✗ 沒轉紅 $1（rc=${rc}）"; fi
}
echo "負向控制（每項都必須轉紅）"
for n in lh207 track45 nodash dashgap dashjust notcy indent1 block pemb pxgrid trim plh dashind islen; do
  run "$n" "QUICK=1 PAGES=manifesto.html,column.html"
done
# ⚠ 不植入「forced 下改回漸層」：Chrome 在 forced-colors 下自己把漸層 background-image 算成 none（實測），
#   那條規則是冗餘的 —— 植入也不會轉紅，而原因不是斷言壞了（記憶 10-05「植入全綠的第三種解釋」）。
# tcyfc：拿掉繞法 ⇒ 渲染器卡死 ⇒ CDP 逾時丟例外 ⇒ rc≠0（這就是「轉紅」的形狀）
out=$(NEG=tcyfc FORCEDONLY=1 PAGES=manifesto.html node scripts/_gc-claims-2026-11-01.mjs 2>&1); rc=$?
if [ $rc -ne 0 ] && printf '%s' "$out" | grep -q 'CDP 逾時'; then pass=$((pass+1)); echo "  ✓ 轉紅  tcyfc  ← CDP 逾時（渲染器卡死，同 _gc-fc-hang 重現）";
else fail=$((fail+1)); echo "  ✗ 沒轉紅 tcyfc（rc=${rc}）"; fi
echo; echo "$([ $fail -eq 0 ] && echo ✓ || echo ✗) $pass/$((pass+fail))"
exit $fail
