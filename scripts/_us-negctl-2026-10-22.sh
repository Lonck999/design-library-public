#!/usr/bin/env bash
# 2026-10-22 understudy 負向控制：植入 → 跑 → 必須掉在預期主張 → 還原 → md5 相同 → 再跑全綠
# 🔴 還原用「植入前的檔案快照」逐檔 cp 回去，不用 sed 反向（G-135／LESSONS §四十）
# 🔴 跑的時候不准改其他東西（code_freeze）：本腳本是唯一的寫入者，而且是順序執行
set -u
cd "$(dirname "$0")/.." || exit 1
F=bundles/understudy/tokens/fonts.css
J=bundles/understudy/components/components.bundle.js
SNAP=$(mktemp -d /tmp/us-negctl-XXXX)
cp "$F" "$SNAP/fonts.css"; cp "$J" "$SNAP/bundle.js"
M0F=$(md5 -q "$F"); M0J=$(md5 -q "$J")
pass=0; total=0

run_case() {  # $1=名稱 $2=預期掉的主張關鍵字 $3=植入指令（bash -c）
  total=$((total+1))
  bash -c "$3"
  if [ "$(md5 -q "$F")" = "$M0F" ] && [ "$(md5 -q "$J")" = "$M0J" ]; then
    echo "🔴 [${1}] 植入沒有生效（md5 沒變）"; return
  fi
  out=$(node scripts/_us-claims-2026-10-22.mjs 2>&1); rc=$?
  cp "$SNAP/fonts.css" "$F"; cp "$SNAP/bundle.js" "$J"
  reds=$(printf '%s\n' "$out" | grep '^  🔴' | sed 's/^  🔴 //')
  if [ "$rc" -ne 0 ] && printf '%s\n' "$reds" | grep -q -- "${2}"; then
    pass=$((pass+1)); echo "✅ [${1}] 掉在預期主張（${2}）：$(printf '%s\n' "$reds" | head -3 | tr '\n' '｜')"
  else
    echo "🔴 [${1}] rc=${rc}，紅的是：$(printf '%s\n' "$reds" | head -4 | tr '\n' '｜')"
  fi
}

# ① 把 Serif 600 的四個 override 全拿掉（替身退化成裸 Georgia Bold）
run_case "Serif600 拿掉 override" "Understudy Serif 600] ② 段高" \
  "perl -0pi -e 's/size-adjust: 82\\.19%; ascent-override: 108\\.77%; descent-override: 29\\.93%; line-gap-override: 0%;//' $F"
# ② 只拿掉 Sans 400 的 ascent/descent（size 還在）⇒ 行盒高必須掉
run_case "Sans400 拿掉 ascent/descent" "Understudy Sans 400] ③ 行盒高" \
  "perl -0pi -e 's/ascent-override: 106\\.34%; descent-override: 34\\.67%;//' $F"
# ③ 兩個字重共用一組數字（把 Serif 600 改成 400 的值）⇒「每個字重一組」必須掉
run_case "Serif 兩字重共用一組" "Understudy Serif 600] ②b 段高差" \
  "perl -0pi -e 's/size-adjust: 82\\.19%; ascent-override: 108\\.77%; descent-override: 29\\.93%/size-adjust: 92.83%; ascent-override: 96.3%; descent-override: 26.5%/' $F"
# ④ 堆疊拿掉替身（變數裡刪掉 "Understudy Serif Fallback", ）⇒ auditStacks 例頁 0 筆違規必須掉
run_case "堆疊拿掉替身" "例頁 0 筆違規" \
  "perl -0pi -e 's/(--us-font-serif: \"Understudy Serif\", )\"Understudy Serif Fallback\", /\$1/' $F"
# ⑤ bundle.js 植入 fonts.ready.then ⇒ 紅線必須掉
run_case "bundle.js 植入 JS 等字型" "bundle.js 本身通過" \
  "printf '\\ndocument.fonts.ready.then(function(){});\\n' >> $J"

echo
[ "$(md5 -q "$F")" = "$M0F" ] && [ "$(md5 -q "$J")" = "$M0J" ] && echo "✅ 還原：md5 逐位元相同" || { echo "🔴 還原後 md5 不同"; exit 1; }
node scripts/_us-claims-2026-10-22.mjs >/dev/null 2>&1 && echo "✅ 還原後全綠" || { echo "🔴 還原後不是全綠"; exit 1; }
rm -rf "$SNAP"
echo "負向控制 ${pass}/${total}"
[ "$pass" -eq "$total" ]
