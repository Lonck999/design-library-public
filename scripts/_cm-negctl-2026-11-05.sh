#!/usr/bin/env bash
# _cm-negctl-2026-11-05.sh — clone-mark 負向控制
# 每個植入：複製 bundle 到 /tmp → python 精確替換一處（先確認命中 count==1）→ 跑 _cm-claims →
#           必須紅，且**紅的是預期那一條**（G-147）。最後跑一次未植入的基準必須全綠。
# 用法：bash scripts/_cm-negctl-2026-11-05.sh
set -u
cd "$(dirname "$0")/.." || exit 1
SRC=bundles/clone-mark
PASS=0; FAIL=0

plant() {   # name file old new expect
  local name="$1" file="$2" old="$3" new="$4" expect="$5"
  local d; d=$(mktemp -d /tmp/_tmp-cmneg-XXXX)
  cp -R "$SRC/." "$d/"
  if ! python3 - "$d/$file" "$old" "$new" <<'PY'
import sys
p, old, new = sys.argv[1], sys.argv[2], sys.argv[3]
s = open(p).read()
n = s.count(old)
if n != 1:
    print(f"   植入點命中 {n} 次（必須 1）"); sys.exit(1)
open(p, 'w').write(s.replace(old, new))
PY
  then echo "✗ ${name}：植入沒生效"; FAIL=$((FAIL+1)); rm -rf "$d"; return; fi
  local out; out=$(BUNDLE_DIR="$d" node scripts/_cm-claims-2026-11-05.mjs 2>&1); local rc=$?
  if [ "$rc" -eq 2 ] || ! printf '%s\n' "$out" | grep -qE '^[0-9]+/[0-9]+ 成立'; then
    echo "✗ ${name} → 主張腳本崩潰（rc=$rc，沒有摘要行）：$(printf '%s\n' "$out" | grep -m1 -E 'uncaught|unhandled|Error')"; FAIL=$((FAIL+1)); rm -rf "$d"; return
  fi
  local red; red=$(printf '%s\n' "$out" | grep -E '^[0-9]+/[0-9]+' | sed -n 's/.*紅：//p')
  if printf '%s' " $red " | grep -q " $expect "; then
    echo "✓ $name → 紅在 [$red]（預期含 ${expect}）"; PASS=$((PASS+1))
  else
    echo "✗ $name → 紅在 [${red:-無}]，預期 ${expect}"; FAIL=$((FAIL+1))
  fi
  rm -rf "$d"
}

F=tokens/fragment.css
# ② 連結拿掉 clone（退回預設 slice）
plant linknoclone $F '  transition: background-size var(--cm-ease);
  cursor: pointer;' '  -webkit-box-decoration-break: slice; box-decoration-break: slice;
  transition: background-size var(--cm-ease);
  cursor: pointer;' '②'
# ② mark 拿掉 clone
plant marknoclone $F '  border-radius: .35em;
  -webkit-box-decoration-break: clone;
  box-decoration-break: clone;
}
.cm-mark--strong' '  border-radius: .35em;
}
.cm-mark--strong' '②'
# ② code 拿掉 clone
plant codenoclone $F '  overflow-wrap: anywhere;
  -webkit-box-decoration-break: clone;
  box-decoration-break: clone;' '  overflow-wrap: anywhere;' '②'
# ③ 底線改回 text-decoration（最常見的「其實不用背景」寫法）
plant textdeco $F '  text-decoration: none;
  background: linear-gradient(var(--cm-link-mark), var(--cm-link-mark)) 100% 100% / 100% 2px no-repeat;' '  text-decoration: underline;
  background: linear-gradient(var(--cm-link-mark), var(--cm-link-mark)) 100% 100% / 100% 2px no-repeat;' '③'
# ③ hover 不撐滿
plant nohoverfill $F '  background-size: 100% 100%;
}' '  background-size: 100% 2px;
}' '③'
# ④ mark 圓角拿掉（clone 仍在，但沒有角可以畫 ⇒ ④ 的「clone 露底色」那半邊要紅）
plant markradius $F '  padding: .1em .4em;
  border-radius: .35em;' '  padding: .1em .4em;
  border-radius: 0;' '④'
# ⑧ 今晚真踩過的：漸層字照抄原站亮色停點（淺底 2.46／2.27）—— 退路色仍 4.59，舊版 ⑧ 量不到
plant punchbright $F 'background: linear-gradient(135deg, var(--cm-green-text), var(--cm-blue-text)) text;' 'background: linear-gradient(135deg, var(--cm-green), var(--cm-blue)) text;' '⑧'
# ⑧ 金色變體照抄原站
plant goldbright $F 'linear-gradient(135deg, var(--cm-gold-text-a), var(--cm-gold-text-b))' 'linear-gradient(135deg, var(--cm-gold-a), var(--cm-gold-b))' '⑧'
# ⑤ 漸層字拿掉 clone
plant punchnoclone $F '  color: var(--cm-blue-text);              /* 不支援 clip:text 時的退路 */
  -webkit-box-decoration-break: clone;
  box-decoration-break: clone;' '  color: var(--cm-blue-text);              /* 不支援 clip:text 時的退路 */' '⑤'
# ①⑤ 照抄原站 white-space: nowrap（不准斷 ⇒ 探針不再斷行）
plant punchnowrap $F '.cm-punch--gold' '.cm-punch { white-space: nowrap; }
.cm-punch--gold' '①'
# ⑥ flow 改成 clone（帶子每行重來）
plant flowclone $F '  padding-block-end: 3px;
  -webkit-box-decoration-break: slice;
  box-decoration-break: slice;' '  padding-block-end: 3px;
  -webkit-box-decoration-break: clone;
  box-decoration-break: clone;' '⑥'
# ⑦ 照抄原站在 inline-block 上寫 slice（空宣告）
plant tagslice $F '  line-height: 1.25;
  font-weight: 500;' '  line-height: 1.25;
  font-weight: 500;
  box-decoration-break: slice;' '⑦'
# ⑧ 漸層字退路色改成原站 logo 綠（2.46:1）
plant punchfallback $F '  color: var(--cm-blue-text);' '  color: var(--cm-green);' '⑧'
# ⑧ eyebrow 改成原站品牌綠
plant eyebrowgreen components/layout.css 'color: var(--cm-green-text); font-size: 13px;' 'color: var(--cm-green); font-size: 13px;' '⑧'
# ⑨ 字重範圍被夾到 700（embed 用 300..700 抓）
plant weight700 tokens/fonts.css '  font-style: normal;
  font-weight: 100 900;
  font-display: swap;
  src: url(../assets/fonts/inter/UcC73FwrK3iLTeHuS_nVMrMxCp50SjIa1ZL7W0Q5nw.woff2)' '  font-style: normal;
  font-weight: 300 700;
  font-display: swap;
  src: url(../assets/fonts/inter/UcC73FwrK3iLTeHuS_nVMrMxCp50SjIa1ZL7W0Q5nw.woff2)' '⑨'
# ⑩ forced-colors 區塊拿掉連結那行
plant noforced $F '  .cm-link, .cm-prose a:not(.cm-tag) { text-decoration: underline; background: none; }
  .cm-punch { -webkit-text-fill-color: currentColor; background: none; }' '  .cm-punch { -webkit-text-fill-color: currentColor; background: none; }' '⑩'
# ⑪ reduced-motion 拿掉
plant noreduce $F '  .cm-link, .cm-prose a:not(.cm-tag) { transition: none; }' '' '⑪'
# ⑫ print 拿掉漸層字那行
plant noprint $F '  .cm-punch { -webkit-text-fill-color: currentColor; background: none; color: #000; }' '' '⑫'
# ⑬ 連結 padding 改 0（clone 仍在但每段沒東西可複製）
plant linkpad0 $F '  padding: 2px;
  margin: -2px;' '  padding: 0;
  margin: 0;' '⑬'

echo
echo "── 基準（未植入）必須全綠 ──"
if node scripts/_cm-claims-2026-11-05.mjs >/dev/null 2>&1; then echo "✓ baseline 全綠"; PASS=$((PASS+1)); else echo "✗ baseline 不綠"; FAIL=$((FAIL+1)); fi
echo
echo "$PASS/$((PASS+FAIL)) 負向控制通過"
[ "$FAIL" -eq 0 ]
