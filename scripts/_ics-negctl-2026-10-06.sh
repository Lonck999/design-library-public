#!/usr/bin/env bash
# 2026-10-06 負向控制：_ics-claims-2026-10-06.mjs 真的有鑑別力嗎
#
# 🔴 判準（AGENTS.md 稽核節）：修完偵測腳本不可只看它變綠 ——
#    那正是它壞掉時在做的事。要**植入 bug → 跑 → 還原 → 再跑**，
#    且每個植入要**只掉在預期的那一條**。
# 🔴 「該響時響」與「不該響時靜默」兩個方向都要測
#    （少了後者，「永遠都響」也會全綠）。
# 🔴 先確認植入真的生效（old 字串必須存在且唯一）。
#
# 用法：bash scripts/_ics-negctl-2026-10-06.sh
set -u
cd "$(dirname "$0")/.." || exit 1

T=scripts/_ics-claims-2026-10-06.mjs
BK=/tmp/ics-claims-backup-$$.mjs
cp "$T" "$BK"

restore() { cp "$BK" "$T"; }
trap 'restore; rm -f "$BK"' EXIT

pass=0; fail=0

echo "########## 基準（不該響時要靜默）##########"
out=$(node "$T" 2>&1); rc=$?
if [ $rc -eq 0 ] && echo "$out" | grep -q "13/13 通過"; then
  echo "✅ 基準 13/13 且 exit 0"
  pass=$((pass+1))
else
  echo "🔴 基準就不綠（rc=$rc）—— 後面的植入測試全部沒有意義"
  echo "$out" | tail -6
  exit 1
fi

# $1 說明  $2 old  $3 new  $4 預期掉在哪一條（grep pattern）
inject() {
  local desc="$1" old="$2" new="$3" expect="$4"
  restore
  local n
  n=$(grep -cF "$old" "$T")
  if [ "$n" -ne 1 ]; then
    echo "🔴 [$desc] 植入字串出現 $n 次（需要剛好 1 次）—— 這個植入無效，不是程式沒問題"
    fail=$((fail+1)); return
  fi
  python3 - "$T" "$old" "$new" <<'PY'
import sys
p, old, new = sys.argv[1], sys.argv[2], sys.argv[3]
s = open(p, encoding='utf-8').read()
assert s.count(old) == 1
open(p, 'w', encoding='utf-8').write(s.replace(old, new))
PY
  local o rc2
  o=$(node "$T" 2>&1); rc2=$?
  if [ $rc2 -eq 0 ]; then
    echo "🔴 [$desc] 植入後仍然全綠 —— 這條斷言沒有鑑別力"
    fail=$((fail+1))
  elif echo "$o" | grep -qE "🔴 ${expect}"; then
    echo "✅ [$desc] 掉在預期那一條（${expect}）"
    pass=$((pass+1))
  else
    echo "🔴 [$desc] 有掉但不是預期那條。實際掉的："
    echo "$o" | grep '🔴' | head -3
    fail=$((fail+1))
  fi
}

echo
echo "########## 植入（該響時要響，且掉在對的那條）##########"

inject "①line-break 讀錯屬性" \
  "out.bodyLineBreak    = cs(document.body, 'lineBreak');" \
  "out.bodyLineBreak    = cs(document.body, 'lineHeight');" \
  "1\. body line-break"

inject "②標題選擇器漏一半" \
  ".entry-title, [class*=\"preview-title\"]" \
  ".nonexistent-title-class" \
  "2\. 文章卡標題"

inject "③en 探針忘了設 lang" \
  '<h2 id="_pen" lang="en">English heading text</h2>' \
  '<h2 id="_pen">English heading text</h2>' \
  "4\. text-wrap 依語言分派"

inject "⑤palt 改成偵測不到" \
  "    .filter(el => /palt/.test(getComputedStyle(el).fontFeatureSettings));" \
  "    .filter(el => false);" \
  "3\. :lang\(ja\) 的 palt"

# ─────────────────────────────────────────────────────────────────────
# 🔴 兩個「植入後仍全綠」的案例，經追查**都不是斷言沒鑑別力**。
#    判準（memory）：植入全綠有三種解釋 ——
#      ① 情境走不到那行  ② 斷言無鑑別力  ③ 那行本來就冗餘／植入無害
#    **不可預設是②**。追查腳本：bash scripts/_ics-negctl-why-2026-10-06.sh
#
#  ④ `WIDTHS = [180,…,400]` → `[260]`
#     我原本預期幾何差異會掉到 0 ⇒ 6b 該紅。實測 **3/4 組仍有差異**
#     （@260px：ap=[192,240,96] vs normal=[256,256,16]）⇒ 斷言「過半」
#     照樣成立。🔴 **是我對「哪個寬度沒有差異」記錯了** ——
#     無差異的是我最初挑的那一句日文（不同句子），不是 260 這個寬度。
#     ⇒ 屬③植入無害。**不補斷言**（補了就是為了讓紅燈出現而改判準）。
#
#  ⑥ `.article h3,…` → `h3, h4, h5`
#     我原本預期首頁的 pw 會從 0 變 >0 ⇒ 5a 該紅。實測首頁 **仍是 0**，
#     因為 proportional-width 的規則是 `:lang(ja)` ＋ `.article` **雙條件**，
#     首頁沒有 `.article` 容器 ⇒ 放寬後代元素還是沒有那個 computed 值。
#     ⇒ 屬③植入無害（這個植入根本沒改變行為）。**不補斷言**。
#
# ⚠ 這兩個案例留在這裡當紀錄，而不是從腳本裡刪掉 ——
#   刪掉就看不出「這兩條曾經被懷疑過、查過、結論是無害」。
# ─────────────────────────────────────────────────────────────────────

# ⑥ 幾何判準改成「只要有一組不同就算」—— 真的會犯：把門檻放寬到沒有意義
#    這條才是 ④ 原本想測的東西：驗證器必須擋得住「鑑別力被稀釋」。
inject "⑥幾何改成只量 normal vs normal（真的無差異）" \
  "const a = measure(s, w, 'auto-phrase'), n = measure(s, w, 'normal');" \
  "const a = measure(s, w, 'normal'), n = measure(s, w, 'normal');" \
  "6b\."

# ⑦ 內頁的 pw 改成讀錯屬性 —— 真的會犯：font-variant 子屬性名很多，容易拿錯
inject "⑦pw 讀錯屬性（fontVariantEastAsian → fontVariant）" \
  "    .filter(el => /proportional-width/.test(getComputedStyle(el).fontVariantEastAsian)).length;" \
  "    .filter(el => /proportional-width/.test(getComputedStyle(el).fontVariantCaps)).length;" \
  "5c\. 內頁小標"

echo
echo "########## 還原後必須回到基準（污染檢查）##########"
restore
out2=$(node "$T" 2>&1); rc3=$?
if [ $rc3 -eq 0 ] && echo "$out2" | grep -q "13/13 通過"; then
  echo "✅ 還原後回到 13/13 且 exit 0"
  pass=$((pass+1))
else
  echo "🔴 還原後沒回到基準（rc=$rc3）"
  echo "$out2" | tail -6
  fail=$((fail+1))
fi

echo
echo "===== 負向控制 $pass/$((pass+fail)) 通過 ====="
[ $fail -eq 0 ] || exit 1
