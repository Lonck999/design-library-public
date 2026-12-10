#!/usr/bin/env bash
# _tl-negctl-2026-11-22.sh — tucked-label 主張腳本的負向控制（外殼從 _uc-negctl-2026-11-21.sh 複製）
# 每個植入：複製 bundle 到 scratch（不寫進 repo）→ 改一處（目標字串必須恰好出現 1 次，G-208③）→ 重產例頁（G-215④）
#   → 跑 _tl-claims → 讀最後一行 ASCII `REDS=,T1,T5,` → 必須含預期那條 → 刪副本
# 🔴 G-218⑤：防禦性的行（user-select、!important、:active、透明框、forced-colors 圖示色）一律用「刪掉那一行」植入
# 主張腳本 rc=2 或沒印 REDS 行 ⇒ 判失敗，不當「沒紅」（G-204②）。最後 baseline（未改）必須全綠。
# 用法：python3 ~/.hermes/scripts/code_freeze_guard.py --watch bundles/tucked-label --watch scripts -- bash scripts/_tl-negctl-2026-11-22.sh
set -u
cd "$(dirname "$0")/.."
SRC=bundles/tucked-label
TMPROOT="${HOME}/.hermes/cache/scratch"
pass=0; fail=0
plant() { # $1 名稱  $2 預期紅的主張  $3 檔案（相對 bundle） $4 舊字串  $5 新字串
  local name=$1 want=$2 file=$3 old=$4 new=$5
  local dst=${TMPROOT}/_tmp-tlneg-${name}
  rm -rf "$dst"; cp -R "$SRC" "$dst"
  local n
  n=$(OLD="$old" NEW="$new" F="$dst/$file" python3 -c 'import os;p=os.environ["F"];s=open(p).read();o=os.environ["OLD"];c=s.count(o);
if c==1: open(p,"w").write(s.replace(o,os.environ["NEW"]))
print(c)')
  if [ "$n" != "1" ]; then echo "🔴 ${name}：目標字串出現 ${n} 次（必須恰好 1 次），沒植入"; fail=$((fail+1)); rm -rf "$dst"; return; fi
  node scripts/_tl-kit-2026-11-22.mjs "$dst" >/dev/null || { echo "🔴 ${name}：重產例頁失敗"; fail=$((fail+1)); rm -rf "$dst"; return; }
  local out rc; out=$(node scripts/_tl-claims-2026-11-22.mjs "$dst" 2>&1); rc=$?
  local reds; reds=$(echo "$out" | grep '^REDS=' | tail -1)
  if [ -z "$reds" ] || [ "$rc" -eq 2 ]; then echo "🔴 ${name}：主張腳本沒正常結束（rc=${rc}）"; echo "$out" | tail -5 | sed 's/^/     /'; fail=$((fail+1)); rm -rf "$dst"; return; fi
  if [[ "$reds" == *",${want},"* ]]; then echo "✅ ${name} → ${want} 紅　｜${reds}"; pass=$((pass+1));
  else echo "🔴 ${name}：預期 ${want} 紅，實際 ${reds}"; echo "$out" | grep -E "^[✓✗] ${want} " | cut -c1-240 | sed 's/^/     /'; fail=$((fail+1)); fi
  rm -rf "$dst"
}
H=tokens/hidden.css; L=components/layout.css; J=components/components.bundle.js; K=examples/ui-kit.html
# 1 第二份宣告（原站的毛病）：引用回連另抄一份 ⇒ clip 來源兩條規則
plant secondcopy  T1  $H $'.tl-btn--icon-only > span + span,\n.tl-backlink > .tl-backlink__label,\n' $'.tl-backlink > .tl-backlink__label { display: block; position: absolute !important; width: 1px; height: 1px; margin: -1px; border: 0; padding: 0; overflow: hidden; clip: rect(1px, 1px, 1px, 1px); user-select: none; }\n.tl-btn--icon-only > span + span,\n'
plant selectdel   T7  $H $'  user-select: none;\n}' $'}'
plant importdel   T16 $H '  position: absolute !important;' '  position: absolute;'
plant activedel   T8  $H '.tl-skip:not(:focus):not(:active) {' '.tl-skip:not(:focus) {'
plant iconlabelon T14 $J 'var iconOnly = c.iconOnly !== false;' 'var iconOnly = c.iconOnly === true;'
plant arialabel   T2  $J $'(c.title ? \' title="\' + esc(c.title) + \'"\' : "")' $'(c.title ? \' title="\' + esc(c.title) + \'"\' : "") + \' aria-label="\' + esc(c.label) + \'"\''
plant titlename   T5  $J $'\'"></span><span>\' + esc(c.label)' $'\'"></span><span aria-hidden="true">\' + esc(c.label)'
plant labelflip   T4  $J $'b.setAttribute("aria-expanded", on ? "true" : "false");' $'b.setAttribute("aria-expanded", on ? "true" : "false"); var lb = b.querySelector("span + span"); if (lb && b.classList.contains("tl-toc-toggle")) lb.textContent = on ? "收合" : "展開";'
plant collapsedel T4  $L $'.tl-toc-toggle[aria-expanded="false"] + ul { display: none; }' ''
plant rotatedel   T4  $L $'.tl-toc-toggle[aria-expanded="true"] { transform: translateX(-50%) rotate(0deg); }' ''
plant needdel     T14 $J $'need(c.label, "IconButton", "label（看不到也要有：它就是這顆按鈕的名字）");' ''
plant skipfloat   T6  $L $'.tl-skip:is(:focus, :active) {\n' $'.tl-skip:is(:focus, :active) {\n  position: absolute;\n'
plant skipoutline T6  $L $'  outline: 2px solid var(--tl-focus);\n}' $'}'
plant forcedicon  T10 $L '  .tl-icon { forced-color-adjust: none; background-color: ButtonText; }' ''
plant borderdel   T10 $L '  border: 1px solid transparent;      /*' '  border: 0;      /*'
plant offscreen   T11 $L '.tl-footer ul {' $'.tl-footer p { position: absolute; left: -9999px; }\n.tl-footer ul {'
plant tinytext    T12 $L '.tl-brand small { display: block;' '.tl-brand small { display: block; width: 1px; height: 1px; overflow: hidden;'
plant bpmove      T13 $L '@media (width < 1120px) {' '@media (width < 900px) {'
plant xrayleak    T15 $K $'  .kit-xray .tl-btn--icon-only > span + span,\n' $'  .tl-btn--icon-only > span + span, .kit-xray .tl-btn--icon-only > span + span,\n'
echo "── baseline"
out=$(node scripts/_tl-claims-2026-11-22.mjs 2>&1); rc=$?
if [ "$rc" -eq 0 ] && echo "$out" | grep -q '^REDS=,$'; then echo "✅ baseline 全綠（$(echo "$out" | grep '^主張')）"; pass=$((pass+1)); else echo "🔴 baseline 不綠"; echo "$out" | tail -18; fail=$((fail+1)); fi
echo "負向控制 $pass/$((pass+fail))"
[ "$fail" -eq 0 ]
