#!/usr/bin/env bash
# _uc-negctl-2026-11-21.sh — unseen-cue 主張腳本的負向控制（外殼從 _ti-negctl-2026-11-20.sh 複製）
# 每個植入：複製 bundle 到 scratch（不寫進 repo）→ 改一處（目標字串必須恰好出現 1 次，G-208③）→ 重產例頁（G-215④）
#   → 跑 _uc-claims → 讀最後一行 ASCII `REDS=,U1,U5,` → 必須含預期那條 → 刪副本
# 🔴 G-218⑤：防禦性的行（nowrap、clip-path、user-select、!important、::before/::after、:active、outline:none）一律用「刪掉那一行」植入，不只「改壞」
# 主張腳本 rc=2 或沒印 REDS 行 ⇒ 判失敗，不當「沒紅」（G-204②）。最後 baseline（未改）必須全綠。
# 用法：python3 ~/.hermes/scripts/code_freeze_guard.py --watch bundles/unseen-cue --watch scripts -- bash scripts/_uc-negctl-2026-11-21.sh
set -u
cd "$(dirname "$0")/.."
SRC=bundles/unseen-cue
TMPROOT="${HOME}/.hermes/cache/scratch"
pass=0; fail=0
plant() { # $1 名稱  $2 預期紅的主張  $3 檔案（相對 bundle） $4 舊字串  $5 新字串
  local name=$1 want=$2 file=$3 old=$4 new=$5
  local dst=${TMPROOT}/_tmp-ucneg-${name}
  rm -rf "$dst"; cp -R "$SRC" "$dst"
  local n
  n=$(OLD="$old" NEW="$new" F="$dst/$file" python3 -c 'import os;p=os.environ["F"];s=open(p).read();o=os.environ["OLD"];c=s.count(o);
if c==1: open(p,"w").write(s.replace(o,os.environ["NEW"]))
print(c)')
  if [ "$n" != "1" ]; then echo "🔴 ${name}：目標字串出現 ${n} 次（必須恰好 1 次），沒植入"; fail=$((fail+1)); rm -rf "$dst"; return; fi
  node scripts/_uc-kit-2026-11-21.mjs "$dst" >/dev/null || { echo "🔴 ${name}：重產例頁失敗"; fail=$((fail+1)); rm -rf "$dst"; return; }
  local out rc; out=$(node scripts/_uc-claims-2026-11-21.mjs "$dst" 2>&1); rc=$?
  local reds; reds=$(echo "$out" | grep '^REDS=' | tail -1)
  if [ -z "$reds" ] || [ "$rc" -eq 2 ]; then echo "🔴 ${name}：主張腳本沒正常結束（rc=${rc}）"; echo "$out" | tail -5 | sed 's/^/     /'; fail=$((fail+1)); rm -rf "$dst"; return; fi
  if [[ "$reds" == *",${want},"* ]]; then echo "✅ ${name} → ${want} 紅　｜${reds}"; pass=$((pass+1));
  else echo "🔴 ${name}：預期 ${want} 紅，實際 ${reds}"; echo "$out" | grep -E "^[✓✗] ${want} " | cut -c1-240 | sed 's/^/     /'; fail=$((fail+1)); fi
  rm -rf "$dst"
}
H=tokens/hidden.css; L=components/layout.css; J=components/components.bundle.js; K=examples/ui-kit.html
plant nowrapdel   U3  $H $'  white-space: nowrap !important;\n}\n.uc-vh::before,' $'}\n.uc-vh::before,'
plant clippathdel U1  $H $'  clip-path: inset(50%) !important;\n  border: 0 !important;\n  white-space: nowrap !important;\n}\n.uc-vh::before,' $'  border: 0 !important;\n  white-space: nowrap !important;\n}\n.uc-vh::before,'
plant selectdel   U6  $H $'.uc-vh {\n  user-select: none;\n' $'.uc-vh {\n'
plant importdel   U4  $H $'.uc-vh {\n  user-select: none;\n  position: absolute !important;\n  width: var(--uc-vh-size) !important;\n  height: var(--uc-vh-size) !important;' $'.uc-vh {\n  user-select: none;\n  position: absolute;\n  width: var(--uc-vh-size);\n  height: var(--uc-vh-size);'
plant pseudodel   U2  $H $'.uc-vh::before,\n.uc-vh::after { content: var(--uc-vh-gap); }' ''
plant size0       U1  $H '--uc-vh-size: 1px;' '--uc-vh-size: 0px;'
plant activedel   U8  $H '.uc-vh-focusable:not(:active):not(:focus) {' '.uc-vh-focusable:not(:focus) {'
plant skipplain   U7  $J '<a class="uc-skip uc-vh-focusable" href="#' '<a class="uc-skip uc-vh" href="#'
plant revealbg    U7  $L $'  background-color: var(--uc-reveal-bg);\n  outline: var(--uc-reveal-ring) solid var(--uc-reveal-bg);' $'  outline: var(--uc-reveal-ring) solid var(--uc-reveal-bg);'
plant skippad     U7  $H '--uc-skip-pad-block: 10px;' '--uc-skip-pad-block: 5px;'
plant targetol    U9  $L '.uc-skip-target:focus { outline: none; }' ''
plant samename    U5  $J 'context: "：" + c.name' 'context: "：範例"'
plant nonamethrow U16 $J 'if (!c.name) throw' 'if (false) throw'
plant classleak   U16 $J 'var FORBIDDEN = ["class", "className", "hidden", "style"];' 'var FORBIDDEN = [];'
plant livedel     U10 $J $'複製程式碼</button>\' + vh("", "assertive") +' $'複製程式碼</button>\' +'
plant offscreen   U17 $L '.uc-skip-target:focus { outline: none; }' $'.uc-skip-target:focus { outline: none; }\n.uc-footer p { position: absolute; left: -9999px; }'
plant navghost    U11 $L '.uc-servicenav li { padding: var(--uc-s3) 0; font-size: var(--uc-small); }' '.uc-servicenav li { padding: var(--uc-s3) 0; border-block-end: 5px solid transparent; font-size: var(--uc-small); }'
plant titlegone   U12 $L '.uc-subnav__title { margin:' '.uc-subnav__title { width: 0; height: 0; overflow: hidden; margin:'
plant xrayleak    U14 $K '  .kit-xray .uc-vh {' '  .uc-vh, .kit-xray .uc-vh {'
echo "── baseline"
out=$(node scripts/_uc-claims-2026-11-21.mjs 2>&1); rc=$?
if [ "$rc" -eq 0 ] && echo "$out" | grep -q '^REDS=,$'; then echo "✅ baseline 全綠（$(echo "$out" | grep '^主張')）"; pass=$((pass+1)); else echo "🔴 baseline 不綠"; echo "$out" | tail -18; fail=$((fail+1)); fi
echo "負向控制 $pass/$((pass+fail))"
[ "$fail" -eq 0 ]
