#!/usr/bin/env bash
# 2026-10-21 負向控制：vacant-cell 的主張驗證到底有沒有鑑別力
#   每個植入只改 presence.css 一處，跑 _vc-claims，必須「整體紅」且紅在預期那條；
#   全部做完還原，md5 必須逐位元相同，再跑一次必須回到全綠。
# 用法：bash scripts/_vc-negctl-2026-10-21.sh
set -u
cd "$(dirname "$0")/.."
F=bundles/vacant-cell/tokens/presence.css
BAK=/tmp/_tmp-vc-presence.$$.css
cp "$F" "$BAK"
SUM0=$(md5 -q "$F")
pass=0; total=0
trap 'cp "$BAK" "$F"; rm -f "$BAK"' EXIT

plant() { # $1 名稱  $2 python 取代（old）  $3 new  $4 預期紅的主張關鍵字
  total=$((total+1))
  cp "$BAK" "$F"
  python3 - "$F" "$2" "$3" <<'E'
import sys
p,old,new=sys.argv[1:4]; s=open(p).read()
assert old in s, "植入點不存在：" + old
open(p,'w').write(s.replace(old,new,1))
E
  out=$(node scripts/_vc-claims-2026-10-21.mjs 2>&1); rc=$?
  if [ "${rc}" -ne 0 ] && printf '%s' "${out}" | grep "🔴" | grep -v "✅" | grep -q -- "$4"; then
    echo "  ✅ ${1}：紅在「${4}」"; pass=$((pass+1))
  else
    echo "  🔴 ${1}：沒有紅在預期的「${4}」（rc=${rc}）"
    printf '%s\n' "${out}" | grep -E "^  🔴" | head -5
  fi
}

echo "負向控制（每個植入只改 presence.css 一處）"
plant "拿掉 dd:empty 停用外觀" ".vc-nextprev dd:empty {" ".vc-nextprev dd:not(*) {" "空格換外觀"
plant "dd:empty 改成藏起來" "  cursor: not-allowed;
  border-radius: var(--zp-radius-2);
}" "  cursor: not-allowed;
  border-radius: var(--zp-radius-2);
  display: none;
}" "沒有藏"
plant "拿掉 :has(ol:empty)" ".vc-toc:has(.vc-toc__title:last-child, ol:empty) > *" ".vc-toc:has(.vc-toc__title:last-child) > *" "ol 空"
plant "拿掉 :not(:empty)::before 間距" ".vc-posts .vc-post .vc-tags:not(:empty)::before {" ".vc-posts .vc-post .vc-tags:not(*)::before {" "間距跟著內容"
plant "間距改成無條件" ".vc-posts .vc-post .vc-tags:not(:empty)::before {" ".vc-posts .vc-post .vc-tags::before {" "間距跟著內容"
plant "窄版空槽不收" "@media (width < 45em) {
  .vc-tags:empty { display: none; }" "@media (width < 45em) {
  .vc-tags:not(*) { display: none; }" "窄版"

cp "$BAK" "$F"
SUM1=$(md5 -q "$F")
echo
[ "${SUM0}" = "${SUM1}" ] && echo "  ✅ 還原 md5 逐位元相同 ${SUM1}" || { echo "  🔴 還原 md5 不同"; exit 1; }
node scripts/_vc-claims-2026-10-21.mjs >/dev/null 2>&1 && echo "  ✅ 還原後主張全綠" || { echo "  🔴 還原後主張不是全綠"; exit 1; }
echo
echo "${pass}/${total} 植入落在預期主張"
[ "${pass}" -eq "${total}" ]
