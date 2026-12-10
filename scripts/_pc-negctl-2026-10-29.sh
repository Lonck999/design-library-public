#!/usr/bin/env bash
# 2026-10-29 plot-cell 負向控制：每條植入一個破壞，對應主張必須紅；不動原 bundle（複製到 /tmp）
# 🔴 先確認植入真的生效（grep -c 的命中數 ≥1），否則「全綠」可能只是沒植入成功
# 用法：bash scripts/_pc-negctl-2026-10-29.sh
cd "$(dirname "$0")/.." || exit 1
export LC_ALL=en_US.UTF-8
SRC=bundles/plot-cell
pass=0; total=0
run() { # name file sed-expr expect-regex
  local name="$1" file="$2" expr="$3" expect="$4"
  total=$((total+1))
  local tmp; tmp=$(mktemp -d /tmp/pc-neg-XXXX)
  mkdir -p "$tmp/bundles"; cp -R "$SRC" "$tmp/bundles/plot-cell"
  local before after
  before=$(shasum "$tmp/bundles/plot-cell/$file" | cut -d' ' -f1)
  sed -i '' -E "$expr" "$tmp/bundles/plot-cell/$file"
  after=$(shasum "$tmp/bundles/plot-cell/$file" | cut -d' ' -f1)
  if [ "$before" = "$after" ]; then echo "  ⚠ $name：植入沒生效（檔案沒變）—— 計為失敗"; rm -rf "$tmp"; return; fi
  local out; out=$(B="$tmp/bundles/plot-cell" node scripts/_pc-claims-2026-10-29.mjs 2>&1)
  if echo "$out" | grep -E "  ✗ .*$expect" >/dev/null; then echo "  ✓ $name → 紅"; pass=$((pass+1));
  else echo "  ✗ $name → 沒紅！"; echo "$out" | grep "✗" | head -3; fi
  rm -rf "$tmp"
}
echo "【plot-cell 負向控制】"
run "長條寬度不乘 --size"      components/plot.css 's/inline-size: calc\(\(100% - var\(--pc-value-room, 4\.5rem\)\) \* var\(--size\)\);/inline-size: calc(100% - var(--pc-value-room, 4.5rem));/' "① 長條長度"
run "直條高度不乘 --size"      components/plot.css 's/block-size: calc\(\(100% - var\(--pc-value-room-block, 1\.75rem\)\) \* var\(--size\)\);/block-size: 50%;/' "① 直條高度"
run "--size 不除以 --max"      components/plot.css 's#--size: calc\(var\(--value, 0\) / var\(--max, 1\)\);#--size: calc(var(--value, 0) / 100);#' "① 長條長度"
run "圓餅停駐點寫死半圈"       components/plot.css 's/var\(--c\) 0 calc\(1turn \* var\(--end\)\),/var(--c) 0 .5turn,/' "② 每片"
run "面積右端不讀 --end"       components/plot.css 's/100% calc\(100% - \(100% - var\(--pc-value-room-block, 1\.75rem\)\) \* var\(--end\)\),/100% 50%,/' "③ 每段"
run "值寫進 CSS"               components/components.css 's/^\.pc-kpi \{/.pc-kpi { --value: 42; /' "CSS 檔裡寫死的資料值 [1-9]"
run "td 不給值文字"            examples/docs.html 's#<td style="--value:20">\$20K</td>#<td style="--value:20"></td>#' "④ td"
# 🔴 第一版拿「預留歸零」當 ⑥ 的負向控制 → ⑥ 沒紅、⑦ 紅：flex 排版下值文字永遠排在長條後面，預留歸零的後果是撐破不是重疊。
#    ⇒ 那條植入驗的是 ⑦；⑥ 改用「長條改成絕對定位疊在 td 底下」（＝原站把字放在色塊上的做法）
run "值文字預留歸零（撐破）"   tokens/scale.css 's/--pc-value-room: 4\.5rem;/--pc-value-room: 0rem;/' "⑦ scrollWidth"
run "長條疊到字底下（原站做法）" components/plot.css 's/^  border-end-end-radius: var\(--pc-r-s, 3px\);$/  border-end-end-radius: var(--pc-r-s, 3px); position: absolute; inset-inline-start: 0; z-index: -1;/' "⑥ 值文字壓在長條上"
run "標籤欄不收縮（撐破）"     components/plot.css 's/grid-template-columns: var\(--pc-label-inline, 80px\) minmax\(0, 1fr\);/grid-template-columns: var(--pc-label-inline, 80px) 900px;/' "⑦ scrollWidth"
run "update 重建 DOM"          components/components.bundle.js 's/tds\[i\]\.textContent = String\(values\[i\]\);/tds[i].textContent = String(values[i]); if (i === values.length - 1) tableEl.querySelector("tbody").innerHTML = tableEl.querySelector("tbody").innerHTML;/' "⑧ 同一批"
run "直條共用行內預留 4.5rem"  components/plot.css 's/block-size: calc\(\(100% - var\(--pc-value-room-block, 1\.75rem\)\) \* var\(--size\)\);/block-size: calc((100% - 4.5rem) * var(--size));/' "① 直條高度"
run "圓餅改回固定 padding"     components/plot.css 's/^\.pc-chart--pie \{ container-type: inline-size; \}$/.pc-chart--pie { container-type: inline-size; padding-inline-start: 18rem; }/' "⑩ 圓餅圖例"
echo "負向控制 $pass/$total"
[ "$pass" -eq "$total" ]
