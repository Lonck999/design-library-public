#!/usr/bin/env bash
# _si-negctl-2026-11-07.sh — stroke-ink 負向控制
# 每個植入：複製 bundle 到 /tmp → python 精確替換一處（先確認命中 count==1）→ 跑 _si-claims →
#           必須紅，且**紅的是預期那一條**（G-147）。主張腳本崩潰或沒摘要行 ⇒ 判失敗（G-204②）。
#           最後跑一次未植入的基準必須全綠。
# 🔴 植入只寫 /tmp 副本；不碰 bundles/stroke-ink
# 用法：bash scripts/_si-negctl-2026-11-07.sh
set -u
cd "$(dirname "$0")/.." || exit 1
SRC=bundles/stroke-ink
PASS=0; FAIL=0

plant() {   # name file old new expect
  local name="$1" file="$2" old="$3" new="$4" expect="$5"
  local d; d=$(mktemp -d /tmp/_tmp-sineg-XXXX)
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
  # 🔴 kit 是靜態 HTML（由 JS 產生）—— 植入 JS 後不重建，植入根本到不了受測頁（第一輪 noattr／inlinestyle 全綠的原因）
  case "$file" in *.js) BUNDLE_DIR="$d" node scripts/_si-build-kit-2026-11-07.mjs >/dev/null || { echo "✗ ${name}：重建 kit 失敗"; FAIL=$((FAIL+1)); rm -rf "$d"; return; } ;; esac
  local out; out=$(BUNDLE_DIR="$d" node scripts/_si-claims-2026-11-07.mjs 2>&1); local rc=$?
  if [ "$rc" -eq 2 ] || ! printf '%s\n' "$out" | grep -qE '^[0-9]+/[0-9]+ 成立'; then
    echo "✗ ${name} → 主張腳本崩潰（rc=${rc}，沒有摘要行）：$(printf '%s\n' "$out" | grep -m1 -E 'Error|eval')"; FAIL=$((FAIL+1)); rm -rf "$d"; return
  fi
  local reds; reds=$(printf '%s\n' "$out" | grep -E '^✗' | sed -E 's/^✗ ([^ ]+).*/\1/' | tr '\n' ' ')
  if printf '%s\n' "$out" | grep -qE "^✗ ${expect}"; then
    echo "✓ ${name} → 紅在 ${expect}（全部紅：${reds}）"; PASS=$((PASS+1))
  else
    echo "✗ ${name} → 預期紅 ${expect}，實際紅：${reds:-（全綠）}"; FAIL=$((FAIL+1))
  fi
  rm -rf "$d"
}

# ① 圖示自己寫死顏色（紅線 1 的典型違反）
plant "iconhex"     tokens/icon.css          "  stroke: currentColor;
  fill: none;"   "  stroke: #3C3C43;
  fill: none;"   "①"
# ⑦ 元件替圖示指定顏色
plant "cardstroke"  components/layout.css    "a.si-card:hover .si-card__icon { color: var(--si-accent-ink); }" "a.si-card:hover .si-card__icon { color: var(--si-accent-ink); }
.si-card__icon .si-icon { stroke: #F56565; }" "⑦"
# ② 旋鈕失效：stroke-width 寫死
plant "swfixed"     tokens/icon.css          "  stroke-width: clamp(var(--si-stroke-min), var(--si-stroke), var(--si-stroke-max));
  stroke-linecap" "  stroke-width: 2;
  stroke-linecap" "②"
# ③ 拿掉 clamp
plant "noclamp"     tokens/icon.css          "  stroke-width: clamp(var(--si-stroke-min), var(--si-stroke), var(--si-stroke-max));
  stroke-linecap" "  stroke-width: var(--si-stroke);
  stroke-linecap" "③"
# ④ 尺寸旋鈕寫成長度（紅線 2）
# ⚠ 第一輪植在 :root 的 24 → 24px：全綠 —— calc 失效後 SVG 的 width="24" 屬性接手，剛好也是 24（植入點走不到差異）。改植在 48
plant "pxunit"      tokens/icon.css          ".si-icon--48 { --si-icon-px: 48; }" ".si-icon--48 { --si-icon-px: 48px; }" "④"
# ⑤ 固定線寬補償的分母寫錯（用 viewbox 除 viewbox）
plant "fixednoop"   tokens/icon.css          "* var(--si-viewbox) / var(--si-icon-px));" "* var(--si-viewbox) / var(--si-viewbox));" "⑤"
# ⑥ 固定線寬改成 vector-effect 以外的錯誤寫法：補償倍率 ×2
plant "fixeddouble" tokens/icon.css          "* var(--si-viewbox) / var(--si-icon-px));" "* var(--si-viewbox) / var(--si-icon-px) * 2);" "⑤"
# ⑧ JS 輸出的 svg 拿掉退路屬性
plant "noattr"      components/components.bundle.js "' fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"'" "''" "⑧"
# ⑩ hover 改成直接改 stroke（不經 color）
plant "hoverstroke" components/layout.css    "a.si-card:hover .si-card__icon { color: var(--si-accent-ink); }" "a.si-card:hover .si-card__icon svg { stroke: #C45050; }" "⑦"
# ⑪ 回到原站 light 的 brand-1（2.76）
plant "accentorig"  tokens/colors.css        "  --si-accent-ink: light-dark(#C45050, #F67373);" "  --si-accent-ink: light-dark(#F67373, #F67373);" "⑪"
# ⑫ 回到原站 #F56565 按鈕底（3.03）
plant "btnorig"     tokens/colors.css        "  --si-on-brand-bg: #C45050;" "  --si-on-brand-bg: #F56565;" "⑫"
# ⑬ customizer 改成直接改每顆 svg 的屬性
plant "custattr"    examples/ui-kit.html     "    card.style.setProperty('--si-stroke', \$('si-stroke').value);" "    card.querySelectorAll('svg').forEach(function (s) { s.setAttribute('stroke-width', \$('si-stroke').value); });" "⑬"
# ⑭ 行內圖示改回第一版（inline-flex ＋ 圖示 24px 不跟字級）—— claude -p 看圖抓到兩條基線的那一版
#    ⚠ 第一輪只改回 inline-flex：全綠 —— 圖示已是 1.125em 時 inline-flex 置中只差 0.2px；
#      第二輪加 .si-inline .si-icon {24px}：仍全綠 —— 它跟 .si-prose .si-icon 同權重 (0,2,0) 而排在前面，輸了（實測圖示仍 18px）。
#      所以改成「拿掉跟字級走的那兩條、換回 inline-flex」＝真正的第一版
plant "inlineflex"  components/layout.css    ".si-prose .si-icon, .si-link .si-icon, .si-callout .si-icon { inline-size: 1.125em; block-size: 1.125em; vertical-align: -.2em; }
.si-prose .si-icon { margin-inline: .1em .25em; }" ".si-inline { display: inline-flex; align-items: center; gap: .35em; vertical-align: -.2em; }" "⑭"
# ⑨ 把圖示從強制色裡排除
#    ⚠ 第一輪植「拿掉 forced-colors 區塊裡的 stroke: currentColor」→ 全綠；第二輪植「那行改成 #3C3C43」→ 只紅 ⑦、⑨ 綠。
#      實測結論：Chrome 在 forced-colors 下連寫死的 SVG stroke 都會蓋掉 ⇒ 那行是冗餘（植入全綠的第③種解釋），已從 bundle 拿掉。
#      唯一真的會壞的是 forced-color-adjust: none；且 ⑨ 原本只比「畫面＝computed color」，none 時兩者都停在作者色而過 ⇒ ⑨ 補「與非 forced 時不同」
plant "fcnone"      tokens/icon.css          "@media print {" ".si-icon { forced-color-adjust: none; }
@media print {" "⑨"
# ⑦ svg 上出現 inline style（JS 寫 style 會壓過旋鈕）
plant "inlinestyle" components/components.bundle.js "    return '<svg class=\"si-icon' + size + '\"" "    return '<svg style=\"stroke-width:2\" class=\"si-icon' + size + '\"" "⑦"

echo
base=$(node scripts/_si-claims-2026-11-07.mjs 2>&1 | tail -1)
if [ "${base}" = "17/17 成立" ]; then echo "✓ baseline 全綠（${base}）"; PASS=$((PASS+1)); else echo "✗ baseline：${base}"; FAIL=$((FAIL+1)); fi
echo "負向控制 ${PASS}/$((PASS+FAIL))"
[ "$FAIL" -eq 0 ]
