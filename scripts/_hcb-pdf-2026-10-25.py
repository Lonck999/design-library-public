from pypdf import PdfReader
r = PdfReader('~/AIAgent/design-library/bundles/hard-copy/assets/article.pdf')
t = '\n'.join(p.extract_text() for p in r.pages); tj = t.replace('\n', '')
print('pages', len(r.pages))
checks = {
    '外部連結網址 iso.org': '(https://api.example.com/standard/36631.html)' in tj,  # break-all 在網址中間斷行，抽字會跨行
    '協定相對補 https': '(https://api.example.com/~mgk25/lichtenberg-letter.html)' in t,
    'archive 補 https': '(https://api.example.com/details/normenlehre00pors)' in t,
    '內部連結不印 ./A4_paper': './A4_paper' not in t and 'A4_paper' not in t,
    'printfooter oldid': 'oldid=1375471349' in t and 'Retrieved from' in t,
    '摺疊內容有印': 'geometric mean' in t,
    '工具列不印': 'Automatic' not in t and 'Talk' not in t,
    'navbox 不印': 'Paper formats' not in t,
    'hatnote 不印': 'North American' not in t,
    'portal 不印': 'Contents portal' not in t,
    '頁尾不印': 'Creative Commons' not in t,
    'edit 不印': '[edit]' not in t and 'edit' not in t.split('References')[0][-200:],
    'nourl 不展開': 'mirror.example.net' not in t,
    '裸網址不重印(只出現一次)': t.replace('\n', '').count('papersizes.org/a-paper-sizes.htm') == 1,
}
for k, v in checks.items():
    print(('✅' if v else '🔴'), k)
print(sum(checks.values()), '/', len(checks))
