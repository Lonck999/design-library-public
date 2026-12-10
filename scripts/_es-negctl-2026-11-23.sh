#!/usr/bin/env bash
# _es-negctl-2026-11-23.sh — edge-swap 主張腳本的負向控制（外殼照 _tl-negctl-2026-11-22.sh）
# 每個植入：複製 bundle 到 scratch（不寫進 repo）→ 改一處（目標字串必須恰好出現 1 次，G-208③）→ 重產例頁（G-215④）
#   → 跑 _es-claims → 讀最後一行 `REDS=E5,E16` → 必須含預期那條 → 刪副本
# 🔴 G-218⑤：防禦性的行（reduced-motion、:lang(ar) 字距、麵包屑翻面）用「刪掉那一行」植入
# 主張腳本沒印 REDS 行 ⇒ 判失敗，不當「沒紅」（G-204②）。最後 baseline（未改）必須全綠。
# 🔴 G-221⑤：code_freeze_guard 對未追蹤目錄失明 ⇒ 跑的期間不寫任何 repo 檔。
# 用法：bash scripts/_es-negctl-2026-11-23.sh
set -u
cd "$(dirname "$0")/.."
SRC=bundles/edge-swap
TMPROOT="${HOME}/.hermes/cache/scratch"
pass=0; fail=0
plant() { # $1 名稱  $2 預期紅的主張  $3 檔案（相對 bundle） $4 舊字串  $5 新字串
  local name=$1 want=$2 file=$3 old=$4 new=$5
  local dst=${TMPROOT}/_tmp-esneg-${name}
  rm -rf "$dst"; cp -R "$SRC" "$dst"
  local n
  n=$(OLD="$old" NEW="$new" F="$dst/$file" python3 -c 'import os;p=os.environ["F"];s=open(p).read();o=os.environ["OLD"];c=s.count(o);
if c==1: open(p,"w").write(s.replace(o,os.environ["NEW"]))
print(c)')
  if [ "$n" != "1" ]; then echo "🔴 ${name}：目標字串出現 ${n} 次（必須恰好 1 次），沒植入"; fail=$((fail+1)); rm -rf "$dst"; return; fi
  node scripts/_es-kit-2026-11-23.mjs "$dst" >/dev/null || { echo "🔴 ${name}：重產例頁失敗"; fail=$((fail+1)); rm -rf "$dst"; return; }
  local out rc; out=$(node scripts/_es-claims-2026-11-23.mjs "$dst" 2>&1); rc=$?
  local reds; reds=$(echo "$out" | grep '^REDS=' | tail -1)
  if [ -z "$reds" ]; then echo "🔴 ${name}：主張腳本沒正常結束（rc=${rc}）"; echo "$out" | tail -5 | sed 's/^/     /'; fail=$((fail+1)); rm -rf "$dst"; return; fi
  local set=",${reds#REDS=},"
  if [[ "$set" == *",${want},"* ]]; then echo "✅ ${name} → ${want} 紅　｜${reds}"; pass=$((pass+1));
  else echo "🔴 ${name}：預期 ${want} 紅，實際 ${reds}"; echo "$out" | grep -E "^[✓✗] ${want} " | cut -c1-240 | sed 's/^/     /'; fail=$((fail+1)); fi
  rm -rf "$dst"
}
D=tokens/direction.css; L=components/layout.css; J=components/components.bundle.js
plant dirbranch   E1  $L '/* ── 「了解更多 ›」連結' $'[dir="rtl"] .es-more:hover .es-icon { translate: -4px 0; }\n/* ── 「了解更多 ›」連結'
plant physical    E2  $L '  padding-inline-start: max(var(--es-nav-pad), var(--es-safe-start));' '  padding-left: max(var(--es-nav-pad), var(--es-safe-start));'
plant physical2   E11 $L '  padding-inline-start: max(var(--es-nav-pad), var(--es-safe-start));' '  padding-left: 60px;'
plant factorconst E3  $D '  --es-factor: -1;' '  --es-factor: 1;'
plant factorkf    E7  $D '  --es-factor: -1;' '  --es-factor: 1;'
plant rootonly    E9  $D $':root,\n[dir="ltr"] {' ':root {'
plant safeswap    E4  $D $'  --es-safe-start: env(safe-area-inset-right, 0px);' $'  --es-safe-start: env(safe-area-inset-left, 0px);'
plant flipall     E8  $L '.es-icon--dir { scale: var(--es-factor) 1; }' '.es-icon { scale: var(--es-factor) 1; }'
plant flipnone    E8  $L '.es-icon--dir { scale: var(--es-factor) 1; }' ''
plant nudgeconst  E5  $L '.es-more:hover .es-icon { translate: calc(var(--es-nudge) * var(--es-factor)) 0; }' '.es-more:hover .es-icon { translate: var(--es-nudge) 0; }'
plant originphys  E6  $L '  transform-origin: var(--es-start) top;' '  transform-origin: 0 0;'
plant kfconst     E7  $L '@keyframes es-dot-shift-start { from { translate: calc(16px * var(--es-dotnav-factor)) 0; }' '@keyframes es-dot-shift-start { from { translate: 16px 0; }'
plant aliasdel    E7  $L '  --es-dotnav-factor: var(--es-factor, 1);' ''
plant lsdel       E12 $L '.es-nav__link:lang(ar) { letter-spacing: 0; }' ''
plant crumbdel    E14 $L '  scale: var(--es-factor) 1;   /* 分隔符' '  /* 分隔符'
plant shadowconst E15 $L '  box-shadow: calc(3px * var(--es-factor)) 5px 30px rgba(0, 0, 0, .22);' '  box-shadow: 3px 5px 30px rgba(0, 0, 0, .22);'
plant reduceddel  E16 $L '  .es-dotnav[data-shift] .es-dotnav__dot { animation: none; }' ''
plant reducedspec E16 $L '  .es-dotnav[data-shift] .es-dotnav__dot { animation: none; }' '  .es-dotnav .es-dotnav__dot { animation: none; }'
plant guarddel    E10 $J 'var FORBIDDEN = ["rtl", "direction", "dir", "flip", "left", "right", "mirror"];' 'var FORBIDDEN = [];'
plant bannerdir   E10 $J $'if (c.dir !== "ltr" && c.dir !== "rtl") throw new Error' $'if (false) throw new Error'
plant bannernodir E9  $J $'\'<aside class="es-banner" dir="\' + c.dir + \'" lang' $'\'<aside class="es-banner" data-dir="\' + c.dir + \'" lang'
echo "── baseline"
out=$(node scripts/_es-claims-2026-11-23.mjs 2>&1); rc=$?
if [ "$rc" -eq 0 ] && echo "$out" | grep -q '^REDS=$'; then echo "✅ baseline 全綠（$(echo "$out" | grep '綠$')）"; pass=$((pass+1)); else echo "🔴 baseline 不綠"; echo "$out" | tail -18; fail=$((fail+1)); fi
echo "負向控制 $pass/$((pass+fail))"
[ "$fail" -eq 0 ]
