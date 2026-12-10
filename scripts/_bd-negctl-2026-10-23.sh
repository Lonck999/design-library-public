#!/usr/bin/env bash
# 2026-10-23 body-double 負向控制：植入 → 跑 → 必須掉在預期主張 → 還原 → md5 相同 → 再跑全綠
# 🔴 還原用「植入前的檔案快照」逐檔 cp 回去，不用 sed 反向（G-135／LESSONS §四十）
# 🔴 本腳本是唯一的寫入者，而且順序執行（不在背景跑 claims 的同時植入 —— memory「背景驗證不改受測檔」）
set -u
cd "$(dirname "$0")/.." || exit 1
F=bundles/body-double/tokens/fonts.css
J=bundles/body-double/components/components.bundle.js
L=bundles/body-double/components/layout.css
SNAP=$(mktemp -d /tmp/bd-negctl-XXXX)
cp "$F" "$SNAP/fonts.css"; cp "$J" "$SNAP/bundle.js"; cp "$L" "$SNAP/layout.css"
M0F=$(md5 -q "$F"); M0J=$(md5 -q "$J"); M0L=$(md5 -q "$L")
pass=0; total=0

run_case() {  # $1=名稱 $2=預期掉的主張關鍵字 $3=植入指令（bash -c）
  total=$((total+1))
  bash -c "$3"
  if [ "$(md5 -q "$F")" = "$M0F" ] && [ "$(md5 -q "$J")" = "$M0J" ] && [ "$(md5 -q "$L")" = "$M0L" ]; then
    echo "🔴 [${1}] 植入沒有生效（md5 沒變）"; return
  fi
  out=$(node scripts/_bd-claims-2026-10-23.mjs 2>&1); rc=$?
  cp "$SNAP/fonts.css" "$F"; cp "$SNAP/bundle.js" "$J"; cp "$SNAP/layout.css" "$L"
  reds=$(printf '%s\n' "$out" | grep '^  🔴' | sed 's/^  🔴 //')
  if [ "$rc" -ne 0 ] && printf '%s\n' "$reds" | grep -q -- "${2}"; then
    pass=$((pass+1)); echo "✅ [${1}] 掉在預期主張（${2}）：$(printf '%s\n' "$reds" | head -3 | tr '\n' '｜')"
  else
    echo "🔴 [${1}] rc=${rc}，紅的是：$(printf '%s\n' "$reds" | head -4 | tr '\n' '｜')"
  fi
}

# ① Display 替身拿掉 size／ascent／descent（退化成裸 Verdana Bold）⇒ 行盒高必須掉
run_case "Display 拿掉描述子" "Display] ③ normal 行盒高" \
  "perl -0pi -e 's/size-adjust: 93\\.5%; ascent-override: 116\\.57%; descent-override: 34\\.22%;//' $F"
# ② Sans 400 拿掉 line-gap-override: 0%（以為「0 就可以省」）⇒ 行盒高必須掉（Arial 自己有 3.27%）
run_case "Sans400 省掉 line-gap 0%" "Sans400] ③c 大字級" \
  "perl -0pi -e 's/(descent-override: 31\\.42%;) line-gap-override: 0%;/\$1/' $F"
# ③ Mono 加上一個錯的 size-adjust（「四項都寫比較保險」，但抄了 Sans 的值）⇒ 省略斷言＋寬度必須掉
run_case "Mono 誤加 size-adjust" "Mono：只寫 ascent" \
  "perl -0pi -e 's/(ascent-override: 102\\.52%; descent-override: 27\\.5%;)/size-adjust: 101.85%; \$1/' $F"
# ④ 展示字只拉寬、不換替身（h1-h3 改用內文堆疊）⇒ 例頁整頁高必須掉
run_case "展示字用內文替身" "整頁 scrollHeight" \
  "perl -0pi -e 's/font-family: var\\(--bd-font-display, \"Body Double Sans\", \"Body Double Display Fallback\", Verdana, sans-serif\\);\\n  font-stretch/font-family: var(--bd-font-sans);\\n  font-stretch/' $L"
# ⑤ 堆疊拿掉替身 ⇒ auditStacks 必須掉
run_case "堆疊拿掉替身" "例頁 auditStacks 0 筆" \
  "perl -0pi -e 's/(--bd-font-sans:    \"Body Double Sans\", )\"Body Double Sans Fallback\", /\$1/' $F"
# ⑥ bundle.js 植入 fonts.ready.then ⇒ 紅線必須掉
run_case "bundle.js 植入 JS 等字型" "bundle.js 本身通過" \
  "printf '\\ndocument.fonts.ready.then(function(){});\\n' >> $J"

echo
[ "$(md5 -q "$F")" = "$M0F" ] && [ "$(md5 -q "$J")" = "$M0J" ] && [ "$(md5 -q "$L")" = "$M0L" ] && echo "✅ 還原：md5 逐位元相同" || { echo "🔴 還原後 md5 不同"; exit 1; }
node scripts/_bd-claims-2026-10-23.mjs >/dev/null 2>&1 && echo "✅ 還原後全綠" || { echo "🔴 還原後不是全綠"; exit 1; }
rm -rf "$SNAP"
echo "負向控制 ${pass}/${total}"
[ "$pass" -eq "$total" ]
