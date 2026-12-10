#!/bin/bash
# _ts-gate-negative-2026-10-01.sh — 驗「既有否決判定」這道關卡的鑑別力
#
# 🔴 修完偵測腳本不可只看它擋下該擋的 —— 那正是它壞掉時在做的事
#    （一個「永遠擋」的關卡也會通過第一項測試）。
#    所以「該擋時擋」與「不該擋時放行」兩個方向都要測。

set -u
cd "$(dirname "$0")/.." || exit 1

pass=0
total=0

expect() {
  local label="$1" want="$2"; shift 2
  total=$((total + 1))
  local out rc
  out=$("$@" 2>&1)
  rc=$?
  if [ "$rc" -eq "$want" ]; then
    echo "✅ ${label}（exit ${rc}）"
    pass=$((pass + 1))
  else
    echo "🔴 ${label} —— 預期 exit ${want}，實際 ${rc}"
    echo "${out}" | head -6 | sed 's/^/      /'
  fi
}

echo "### A. check_prior_verdict.py 本身"

# 該擋：今晚這個站（09-23 / 09-24 兩度否決）
expect "有否決記錄的站 → exit 3" 3 \
  python3 scripts/check_prior_verdict.py "https://api.example.com/"

# 🔴 不該擋：抓過但沒被否決的站。少了這個方向，「永遠擋」也會全綠
expect "抓過但未否決的站 → exit 0" 0 \
  python3 scripts/check_prior_verdict.py "https://api.example.com/"

# 不該擋：從沒抓過的站
expect "從未抓過的站 → exit 0" 0 \
  python3 scripts/check_prior_verdict.py "https://api.example.com/"

# 網域正規化：www. 前綴、帶路徑、帶 query 都要對到同一個網域
expect "www. 前綴仍命中 → exit 3" 3 \
  python3 scripts/check_prior_verdict.py "https://api.example.com/position-area"
expect "帶路徑與 query 仍命中 → exit 3" 3 \
  python3 scripts/check_prior_verdict.py "https://api.example.com/shadow-dom?x=1#y"

# 🔴 子網域不可被主網域誤判成同一個站：
#    oddbird.net（grid-composed，未否決）不該因為子網域被否決而被擋
expect "主網域 oddbird.net 未被子網域的否決波及 → exit 0" 0 \
  python3 scripts/check_prior_verdict.py "https://api.example.com/"

echo
echo "### B. capture.mjs 的關卡（不開瀏覽器就要先擋下）"

# 該擋：exit 4 是關卡自己的 code。🔴 必須在開 Chrome 之前就擋下
OUT=$(node scripts/capture.mjs "https://api.example.com/" \
        --slug gate-test-should-block --style anchored-overlay 2>&1)
RC=$?
total=$((total + 1))
if [ "$RC" -eq 4 ] && echo "$OUT" | grep -q "既有的否決判定"; then
  if echo "$OUT" | grep -q "瀏覽器:"; then
    echo "🔴 擋下了，但**已經開過瀏覽器** —— 關卡位置太晚"
  else
    echo "✅ 被否決的站在開瀏覽器前就擋下（exit 4）"
    pass=$((pass + 1))
  fi
else
  echo "🔴 沒擋下被否決的站 —— 預期 exit 4，實際 ${RC}"
  echo "$OUT" | head -8 | sed 's/^/      /'
fi

# 🔴 沒有產生任何目錄／檔案（擋下就該完全沒有副作用）
total=$((total + 1))
if [ -e captures/gate-test-should-block ]; then
  echo "🔴 擋下後仍建立了 captures/gate-test-should-block"
  rm -rf captures/gate-test-should-block
else
  echo "✅ 擋下後沒有留下任何目錄"
  pass=$((pass + 1))
fi

# 不該擋：--force-recapture 要能覆蓋。用 --dry-run 避免真的重抓
total=$((total + 1))
OUT2=$(node scripts/capture.mjs "https://api.example.com/" \
         --slug gate-test-force --style unclassified \
         --force-recapture --dry-run 2>&1)
RC2=$?
if [ "$RC2" -ne 4 ]; then
  echo "✅ --force-recapture 能覆蓋關卡（exit ${RC2}）"
  pass=$((pass + 1))
else
  echo "🔴 --force-recapture 沒有生效，仍被擋（exit 4）"
  echo "$OUT2" | head -6 | sed 's/^/      /'
fi

echo
echo "鑑別力：${pass}/${total}"
[ "$pass" -eq "$total" ]
