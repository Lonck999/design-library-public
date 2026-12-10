#!/bin/bash
# 🔴 負向對照：證明 _lx-layout-check.mjs 真的會抓，不是永遠印 31/31。
#
# 做法：往 bundle 的 CSS 植入真實的缺陷 → 跑檢查（必須紅）→ 還原 → 再跑（必須綠）。
# 🔴 還原用 `git checkout`，不用 cp 備份 —— 備份可能備到植入後的版本。
# 🔴 每一次植入都先確認「植入真的生效」（grep 得到），否則測到的是空氣。
set -e
cd ~/AIAgent/design-library

CSS=bundles/latex-manuscript/components/components.css
LAY=bundles/latex-manuscript/components/layout.css
FON=bundles/latex-manuscript/tokens/fonts.css

# 開工前要求工作區對這三個檔是乾淨的（否則還原會把使用者的改動一起丟掉）
if ! git diff --quiet -- "$CSS" "$LAY" "$FON"; then
  echo "✗ $CSS / $LAY / $FON 有未提交的改動 —— 先 commit 再跑這支"
  exit 2
fi

pass=0; fail=0

run() { (cd scripts && node _lx-layout-check.mjs >/dev/null 2>&1); }

inject() { # inject <檔> <舊字串> <新字串> <說明>
  local f="$1" old="$2" new="$3" desc="$4"
  # 🔴 植入失敗要算一筆 fail 並繼續，不可 abort 整份測試
  #    （abort 會讓後面的項目從沒跑過，而輸出看起來只是「短了一點」）
  set +e
  python3 - "$f" "$old" "$new" <<'PY'
import sys
p, old, new = sys.argv[1], sys.argv[2], sys.argv[3]
s = open(p, encoding='utf-8').read()
n = s.count(old)
if n != 1:
    sys.stderr.write(f"植入目標出現 {n} 次（需要剛好 1 次）\n")
    sys.exit(3)
open(p, 'w', encoding='utf-8').write(s.replace(old, new))
PY
  local prc=$?
  set -e
  if [ "$prc" != 0 ]; then
    echo "  ✗ [$desc] 植入目標找不到／不唯一 —— 這項等於沒測"
    fail=$((fail+1))
    git checkout -- "$f"
    return 0
  fi
  # 🔴 確認植入真的生效
  if ! grep -qF -- "$new" "$f"; then
    echo "  ✗ [$desc] 植入沒生效"
    fail=$((fail+1))
    git checkout -- "$f"
    return 0
  fi
  set +e; run; rc=$?; set -e
  git checkout -- "$f"
  if ! git diff --quiet -- "$f"; then
    echo "  ✗ [$desc] 還原失敗"; fail=$((fail+1)); return 0
  fi
  if [ "$rc" != 0 ]; then
    echo "  ✓ [$desc] 檢查抓到了"
    pass=$((pass+1))
  else
    echo "  ✗ [$desc] 植入後仍然全綠 —— 這項沒有被測到"
    fail=$((fail+1))
  fi
}

echo "① 基準：未植入應該全綠"
if run; then echo "  ✓ 基準全綠"; pass=$((pass+1));
else echo "  ✗ 基準就是紅的，後面測不出東西"; exit 1; fi

echo
echo "② 植入真實缺陷，每一個都必須被抓到"

inject "$CSS" 'text-align: var(--lx-justify);' 'text-align: left;' \
  '把兩端對齊關掉'

inject "$CSS" 'hyphens: var(--lx-hyphens);
  -webkit-hyphens: var(--lx-hyphens);

  /* 斷字細節' 'hyphens: none;
  -webkit-hyphens: none;

  /* 斷字細節' \
  '把正文自動斷字關掉'

inject "$CSS" '.lx-indent-pars p {
  text-indent: var(--lx-indent);' '.lx-indent-pars p {
  text-indent: 0;' \
  '把首行縮排拿掉'

inject "$CSS" '.lx-indent-pars h2 + p,' '.lx-indent-pars h2XX + p,' \
  '破壞「h2 之後不縮排」的相鄰選擇器'
# ⚠️ 第一版injec 的是 `h1 + p`，但檢查量的是 `h2 + p` ——
#    植入後全綠**不是檢查漏了**，是我植到一條檢查沒在看的規則上。
#    改植 h2 那條（真正被量的）。

inject "$CSS" '.lx-author {
  margin: 0.85rem 0;
  text-align: center;
  font-variant-caps: var(--lx-caps-small);' '.lx-author {
  margin: 0.85rem 0;
  text-align: center;
  font-variant-caps: normal;' \
  '作者名的小型大寫關掉'

inject "$CSS" '.lx-indent-pars > p:first-of-type {' '.lx-indent-pars > p:first-child-XX {' \
  '還原成會被側註擋掉的 :first-child 型缺陷'

inject "$LAY" 'float: right;
  clear: right;' 'float: none;
  clear: right;' \
  '側註不再 float（正文不繞流）'

inject "$LAY" 'margin-right: var(--lx-side-offset);' 'margin-right: 0;' \
  '側註不再浮到版心外'

inject "$CSS" '  border: 0;
  vertical-align: baseline;' '  border: 1px solid;
  vertical-align: baseline;' \
  '表格加上直線（違反 booktabs）'

inject "$CSS" '.lx-code,
.lx-pre,
.lx-kbd {
  hyphens: none;' '.lx-code,
.lx-pre,
.lx-kbd {
  hyphens: auto;' \
  '碼區開啟斷字'

inject "$CSS" "content: 'Theorem ' counter(lx-theorem) '. ';" "content: '';" \
  '定理編號的 counter 拿掉'

inject "$CSS" 'text-indent: calc(-1 * var(--lx-space-m));' 'text-indent: 0;' \
  '參考文獻的懸掛縮排拿掉'

inject "$FON" '--lx-measure: 80ch;' '--lx-measure: 100%;' \
  '版心從 ch 改成百分比（行長不再固定）'

inject "$FON" '--lx-numerals-body:  oldstyle-nums proportional-nums;' \
  '--lx-numerals-body:  normal;' \
  '正文舊體數字關掉'

echo
echo "③ 全部還原後應該回到全綠"
if git diff --quiet -- "$CSS" "$LAY" "$FON"; then
  if run; then echo "  ✓ 還原後全綠"; pass=$((pass+1));
  else echo "  ✗ 還原後卻是紅的 —— 還原不完整"; fail=$((fail+1)); fi
else
  echo "  ✗ 還原不乾淨（git diff 非空）"; fail=$((fail+1))
fi

echo
echo "pass=$pass fail=$fail"
[ "$fail" = 0 ] || exit 1
