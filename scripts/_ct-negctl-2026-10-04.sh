#!/usr/bin/env bash
# 2026-10-04 _ct-claims 的負向控制
#
# 🔴 為什麼需要：「修完偵測腳本不可只看它變綠 —— 那正是它壞掉時在做的事。」
#    _ct-claims 跑出 6/6，但 6/6 也可能代表斷言根本沒有鑑別力
#    （contrast-yield 那次的第 ⑨ 組 `!== null` 就是永遠為真的空斷言，
#     在我真的把文字改成灰色時照樣綠）。
#
# 做法：逐個植入「一個真的會犯的錯」，證明對應的那一條會紅，
#       且**只有那一條**紅（避免一個植入掉到別條去，看起來有鑑別力其實是誤判）。
#
# 🔴 植入前先確認植入真的生效（assert old in text 且 count==1），
#    否則「沒植入成功」與「植入了但沒抓到」在輸出上長得一模一樣。
# 🔴 基準用 git status --porcelain，不用 git diff --quiet
#    （後者對未追蹤檔案永遠回 0）。
#
# 用法：bash scripts/_ct-negctl-2026-10-04.sh
set -u
# 🔴 坑（2026-10-04 當場踩到）：`$score，` 這種寫法在 bash 下會把全形逗號
#    當成變數名的一部分 → `score，: unbound variable`，而 set -u 讓它中途死掉。
#    **症狀是腳本跑到一半就停，而前面已經印出的 ✅ 看起來像一切正常。**
#    一律用 `${score}` 包起來。中文訊息裡的每個變數都要。
cd "$(dirname "$0")/.." || exit 1

SRC="scripts/_ct-claims-2026-10-04.mjs"
BAK="/tmp/_ct-claims-backup-$$.mjs"
cp "$SRC" "$BAK"

restore() { cp "$BAK" "$SRC"; }
trap 'restore; rm -f "$BAK"' EXIT

# 先驗乾淨版是 6/6
echo "########## 基準：未植入 ##########"
BASE=$(node "$SRC" 2>&1 | grep -oE '結果：[0-9]+/[0-9]+' | head -1)
echo "  $BASE"
if [ "$BASE" != "結果：6/6" ]; then
  echo "  🔴 基準不是 6/6，後面的植入結果無法解讀。停止。"
  exit 1
fi

pass=0; fail=0

# $1 編號  $2 說明  $3 預期變紅的條號  $4 要被取代的字串  $5 取代成
inject() {
  local no="$1" desc="$2" expect="$3" old="$4" new="$5"
  restore
  # 🔴 先確認植入標的真的存在且唯一
  local cnt
  cnt=$(grep -F -c -- "$old" "$SRC")
  if [ "$cnt" != "1" ]; then
    echo "  植入${no}  🔴 標的在檔案裡出現 ${cnt} 次（需要恰好 1 次）—— 植入無效，不計分"
    fail=$((fail+1)); return
  fi
  python3 - "$SRC" "$old" "$new" <<'PY'
import sys
p, old, new = sys.argv[1], sys.argv[2], sys.argv[3]
t = open(p, encoding='utf-8').read()
assert t.count(old) == 1, "植入標的不唯一"
open(p, 'w', encoding='utf-8').write(t.replace(old, new))
PY
  # 確認檔案真的被改了（基準用 porcelain，對未追蹤檔也有效）
  if [ -z "$(git status --porcelain "$SRC")" ]; then
    echo "  植入${no}  🔴 git 看不出檔案有變 —— 植入沒生效，不計分"
    fail=$((fail+1)); return
  fi

  local out red
  out=$(node "$SRC" 2>&1)
  red=$(echo "$out" | grep -oE '❌ .' | sed 's/❌ //' | tr -d '\n ')
  local score
  score=$(echo "$out" | grep -oE '結果：[0-9]+/[0-9]+' | head -1)

  if [ "$red" = "$expect" ]; then
    echo "  植入${no} ✅ ${desc}"
    echo "        → ${score}，變紅的是 ${red}（正是預期的那條）"
    pass=$((pass+1))
  else
    echo "  植入${no} ❌ ${desc}"
    echo "        → ${score}，變紅的是「${red}」但預期是「${expect}」"
    fail=$((fail+1))
  fi
}

echo
echo "########## 逐條植入 ##########"

# ① 把 text-box 的預期值寫錯 → ① 必須紅
inject 1 "① 的預期值改成 'normal|auto'（等於宣稱原站沒有 trim）" "①" \
  "v === \"trim-both|cap alphabetic\"" \
  "v === \"normal|auto\""

# ② 把 trim 的那一邊也設成 normal → 兩邊同高，delta=0 → ② 必須紅
inject 2 "② 的 trim 組也用 normal（兩邊同高，等於沒量到幾何變化）" "②" \
  "mk('trim-both cap alphabetic')" \
  "mk('normal')"

# ④ 只留 lh 組判準、把 em 倍數清空 → 7 個 em 段落掉進 neither → ④ 必須紅
inject 4 "④ 的 em 倍數集合清空（等於宣稱原站只有一套單位）" "④" \
  "const EM_MULT = [0.4,0.5,0.66,0.75,0.9,1];" \
  "const EM_MULT = [];"

# ⑤ 把 calc 的符號算反 → expectCalc 變正 → ⑤ 必須紅
inject 5 "⑤ 的 calc 符號算反（0.5lh 改成加號，等於宣稱外距是往外推）" "⑤" \
  "const expect = 0.5*cap + 0.0333*fs - 0.5*lh;" \
  "const expect = 0.5*cap + 0.0333*fs + 0.5*lh;"

# ③ 把兩輪都用同一個 locale → 1lh 不會變 → ③ 必須紅
inject 3 "③ 第二輪也用 en-US（兩輪同 locale，lh 不會變）" "③" \
  "await goto(URL_SITE, { locale: \"zh-CN\", scheme: \"dark\" });" \
  "await goto(URL_SITE, { locale: \"en-US\", scheme: \"dark\" });"

# ⑥ 兩輪都用 dark → 欄位不會變 → ⑥ 必須紅
inject 6 "⑥ 兩輪都用 dark（等於沒真的切主題）" "⑥" \
  "await goto(URL_SITE, { locale: \"en-US\", scheme: \"light\" });" \
  "await goto(URL_SITE, { locale: \"en-US\", scheme: \"dark\" });"

echo
echo "########## 還原後必須回到 6/6（證明污染清掉了） ##########"
restore
AFTER=$(node "$SRC" 2>&1 | grep -oE '結果：[0-9]+/[0-9]+' | head -1)
echo "  $AFTER"
[ "$AFTER" = "結果：6/6" ] && pass=$((pass+1)) || fail=$((fail+1))

echo
echo "========================================"
echo "負向控制：$pass 通過 / $fail 失敗"
[ "$fail" -eq 0 ] || exit 1
