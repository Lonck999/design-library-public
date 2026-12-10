"""驗證 woff2 subset 真的帶 OpenType 特性（本 bundle 的整個前提）。

🔴 為什麼要驗：Google Fonts 的 subset 可能把 GSUB feature 拿掉。
若 onum/smcp/tnum 不在，CSS 寫了 font-variant-numeric: oldstyle-nums
也**完全不會有視覺變化，而且不會報錯** —— 那是靜默失效。

🔴 2026-09-20 修正（注入測試抓到的真缺陷）：
   原本這支腳本把同一家族的多個檔案**取聯集**再判定。
   實測踩到：把 Roman（正文用）換成缺 onum 的 Google 版本，
   Italic 仍是上游完整版 —— 聯集顯示 onum ✓，**整個注入測試被吃掉**。
   正文用的是 Roman，它壞了就是壞了，別的檔案有不能補。
   → 改成**逐檔判定**，任一檔缺關鍵特性就 exit 1。

用法：
    verify-otf-features.py [字型根目錄]
exit 0 = 全部必要特性都在；exit 1 = 有缺（或讀不到檔）
"""
import sys, glob, os
from fontTools.ttLib import TTFont

ALL_FEATURES = {
    'onum': 'oldstyle-nums（舊體數字，字高參差）',
    'lnum': 'lining-nums（等高數字）',
    'tnum': 'tabular-nums（等寬數字，表格對齊）',
    'pnum': 'proportional-nums',
    'smcp': 'small-caps（小型大寫）',
    'c2sc': 'caps-to-small-caps',
    'ss01': 'stylistic set 01',
    'ss02': 'stylistic set 02',
    'ss03': 'stylistic set 03',
    'liga': 'standard ligatures',
    'dlig': 'discretionary ligatures',
    'kern': 'kerning',
    'frac': 'fractions',
}

# 🔴 每個檔案「必須」有的特性 —— 缺了就是 bundle 的前提垮掉。
#
# ⚠️ 判準依角色而非家族名：正文字型扛識別度，要求最嚴；
#    等寬字型本來就沒有 tnum/smcp（每個字同寬，小型大寫也不合適），
#    要求它有等於製造假失敗。
#
# ⚠️ 用檔名子字串比對而非 @font-face 的家族名 —— 家族名可以隨便改，
#    檔名對應的是真的那個檔。
#
# 🔴 斜體要另外放寬（2026-09-20 實查）：**上游原版的斜體本來就沒有
#    smcp / c2sc**。查了 Adobe 兩套的原檔都確認：
#      SourceSerif4Variable-Italic  smcp=False c2sc=False onum=True
#      SourceSans3VF-Italic         smcp=False c2sc=False onum=True
#    這不是 subset 弄掉的，是字型設計的慣例 ——
#    斜體小型大寫在傳統排版裡幾乎不存在（要強調就用斜體本身）。
#    ⚠️ 要求斜體有 smcp 會製造一個**永遠無法修好的假失敗**，
#       而假失敗會訓練人忽略這支腳本的輸出。
REQUIRED = [
    # (檔名關鍵字, 必要特性, 說明)
    ('SourceSerif4', {'onum', 'lnum', 'tnum', 'pnum', 'smcp', 'c2sc'},
     '正文字型 —— 扛起整個 bundle 的識別度，六個特性缺一不可'),
    ('SourceSans3', {'onum', 'smcp', 'c2sc'},
     'UI 字型 —— 小型大寫用於表頭與導覽；上游本來就沒有 lnum/tnum'),
    ('IBMPlexMono', set(),
     '等寬字型 —— 上游就沒有 tnum/smcp/kern/liga，等寬字本來每字同寬'),
]

# 斜體不要求的特性（上游原版就沒有，非 subset 造成）
ITALIC_EXEMPT = {'smcp', 'c2sc'}


def features_of(path):
    """回傳 (feature tag 集合, 可變軸清單)"""
    f = TTFont(path, fontNumber=0, lazy=True)
    out = set()
    for tag in ('GSUB', 'GPOS'):
        if tag in f:
            t = f[tag].table
            if t and t.FeatureList:
                for fr in t.FeatureList.FeatureRecord:
                    out.add(fr.FeatureTag)
    axes = [(a.axisTag, a.minValue, a.maxValue) for a in f['fvar'].axes] if 'fvar' in f else []
    f.close()
    return out, axes


def required_for(filename):
    """回傳 (必要特性集合, 說明)。斜體自動豁免 ITALIC_EXEMPT。"""
    for key, req, why in REQUIRED:
        if key.lower() in filename.lower():
            is_italic = 'italic' in filename.lower()
            if is_italic:
                return req - ITALIC_EXEMPT, why + '（斜體：上游原版就沒有 smcp/c2sc，不要求）'
            return req, why
    return set(), '（未在 REQUIRED 表中，只報告不判定）'


def main():
    base = sys.argv[1] if len(sys.argv) > 1 else 'bundles/typeset-flow/assets/fonts'
    if not os.path.isdir(base):
        print(f'✗ 找不到目錄: {base}')
        return 1

    files = sorted(glob.glob(os.path.join(base, '**', '*.woff2'), recursive=True))
    if not files:
        print(f'✗ {base} 底下沒有任何 .woff2 —— 無從驗證')
        return 1

    failures = []
    print(f'逐檔驗證 {len(files)} 個字型檔（🔴 不取聯集，一個檔壞了別的檔不能補）')

    for path in files:
        name = os.path.basename(path)
        rel = os.path.relpath(path, base)
        try:
            feats, axes = features_of(path)
        except Exception as e:
            print(f'\n  ✗ {rel} —— 讀不到: {e}')
            failures.append((rel, 'unreadable'))
            continue

        req, why = required_for(name)
        missing = req - feats

        mark = '✗' if missing else '✓'
        print(f'\n  {mark} {rel}')
        print(f'      {why}')
        if axes:
            print('      可變軸: ' + ', '.join(f'{t} {lo:g}..{hi:g}' for t, lo, hi in axes))
        else:
            print('      可變軸: 無（靜態字型）')

        have = sorted(t for t in ALL_FEATURES if t in feats)
        lack = sorted(t for t in ALL_FEATURES if t not in feats)
        print('      有  : ' + (', '.join(have) or '（無）'))
        print('      沒有: ' + (', '.join(lack) or '（無）'))

        if missing:
            print(f'      🔴 缺少必要特性: {", ".join(sorted(missing))}')
            print('         → CSS 宣告會完全無效，且不會報錯（靜默失效）')
            failures.append((rel, ','.join(sorted(missing))))

    print('\n' + '=' * 60)
    if failures:
        print(f'✗ {len(failures)} 個檔案缺少必要的 OpenType 特性：')
        for rel, miss in failures:
            print(f'    {rel}: {miss}')
        print('\n🔴 這正是本 bundle 最該防的靜默失效。')
        print('   修法：抓 Adobe/IBM 上游原版，用 scripts/_subset-typeset-fonts.sh')
        print('        重做 subset（它會明確傳 --layout-features 保留特性）。')
        return 1

    print(f'✓ {len(files)} 個檔案的必要 OpenType 特性全部都在')
    return 0


if __name__ == '__main__':
    sys.exit(main())
