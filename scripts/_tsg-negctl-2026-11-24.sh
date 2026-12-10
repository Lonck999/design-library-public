#!/usr/bin/env bash
# _tsg-negctl-2026-11-24.sh — turn-signal 主張腳本的負向控制（外殼照 _es-negctl-2026-11-23.sh）
# 每個植入：複製 bundle 到 scratch（不寫進 repo）→ 改一處（目標字串必須恰好出現 1 次，G-208③）
#   → 跑 _tsg-claims → 讀最後一行 `REDS=…` → 必須含預期那條 → 刪副本
# 本份 ui-kit.html 是靜態的（沒有重產步驟），植入改到的檔案就是例頁實際載入的檔案。
# 防禦性的行（reduced-motion、孤島字族、min-inline-size: 0）用「刪掉那一行」植入（G-218⑤）。
# 主張腳本沒印 REDS 行 ⇒ 判失敗（G-204②）。最後 baseline（未改）必須全綠。
# 用法：bash scripts/_tsg-negctl-2026-11-24.sh
set -u
cd "$(dirname "$0")/.."
SRC=bundles/turn-signal
TMPROOT="${HOME}/.hermes/cache/scratch"
pass=0; fail=0
plant() { # $1 名稱  $2 預期紅的主張  $3 檔案（相對 bundle） $4 舊字串  $5 新字串
  local name=$1 want=$2 file=$3 old=$4 new=$5
  local dst=${TMPROOT}/_tmp-tsgneg-${name}
  rm -rf "$dst"; cp -R "$SRC" "$dst"
  local n
  n=$(OLD="$old" NEW="$new" F="$dst/$file" python3 -c 'import os;p=os.environ["F"];s=open(p).read();o=os.environ["OLD"];c=s.count(o);
if c==1: open(p,"w").write(s.replace(o,os.environ["NEW"]))
print(c)')
  if [ "$n" != "1" ]; then echo "🔴 ${name}：目標字串出現 ${n} 次（必須恰好 1 次），沒植入"; fail=$((fail+1)); rm -rf "$dst"; return; fi
  local out rc; out=$(node scripts/_tsg-claims-2026-11-24.mjs "$dst" 2>&1); rc=$?
  local reds; reds=$(echo "$out" | grep '^REDS=' | tail -1)
  if [ -z "$reds" ]; then echo "🔴 ${name}：主張腳本沒正常結束（rc=${rc}）"; echo "$out" | tail -5 | sed 's/^/     /'; fail=$((fail+1)); rm -rf "$dst"; return; fi
  local set=",${reds#REDS=},"
  if [[ "$set" == *",${want},"* ]]; then echo "✅ ${name} → ${want} 紅　｜${reds}"; pass=$((pass+1));
  else echo "🔴 ${name}：預期 ${want} 紅，實際 ${reds}"; echo "$out" | grep -E "^[✓✗] ${want} " | cut -c1-240 | sed 's/^/     /'; fail=$((fail+1)); fi
  rm -rf "$dst"
}
L=components/layout.css; S=tokens/scale.css; J=components/components.bundle.js; K=examples/ui-kit.html
# 紅線 2：方向分支只用 :dir() —— 換成屬性選擇器（值本身是對的）⇒ T1 紅，且孤島裡的箭頭被翻 ⇒ T4 紅
plant attrdir      T1  $L '.ts-arrow:dir(rtl) { --ts-arrow-x: -1; }' '[dir="rtl"] .ts-arrow { --ts-arrow-x: -1; }'
plant attrdir2     T4  $L '.ts-arrow:dir(rtl) { --ts-arrow-x: -1; }' '[dir="rtl"] .ts-arrow { --ts-arrow-x: -1; }'
plant twarm        T4  $L '.ts-arrow:dir(rtl) { --ts-arrow-x: -1; }' '.ts-arrow:where(:dir(rtl), [dir="rtl"], [dir="rtl"] *) { --ts-arrow-x: -1; }'
# 紅線 3：分支裡只放 token —— 直接寫 scale ⇒ T1 紅
plant branchdecl   T1  $L '.ts-arrow:dir(rtl) { --ts-arrow-x: -1; }' '.ts-arrow:dir(rtl) { scale: -1 1; }'
# 紅線 1：邏輯屬性
plant physpad      T2  $L 'padding-inline: 44px 88px; background: var(--ts-night);' 'padding-left: 44px; padding-right: 88px; background: var(--ts-night);'
plant physpad2     T6  $L 'padding-inline: 44px 88px; background: var(--ts-night);' 'padding-left: 44px; padding-right: 88px; background: var(--ts-night);'
plant actionsphys  T12 $L '.ts-header__actions { display: flex; align-items: center; gap: 16px; margin-inline-start: auto; }' '.ts-header__actions { display: flex; align-items: center; gap: 16px; margin-left: auto; }'
# 紅線 4：三個 token
plant arrownone    T4  $L '.ts-arrow:dir(rtl) { --ts-arrow-x: -1; }' ''
plant chevdel      T6  $L '.ts-chevron:dir(rtl) { --ts-chev-f: -1; }' ''
plant chevconst    T6  $L '    calc(50% + 50% * var(--ts-chev-f)) 50%,' '    100% 50%,'
plant fadedel      T8  $L '.ts-fade:dir(rtl) { --ts-fade-angle: 270deg; }' ''
plant promodel     T15 $L '.ts-promo:dir(rtl) { --ts-promo-f: -1; }' ''
plant glowconst    T15 $L 'radial-gradient(90% 130% at calc(50% - 38% * var(--ts-promo-f)) 10%' 'radial-gradient(90% 130% at 88% 10%'
# 字族跟 :lang 走
plant langreset    T10 $S ':lang(en), :lang(zh) {' ':lang(xx) {'
plant langapply    T10 $S ':root, [lang] { font-family: var(--ts-font); }' ''
# 版面防線
plant railmin      T3  $L '.ts-rail { position: relative; min-inline-size: 0; }' '.ts-rail { position: relative; }'
plant mobilehide   T3  $L '.ts-header .ts-btn--tertiary { display: none; }' ''
plant reduceddel   T11 $L '  .ts-cue { animation: none; }' ''
# JS 不讀方向
plant jsabs        T16 $J 'function pos() { return Math.abs(track.scrollLeft); }' 'function pos() { return track.scrollLeft; }'
plant jsabs2       T9  $J 'function pos() { return Math.abs(track.scrollLeft); }' 'function pos() { return track.scrollLeft; }'
plant jsinline     T9  $J "items[i].scrollIntoView({ inline: 'start'," "items[i].scrollIntoView({ inline: 'end',"
# 同一份 markup
plant kitdrift     T17 $K '<div class="kit-col" dir="ltr" lang="en" data-col="ltr"><div class="kit-cap" dir="ltr" lang="en">dir="ltr" lang="en"</div>
  <a class="ts-card" href="#">' '<div class="kit-col" dir="ltr" lang="en" data-col="ltr"><div class="kit-cap" dir="ltr" lang="en">dir="ltr" lang="en"</div>
  <a class="ts-card ts-card--ltr" href="#">'
# forced-colors 邊框
plant chipborder   T18 $L 'block-size: 56px; padding-inline: 20px 16px; border: 1px solid var(--ts-line);' 'block-size: 56px; padding-inline: 20px 16px; border: 0;'
# baseline
out=$(node scripts/_tsg-claims-2026-11-24.mjs 2>&1); base=$(echo "$out" | grep '^REDS=' | tail -1)
if [ "$base" = "REDS=" ]; then echo "✅ baseline 全綠"; pass=$((pass+1)); else echo "🔴 baseline：${base:-沒印 REDS}"; fail=$((fail+1)); fi
echo; echo "負向控制：${pass} 過／${fail} 失敗"
[ "$fail" = 0 ]
