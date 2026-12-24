import sys, re, json
from pypdf import PdfReader

path = sys.argv[1]
reader = PdfReader(path)
out = []
for i, page in enumerate(reader.pages):
    text = page.extract_text() or ''
    out.append(f'===== PAGE {i+1} =====\n{text}')
print(f'pages={len(reader.pages)}')
open('tools/catalog-raw/benke-2025.txt', 'w', encoding='utf-8').write('\n'.join(out))
print('written')
