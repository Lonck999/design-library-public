#!/usr/bin/env bash
# 2026-10-06 追查：負向控制 ④⑥ 植入後仍全綠，是哪一種原因
#
# 🔴 判準（memory）：植入全綠有三種解釋，不可預設是「斷言不夠」——
#      ① 情境走不到那行
#      ② 斷言無鑑別力
#      ③ 那行本來就冗餘
#    必須量出是哪一種才能決定要不要補斷言。
#
# ④ const WIDTHS = [180,…,400] → [260]
#    預期：幾何差異從 27/36 掉到 0/4 ⇒ geomDiffers 應該變 false ⇒ 6b 該紅
#    實際：仍全綠。要查的是 geomDiffCount / geomCombos 到底變成多少。
#
# ⑥ '.article h3, .article h4, .article h5' → 'h3, h4, h5'
#    預期：首頁的 pw 從 0 變成 >0 ⇒ 5a「首頁 pw=0」該紅
#    實際：仍全綠。要查的是首頁的 h3/h4/h5 到底有沒有 proportional-width。
#
# 用法：bash scripts/_ics-negctl-why-2026-10-06.sh
set -u
cd "$(dirname "$0")/.." || exit 1

T=scripts/_ics-claims-2026-10-06.mjs
BK=/tmp/ics-why-backup-$$.mjs
cp "$T" "$BK"
trap 'cp "$BK" "$T"; rm -f "$BK"' EXIT

patch_in() {
  python3 - "$T" "$1" "$2" <<'PY'
import sys
p, old, new = sys.argv[1], sys.argv[2], sys.argv[3]
s = open(p, encoding='utf-8').read()
assert s.count(old) == 1, f"植入字串出現 {s.count(old)} 次"
open(p, 'w', encoding='utf-8').write(s.replace(old, new))
PY
}

# 讓腳本把關鍵數字印出來（兩個植入都需要看到原始計數）
add_dump() {
  patch_in \
    'console.log(`\n===== ${pass}/${pass + fail} 通過 =====`);' \
    'console.log(`\n【DUMP】首頁 geomDiffCount=${R.geomDiffCount}/${R.geomCombos} geomDiffers=${R.geomDiffers} keepAll=${R.geomKeepAllDiffCount}`);
console.log(`【DUMP】首頁 pw=${R.proportionalWidthCount} hasArticle=${R.hasArticleContainer}`);
console.log(`【DUMP】內頁 pw=${RA?.proportionalWidthCount} hasArticle=${RA?.hasArticleContainer}`);
console.log(`\n===== ${pass}/${pass + fail} 通過 =====`);'
}

echo "########## ④ 幾何只量 [260] 一個寬度 ##########"
cp "$BK" "$T"
add_dump
patch_in "const WIDTHS = [180, 200, 220, 240, 260, 280, 300, 340, 400];" "const WIDTHS = [260];"
node "$T" 2>&1 | grep -E '【DUMP】|6b\.|通過 ====='
echo
echo "########## ⑥ pw 選擇器放寬成全站 h3/h4/h5 ##########"
cp "$BK" "$T"
add_dump
patch_in \
  "out.proportionalWidthCount = [...document.querySelectorAll('.article h3, .article h4, .article h5')]" \
  "out.proportionalWidthCount = [...document.querySelectorAll('h3, h4, h5')]"
node "$T" 2>&1 | grep -E '【DUMP】|5a\.|5c\.|通過 ====='
echo
echo "########## 基準（對照：未植入時的數字）##########"
cp "$BK" "$T"
add_dump
node "$T" 2>&1 | grep -E '【DUMP】|通過 ====='
