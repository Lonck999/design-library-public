#!/usr/bin/env python3
"""
_known_issues_tidy.py — 把 OPEN 區段裡已標 ✅ 的條目搬到 FIXED

為什麼需要（2026-09-09）：
今天一路往 OPEN 加條目、修完在內文標「✅ 當日修完」，但沒有搬走。
結果 OPEN 區段有 11 條，其中 10 條其實已經修完 ——
**打開文件的人會以為還有 11 件事待辦**。

⚠ 這支只搬動，不改寫任何條目內容。
  搬完會逐字比對：所有條目的內文必須完全保留。
"""
import re
import sys
import pathlib
import hashlib

P = pathlib.Path('KNOWN-ISSUES.md')


def split_sections(text):
    """切成 [(標題行, 內容), ...]，內容含該標題以下到下一個 ## 之前。"""
    marks = [m.start() for m in re.finditer(r'^## ', text, re.M)]
    parts = []
    head = text[:marks[0]] if marks else text
    for i, pos in enumerate(marks):
        end = marks[i + 1] if i + 1 < len(marks) else len(text)
        parts.append(text[pos:end])
    return head, parts


def split_items(section):
    """把一個 ## 區段切成 [區段前言, 條目1, 條目2, ...]"""
    marks = [m.start() for m in re.finditer(r'^### ', section, re.M)]
    if not marks:
        return section, []
    pre = section[:marks[0]]
    items = []
    for i, pos in enumerate(marks):
        end = marks[i + 1] if i + 1 < len(marks) else len(section)
        items.append(section[pos:end])
    return pre, items


def item_id(item):
    """條目指紋：用內容雜湊，確保搬動後一字未改。"""
    return hashlib.sha256(item.strip().encode()).hexdigest()[:12]


def main():
    text = P.read_text(encoding='utf-8')
    head, sections = split_sections(text)

    open_i = fixed_i = None
    for i, s in enumerate(sections):
        title = s.split('\n', 1)[0]
        if title.startswith('## 🔴 OPEN'):
            open_i = i
        elif title.startswith('## 🟢 FIXED'):
            fixed_i = i
    if open_i is None or fixed_i is None:
        sys.exit('找不到 OPEN 或 FIXED 區段')

    open_pre, open_items = split_items(sections[open_i])
    fixed_pre, fixed_items = split_items(sections[fixed_i])

    before_ids = {item_id(x) for x in open_items + fixed_items}

    keep, move = [], []
    for it in open_items:
        title = it.split('\n', 1)[0]
        # 「已完成的預防」是別條的子節，不是獨立議題；靠標題長度與內容判斷
        done = '✅' in it
        (move if done else keep).append(it)

    print(f'OPEN 現有 {len(open_items)} 條 → 留下 {len(keep)}、搬走 {len(move)}\n')
    print('搬到 FIXED：')
    for it in move:
        print('  ·', it.split('\n', 1)[0][:66])
    print('\n留在 OPEN：')
    for it in keep:
        print('  ·', it.split('\n', 1)[0][:66])

    if '--apply' not in sys.argv:
        print('\n（乾跑，未寫檔。要實際搬動請加 --apply）')
        return

    new_open = sections[open_i].split('\n', 1)[0] + '\n' + open_pre.split('\n', 1)[1] + ''.join(keep)
    # 搬過去的條目放在 FIXED 最前面（新的在上），保留原本的區段前言
    new_fixed = sections[fixed_i].split('\n', 1)[0] + '\n' + fixed_pre.split('\n', 1)[1] + ''.join(move) + ''.join(fixed_items)

    sections[open_i] = new_open
    sections[fixed_i] = new_fixed
    out = head + ''.join(sections)
    P.write_text(out, encoding='utf-8')

    # 🔴 驗證：所有條目必須一字不差地存在
    text2 = P.read_text(encoding='utf-8')
    _, secs2 = split_sections(text2)
    ids2 = set()
    for s in secs2:
        _, items = split_items(s)
        ids2 |= {item_id(x) for x in items}
    missing = before_ids - ids2
    print(f'\n驗證：搬動前 {len(before_ids)} 條指紋，搬動後找到 {len(before_ids & ids2)} 條')
    if missing:
        sys.exit(f'🔴 有 {len(missing)} 條內容遺失或被改動！')
    print('✓ 所有條目內容完整保留（sha256 逐條比對）')


if __name__ == '__main__':
    main()
