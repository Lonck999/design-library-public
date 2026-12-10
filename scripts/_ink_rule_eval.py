#!/usr/bin/env python3
"""
_ink_rule_eval.py — 驗證「從 CSS 統計內文色」這個候選判準

起因（2026-09-09）：innocent-drinks 的頁面文字色比對失敗。
DESIGN.md 記 #212721 是對的（原站 CSS 出現 286 次），
但 verify 拿 body 的繼承值（純黑）當基準。

已否決的修法：改用面積權重最高的文字色
  → 實測會弄壞 6 站（gov-uk 拿到連結藍、vue-conf-tw 拿到強調綠、
    深色站拿到白）。面積最大不等於內文色。

本支要驗的候選判準：**從 CSS 統計顏色在「內文類選擇器」的出現次數**。

🔴 驗證方式：拿全庫**已經通過**的站當回歸對象。
   一個判準能修好壞掉的那站不算數，要它在對的站上也給出對的答案。
   期望值一律取自「目前 verify 判定通過」的原站文字色 —— 那是既有共識，
   不是我現在訂的答案。

⚠ 只評估不修改。判準沒過就是沒過，不可為了讓 innocent-drinks 過而調參數。
"""
import json
import os
import re
import glob
from collections import Counter

# 內文類選擇器的特徵：排除按鈕、連結、標籤、圖示等
UI_HINT = re.compile(
    r'(btn|button|link|nav|badge|tag|chip|label|icon|tooltip|menu|'
    r'header|footer|banner|cta|pill|alert|toast|modal|overlay|'
    r':hover|:focus|:active|::before|::after|svg|path)',
    re.I)
TEXT_HINT = re.compile(r'(text|body|content|copy|prose|paragraph|article|p\b|li\b)', re.I)

HEX = re.compile(r'#([0-9a-fA-F]{6})\b')


def norm(c):
    """rgb(1, 2, 3) / #aabbcc → (r,g,b)"""
    if not c:
        return None
    c = c.strip()
    m = re.match(r'#([0-9a-fA-F]{6})$', c)
    if m:
        h = m.group(1)
        return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
    if c.startswith('rgb'):
        p = c[c.index('(') + 1:c.index(')')].replace('/', ',').split(',')
        try:
            return tuple(int(float(x.strip().rstrip('%'))) for x in p[:3])
        except Exception:
            return None
    return None


def build_var_map(css):
    """把 :root 之類定義的 CSS 變數解析成 (r,g,b)，支援一層 var() 轉指。

    🔴 沒有這步，全庫 23/26 站會回報「CSS 抓不到」——
       實測 cloudscape 的 color:#xxx 是 0 次，但 color:var(…) 有 942 次。
       那不是判準不適用，是我的擷取器只認 hex。
    """
    raw = {}
    for m in re.finditer(r'(--[\w-]+)\s*:\s*([^;{}]+)', css):
        raw[m.group(1)] = m.group(2).strip()
    out = {}
    for k, v in raw.items():
        seen = 0
        while v.startswith('var(') and seen < 4:
            ref = re.match(r'var\(\s*(--[\w-]+)', v)
            if not ref or ref.group(1) not in raw:
                break
            v = raw[ref.group(1)].strip()
            seen += 1
        rgb = norm(v)
        if rgb:
            out[k] = rgb
    return out


def css_ink_candidates(css_path, top_n=6):
    """統計 CSS 裡 color: 的出現次數，區分內文類與 UI 類選擇器。

    ⚠ 必須同時支援 hex / rgb() / var()——只認 hex 會讓多數站測不出東西，
      而「測不到」在報表上長得跟「判準不適用」一模一樣（G-61）。
    """
    if not os.path.exists(css_path):
        return [], []
    css = open(css_path, encoding='utf-8', errors='ignore').read()
    varmap = build_var_map(css)

    def resolve(val):
        val = val.strip()
        if val.startswith('var('):
            ref = re.match(r'var\(\s*(--[\w-]+)', val)
            return varmap.get(ref.group(1)) if ref else None
        return norm(val)

    all_c, text_c = Counter(), Counter()
    for m in re.finditer(r'([^{}]{0,120})\{([^{}]{0,600})\}', css):
        sel, body = m.group(1), m.group(2)
        # 只取 color，排除 background-color / border-color / -webkit-text-fill 等
        for cm in re.finditer(r'(?<![-\w])color\s*:\s*([^;}]+)', body):
            rgb = resolve(cm.group(1))
            if not rgb:
                continue
            hexv = '#%02X%02X%02X' % rgb
            all_c[hexv] += 1
            if not UI_HINT.search(sel):
                text_c[hexv] += 1
    return text_c.most_common(top_n), all_c.most_common(top_n)


def main():
    rows = []
    for f in sorted(glob.glob('systems/*/report.json')):
        slug = os.path.basename(os.path.dirname(f))
        rep = json.load(open(f))
        ink_check = next((c for c in rep['detail']['colorChecks']
                          if c['item'] == '頁面文字色'), None)
        if not ink_check or ink_check.get('ok') is None:
            continue                      # 不適用/無從驗證的站不列入
        cur_basis = ink_check.get('original')      # verify 目前用的原站文字色
        passed = ink_check.get('ok') is True

        cap = f'captures/{slug}/computed.json'
        if not os.path.exists(cap):
            continue
        text_top, all_top = css_ink_candidates(f'captures/{slug}/styles.css')
        pick = text_top[0][0] if text_top else None

        rows.append({
            'slug': slug, 'passed': passed,
            'basis': cur_basis, 'pick': pick,
            'text_top': text_top[:3], 'all_top': all_top[:3],
        })

    print('驗證「CSS 內文類選擇器出現次數」能不能當文字色基準\n')
    print('回歸對象＝目前 verify 判定通過的站（它們的基準是既有共識）\n')

    agree = disagree = nodata = 0
    print(f"{'站':18} {'目前基準':10} {'CSS 推出':10} {'':3} 前三名（內文類選擇器）")
    for r in rows:
        b, p = norm(r['basis']), norm(r['pick'])
        if not r['pick']:
            mark, nodata = '?', nodata + 1
        elif b and p and b == p:
            mark, agree = '✓', agree + 1
        else:
            mark, disagree = '✗', disagree + 1
        tag = '' if r['passed'] else '  ← 目前失敗中'
        top = '  '.join(f'{c}×{n}' for c, n in r['text_top'])
        print(f"  {r['slug']:18} {str(r['basis']):10} {str(r['pick']):10} {mark}  {top}{tag}")

    print(f'\n  一致 {agree}、不一致 {disagree}、CSS 抓不到 {nodata}')
    print('\n判準採用門檻：在「目前通過」的站上必須全部一致 ——')
    print('只要弄壞任何一個已通過的站，就是拿別站的正確性換一站的修復。')


if __name__ == '__main__':
    main()
