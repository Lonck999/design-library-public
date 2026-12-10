#!/usr/bin/env bash
# _hg-negctl-2026-11-04.sh — hydrate-gate 負向控制
# 每個植入：複製 bundle 到 /tmp → 用 python 精確替換一處（先確認命中 count==1）→ 跑 _ps-claims →
#           必須紅，且**紅的是預期那一條**（G-147）。最後跑一次未植入的基準必須全綠。
# 用法：bash scripts/_ps-negctl-2026-11-03.sh
set -u
cd "$(dirname "$0")/.." || exit 1
SRC=bundles/hydrate-gate
PASS=0; FAIL=0

plant() {   # name file old new expect
  local name="$1" file="$2" old="$3" new="$4" expect="$5"
  local d; d=$(mktemp -d /tmp/_tmp-hgneg-XXXX)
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
  then echo "✗ $name：植入沒生效"; FAIL=$((FAIL+1)); rm -rf "$d"; return; fi
  local out; out=$(BUNDLE_DIR="$d" node scripts/_hg-claims-2026-11-04.mjs 2>&1)
  local red; red=$(printf '%s\n' "$out" | grep -E '^[0-9]+/[0-9]+' | sed -n 's/.*紅：//p')
  if printf '%s' " $red " | grep -q " $expect "; then
    echo "✓ $name → 紅在 [$red]（預期含 ${expect}）"; PASS=$((PASS+1))
  else
    echo "✗ $name → 紅在 [${red:-無}]，預期 ${expect}"; FAIL=$((FAIL+1))
  fi
  rm -rf "$d"
}

# ① 閘門放行訊號拿掉（升級了卻沒加 .hydrated ⇒ 永遠隱形）
plant nohydrate components/components.bundle.js '    function hydrate(el) { el.classList.add("hydrated"); }' '    function hydrate(el) {}' '①'
# ② primary 底色錯
plant primarycolor tokens/gate.css '  --hg-button-bg: var(--hg-primary);
  --hg-button-bg-hover' '  --hg-button-bg: var(--hg-primary-dark);
  --hg-button-bg-hover' '②'
# ③ secondary 沒有 inset 框
plant secnoring tokens/gate.css '  --hg-button-ring: inset 0 0 0 2px var(--hg-primary);' '' '③'
# ④ 文字改成經 slot 投影（part-seam 的形狀）⇒ 全域 a{} 碰得到
plant slotted components/components.bundle.js '      return '"'"'<a part="anchor" href="'"'"' + A(el, "href", "#") + '"'"'">'"'"' + A(el, "text", "") + "</a>";' '      el.innerHTML = '"'"'<a href="#">'"'"' + A(el, "text", "") + "</a>"; return '"'"'<span part="anchor"><slot></slot></span>'"'"';' '④'
# ⑤ variant 寫進 shadow
plant variantinshadow components/components.bundle.js '      ":host([hidden]){display:none}" +
      "[part=button]' '      ":host([hidden]){display:none}:host([secondary]) [part=button]{letter-spacing:0}" +
      "[part=button]' '⑤'
# ⑥ icon 尺寸錯
plant iconsize components/components.bundle.js 'inline-size:24px;block-size:24px;border-radius:50%;' 'inline-size:20px;block-size:20px;border-radius:50%;' '⑥'
# ⑦ 今晚真踩過的：link 字重寫死 400（h3 裡的連結升級後縮 8px）
plant linkweight components/components.bundle.js '"font-weight:var(--hg-link-weight,inherit);border-radius:2px}" +' '"font-weight:var(--hg-link-weight,400);border-radius:2px}" +' '⑦'
# ⑦ 佔位少了 padding（按鈕放行時跳）
plant nopadding tokens/gate.css '  padding: var(--hg-button-padding, .6em 1.25em);
  border-radius: var(--hg-radius-md);' '  border-radius: var(--hg-radius-md);' '⑦'
# ⑦ 註解裡說的那條：尺寸改用 ::part（佔位讀不到 ⇒ 放行時表單標題跳）
plant partsize tokens/gate.css '.hg-signup hg-text-input { --hg-heading-form: var(--hg-text-lg); }' '.hg-signup hg-text-input::part(form-header) { font-size: var(--hg-text-lg); }' '⑦'
# ⑦ input 佔位沒留輸入框高度
plant inputheight tokens/gate.css '  padding-block-end: calc(var(--hg-space-1) + 2.5rem);' '  padding-block-end: var(--hg-space-1);' '⑦'
# ⑦ 閘門拿掉（未升級時直接可見）
plant nogate tokens/gate.css 'html.hg-gate :is(hg-button, hg-link, hg-link-action, hg-icon, hg-text-input):not(.hydrated) {
  visibility: hidden;' 'html.hg-gate :is(hg-button, hg-link, hg-link-action, hg-icon, hg-text-input):not(.hydrated) {' '⑦'
# ⑧ 逾時不開閘（JS 壞掉就整頁隱形）
plant notimeout examples/ui-kit.html "    setTimeout(function () { if (!customElements.get('hg-button')) document.documentElement.classList.remove('hg-gate'); }," "    setTimeout(function () {}," '⑧'
# ⑨ 把 .text 開成 part
plant textpart components/components.bundle.js '<span class="text">' '<span class="text" part="text">' '⑨'
# ⑩ 焦點環顏色
plant focuscolor components/components.bundle.js 'var(--hg-focus,#face00)' 'var(--hg-focus-x,#2491ff)' '⑩'
# ⑩ 焦點色 token 也錯（var 有值時 fallback 不起作用）
plant focustoken tokens/colors.css '  --hg-focus: #face00;' '  --hg-focus: #2491ff;' '⑩'
# ⑫ 寬表格撐爆
plant overflow components/layout.css '.hg-signup { max-width: 34rem; }' '.hg-signup { max-width: 34rem; min-width: 40rem; }' '⑫'
# ⑬ reverse 的字沒變白（藍字藍底）
plant reverseink tokens/gate.css '  --hg-action-ink: #fff;' '  --hg-action-ink: var(--hg-primary);' '⑬'
# ⑭ forced-colors 邊框拿掉
plant fcnoborder components/components.bundle.js '"@media (forced-colors:active){[part=button]{border:2px solid ButtonText}}",' '"",' '⑭'

echo
echo "── 基準（未植入）──"
base=$(node scripts/_hg-claims-2026-11-04.mjs 2>&1 | grep -E '^[0-9]+/[0-9]+')
echo "$base"
if printf '%s' "$base" | grep -q '紅'; then FAIL=$((FAIL+1)); fi
echo "負向控制 $PASS/$((PASS+FAIL))"
[ "$FAIL" -eq 0 ]
