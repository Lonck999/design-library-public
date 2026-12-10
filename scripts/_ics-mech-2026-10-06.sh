#!/usr/bin/env bash
# 2026-10-06 ics.media 的 CJK 排版機制清點（靜態 CSS 側）
# 🔴 這只是「CSS 裡有」——「真的渲染」要另外開瀏覽器量（_ics-claims-2026-10-06.mjs）
cd "$(dirname "$0")/.." || exit 1
F=captures/ics-media/styles.css

echo "=== 範圍：$F（$(wc -c < "$F" | tr -d ' ') bytes）==="
echo
printf '%-34s %s\n' "軸／屬性" "次數"
printf '%-34s %s\n' "----------------------------------" "----"

cnt() { printf '%-34s %s\n' "$1" "$(grep -ohE "$2" "$F" 2>/dev/null | wc -l | tr -d ' ')"; }

echo "## ① 斷行位置由 UA 的語言知識決定"
cnt "word-break: auto-phrase"      'word-break: *auto-phrase'
cnt "word-break: keep-all"         'word-break: *keep-all'
cnt "line-break: strict"           'line-break: *strict'
cnt "text-wrap: pretty"            'text-wrap: *pretty'
cnt "text-wrap: balance(對照)"     'text-wrap: *balance'
cnt "word-break: break-all(對照)"  'word-break: *break-all'
echo
echo "## ② 字間由字型的比例度量決定"
cnt 'font-feature-settings "palt"' 'font-feature-settings: *"palt"'
cnt "font-variant-east-asian"      'font-variant-east-asian: *[a-z-]+'
cnt "  └ proportional-width"       'font-variant-east-asian: *proportional-width'
echo
echo "## ③ 規則依語言分派（而非依元件）"
cnt ":lang(ja)"                    ':lang\(ja\)'
cnt ":lang(en)"                    ':lang\(en\)'
cnt ":root:lang()"                 ':root:lang\([a-z]+\)'
echo
echo "## ④ 本族其他（本站沒有＝第 2 份的空洞）"
cnt "text-spacing-trim"            'text-spacing-trim'
cnt "text-autospace"               'text-autospace'
cnt "hanging-punctuation"          'hanging-punctuation'
cnt "hyphenate-limit-chars"        'hyphenate-limit-chars'
echo
echo "## 對照組（證明尺沒壞）"
cnt "line-height"                  'line-height'
cnt "letter-spacing"               'letter-spacing'
echo
echo "=== :lang() 分派的實際規則（前 14 條）==="
grep -ohE '[^{}]{0,120}:lang\([a-z]+\)[^{]{0,80}\{[^}]{0,120}' "$F" | head -14
