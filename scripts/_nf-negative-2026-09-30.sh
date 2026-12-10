#!/usr/bin/env bash
# _nf-negative-2026-09-30.sh — nhs-forced 的負向控制
#
# 🔴 為什麼需要：驗證全綠時，「它真的有鑑別力」與「它其實什麼都沒驗」
#    在報表上長得一模一樣。所以逐一植入「真的會犯的 bug」，看誰抓得到。
#
# 🔴 受測對象是既有三關（audit-render / verify / check-bundles），
#    植入的是 bundle CSS 裡「一般模式下看不出來」的三個坑，
#    外加一個「一定會被抓到」的對照組（④）證明關卡本身沒壞。
#
# ⚠ 這支同時回答一個更重要的問題：
#    **既有防線對「透明邊框被刪掉」這種沉默失敗有沒有鑑別力？**
#    若①②③全綠，那不是本腳本失敗，是一個要寫進 KNOWN-ISSUES 的真發現。
set -u
cd "$(dirname "$0")/.."
CSS=bundles/nhs-forced/components/components.css
BAK=/tmp/nf-components-$$.css
cp "$CSS" "$BAK"
echo "備份 → $BAK"
restore() { cp "$BAK" "$CSS"; }
trap restore EXIT

run_all() {
  local tag="$1"
  local hit=0
  (cd scripts && node audit-render.mjs nhs-forced >/tmp/nf-ar.txt 2>&1) || hit=1
  grep -qE 'lowContrast: [^n]|dirty: [^n]|edgeBleed: [^n]' /tmp/nf-ar.txt && hit=1
  node scripts/verify.mjs nhs-forced >/tmp/nf-vf.txt 2>&1 || hit=1
  grep -q '需要修正' /tmp/nf-vf.txt && hit=1
  node scripts/check-bundles.mjs nhs-forced >/tmp/nf-cb.txt 2>&1 || hit=1
  if [ "$hit" = "1" ]; then
    echo "  >> $tag ：有關卡抓到了 (PASS)"
  else
    echo "  >> $tag ：三關全綠，這個 bug 會靜默出貨 (MISS)"
  fi
}

echo
echo "=== 基準（未植入，應該全綠＝MISS）==="
run_all "基準"

echo
echo "=== 植入1：拿掉按鈕的透明邊框（高對比下按鈕失去外框）==="
perl -0pi -e 's/border: var\(--nf-edge\) solid transparent;/border: 0 solid transparent;/' "$CSS"
if grep -q 'border: 0 solid transparent;' "$CSS"; then echo "    植入生效"; else echo "    植入沒生效，本項作廢"; fi
run_all "植入1"
restore

echo
echo "=== 植入2：焦點環改用 box-shadow（高對比下焦點完全消失）==="
perl -0pi -e 's/  outline: var\(--nf-focus-width\) solid transparent;\n  outline-offset: var\(--nf-focus-offset\);/  box-shadow: 0 0 0 4px var(--nf-focus);\n  outline: none;/' "$CSS"
if grep -q 'outline: none;' "$CSS"; then echo "    植入生效"; else echo "    植入沒生效，本項作廢"; fi
run_all "植入2"
restore

echo
echo "=== 植入3：卡片拿掉隱形邊框（高對比下卡片消失）==="
perl -0pi -e 's/  border: 1px solid transparent;     \/\* ← 隱形邊界，見上方說明 \*\//  \/* removed *\//' "$CSS"
if grep -q '/\* removed \*/' "$CSS"; then echo "    植入生效"; else echo "    植入沒生效，本項作廢"; fi
run_all "植入3"
restore

echo
echo "=== 植入4（對照組，必須被抓到）：卡片文字改成淺灰 ==="
perl -0pi -e 's/  background-color: var\(--nf-surface\);\n  color: var\(--nf-ink\);/  background-color: var(--nf-surface);\n  color: #CCCCCC;/' "$CSS"
if grep -q '#CCCCCC' "$CSS"; then echo "    植入生效"; else echo "    植入沒生效，本項作廢"; fi
run_all "植入4"
restore

echo
echo "=== 還原後複驗（必須回到全綠＝MISS）==="
run_all "還原"

echo
echo "判讀："
echo "  1/2/3 若是 MISS ＝ 既有防線對本 bundle 的核心主張無效 —— 寫進 KNOWN-ISSUES。"
echo "  4 必須 PASS —— 若 4 也 MISS，代表關卡本身壞了，1/2/3 的結果不可採信。"
