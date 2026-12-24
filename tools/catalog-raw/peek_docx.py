import sys
from docx import Document

for path in sys.argv[1:]:
    doc = Document(path)
    print('=====', path, 'paras', len(doc.paragraphs), 'tables', len(doc.tables))
    for t in doc.tables[:1]:
        print('table rows', len(t.rows), 'cols', len(t.columns))
        for r in t.rows[:8]:
            print(' | '.join(c.text.strip() for c in r.cells))
    for p in doc.paragraphs[:6]:
        if p.text.strip():
            print('P:', p.text.strip()[:80])
