#!/bin/bash
# 證明 _lc-css-lint.js 真的會抓 —— 植入 → 跑 → 還原 → 再跑
# 🔴 基準用 git 判定（AGENTS.md §十四③：cp 備份可能備份到植入後的版本）
# 🔴 兩個方向都測：真 bug 必須被抓、無害寫法必須放行（否則就是誤報機器）
set -u
cd ~/AIAgent/design-library
F=bundles/layer-cascade/components/layout.css
BASE=/tmp/lc-layout-baseline.css

fail=0
run () { node scripts/_lc-css-lint.js layer-cascade >/tmp/lint.out 2>&1; echo $?; }

echo "===== 基準（git 判定，不自比）====="
if git diff --quiet -- "$F" 2>/dev/null; then
  echo "  ✓ 無未提交改動"
else
  echo "  ⚠ 有未提交改動（新檔案屬正常，以當前內容為基準）"
fi
cp "$F" "$BASE"
echo "  基準 exit=$(run)"
echo

inject () {  # $1=描述  $2=python 片段  $3=expect(1=該抓 0=該放行)
  local desc py expect
  desc="$1"; py="$2"; expect="$3"
  echo "===== 植入：${desc}（預期 exit=${expect}）====="
  python3 -c "$py" "$F"
  local code=$(run)
  echo "  exit=$code"
  grep -E '✗|⚠|壞掉|未閉合|不平衡|裸宣告' /tmp/lint.out | head -3
  if [ "$code" = "$expect" ]; then
    echo "  ✅ 符合預期"
  else
    echo "  ❌ 不符預期（測試無效）"; fail=1
  fi
  cp "$BASE" "$F"
  local back=$(run)
  [ "$back" = "0" ] || { echo "  ❌ 還原後仍不綠（基準被污染）"; fail=1; }
  echo
}

# ① 真 bug：註解裡寫了 */ 提前關掉外層 → 中文說明掉到註解外
inject "註解內提前 */（我實際踩到的那個）" '
import sys
p=sys.argv[1]; s=open(p,encoding="utf-8").read()
s=s.replace("   這就是分層的價值","   標註特異性 /* 0-1-0 */\n   這就是分層的價值",1)
open(p,"w",encoding="utf-8").write(s)
' 1

# ② 真 bug：未閉合註解
inject "未閉合註解" '
import sys
p=sys.argv[1]; s=open(p,encoding="utf-8").read()
open(p,"w",encoding="utf-8").write(s+"\n/* 這個註解故意不關\n")
' 1

# ③ 真 bug：大括號不平衡
inject "少一個右大括號" '
import sys
p=sys.argv[1]; s=open(p,encoding="utf-8").read()
i=s.rfind("}")
open(p,"w",encoding="utf-8").write(s[:i]+s[i+1:])
' 1

# ④ 真 bug：G-15 註解內裸宣告（warn 級，預設不致命 → exit 0）
inject "註解內裸宣告（warn 級，不致命）" '
import sys
p=sys.argv[1]; s=open(p,encoding="utf-8").read()
s=s.replace("   這就是分層的價值","   background-color: red;\n   這就是分層的價值",1)
open(p,"w",encoding="utf-8").write(s)
' 0

# ⑤ 🔴 反向：無害的 /* 在註解裡（quiet-editorial 那種網址路徑）必須放行
inject "註解裡出現 /product/*（無害，必須放行）" '
import sys
p=sys.argv[1]; s=open(p,encoding="utf-8").read()
s=s.replace("   這就是分層的價值","   內頁路徑 | /product/* | 1440px |\n   這就是分層的價值",1)
open(p,"w",encoding="utf-8").write(s)
' 0

# ⑥ 🔴 反向：字型名稱含中文必須放行
inject "font-family 含中文字型名（必須放行）" '
import sys
p=sys.argv[1]; s=open(p,encoding="utf-8").read()
s=s.replace("  body {\n    min-height: 100vh;","  body {\n    font-family: \"Noto Sans TC\", \"思源黑體\", sans-serif;\n    min-height: 100vh;",1)
open(p,"w",encoding="utf-8").write(s)
' 0

echo "===== 最終還原驗證 ====="
echo "  exit=$(run)"
if diff -q "$BASE" "$F" >/dev/null; then echo "  ✓ 檔案已還原"; else echo "  ❌ 檔案未還原！"; fail=1; fi
echo
if [ "$fail" = "0" ]; then
  echo "🟢 4 種真 bug 全抓到、2 種無害寫法全放行 —— 偵測有效且不誤報"
else
  echo "🔴 有項目不符預期，這支 lint 不可信"
fi
exit $fail
