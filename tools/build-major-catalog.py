"""把教育部专业目录（本科 PDF / 职教 DOCX）解析成 app 可直接使用的 JSON。"""
import json
import re
import sys
from pathlib import Path

from docx import Document
from pypdf import PdfReader

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / 'tools' / 'catalog-raw'
OUT = ROOT / 'src' / 'data'

major_code = re.compile(r'^(\d{6}[A-Z]{0,2})$')
category_code = re.compile(r'^(\d{4})$')
group_code = re.compile(r'^(\d{2})$')


def clean(text: str) -> str:
    return re.sub(r'\s+', ' ', (text or '')).strip()


def strip_note(name: str):
    note = ''
    m = re.search(r'[（(]\s*注[:：]\s*(.+?)[）)]', name)
    if m:
        note = m.group(1).strip()
        name = name[: m.start()].strip()
    return clean(name), note


def parse_benke(pdf_path: Path):
    reader = PdfReader(str(pdf_path))
    lines = []
    for page in reader.pages:
        text = page.extract_text() or ''
        lines.extend(text.splitlines())

    # PDF 里「02 / (空行) / 学科门类：经济学」会被拆开，先合并
    merged = []
    i = 0
    while i < len(lines):
        line = clean(lines[i]).replace(' ', '')
        if re.fullmatch(r'\d{2}', line):
            j = i + 1
            while j < len(lines) and not clean(lines[j]) and j - i <= 3:
                j += 1
            nxt = clean(lines[j]).replace(' ', '') if j < len(lines) else ''
            if nxt.startswith('学科门类'):
                merged.append(line + nxt)
                i = j + 1
                continue
        merged.append(line)
        i += 1

    disciplines = []
    discipline = None
    category = None
    for line in merged:
        if not line:
            continue
        m_disc = re.match(r'^(\d{2})学科门类[:：](.+)$', line)
        if m_disc:
            discipline = {'code': m_disc.group(1), 'name': m_disc.group(2), 'categories': []}
            disciplines.append(discipline)
            category = None
            continue
        m_major = re.match(r'^(\d{6}[A-Z]{0,2})(.+)$', line)
        if m_major and category:
            name, note = strip_note(m_major.group(2))
            if name:
                category['majors'].append({'code': m_major.group(1), 'name': name, 'note': note})
            continue
        m_cat = re.match(r'^(\d{4})(.+类)$', line)
        if m_cat and discipline:
            category = {'code': m_cat.group(1), 'name': m_cat.group(2), 'majors': []}
            discipline['categories'].append(category)
    return disciplines


def parse_vocational(docx_path: Path):
    doc = Document(str(docx_path))
    result = []
    for table in doc.tables:
        groups = []
        group = None
        category = None
        for row in table.rows:
            cells = [clean(c.text) for c in row.cells]
            if not any(cells):
                continue
            if cells[0] == cells[1] == cells[2] and cells[0]:
                text = cells[0].replace(' ', '')
                m_group = re.match(r'^(\d{2})(.+大类)$', text)
                if m_group:
                    group = {'code': m_group.group(1), 'name': m_group.group(2), 'categories': []}
                    groups.append(group)
                    category = None
                    continue
                m_cat = re.match(r'^(\d{4})(.+类)$', text)
                if m_cat and group:
                    category = {'code': m_cat.group(1), 'name': m_cat.group(2), 'majors': []}
                    group['categories'].append(category)
                continue
            if len(cells) >= 3 and re.fullmatch(r'\d{1,3}', cells[0]) and major_code.match(cells[1].replace(' ', '')):
                name, note = strip_note(cells[2])
                if category is not None and name:
                    category['majors'].append({'code': cells[1].replace(' ', ''), 'name': name, 'note': note})
        total = sum(len(c['majors']) for g in groups for c in g['categories'])
        result.append({'groups': groups, 'total': total})
    return result


def main():
    benke = parse_benke(RAW / 'benke-2025.pdf')
    benke_total = sum(len(c['majors']) for d in benke for c in d['categories'])
    print('本科 学科门类', len(benke), '专业', benke_total)

    voc = parse_vocational(RAW / 'zy1.docx')
    for i, item in enumerate(voc):
        print('职教表', i, '大类', len(item['groups']), '专业', item['total'])

    # 表 0 = 中职，表 1 = 高职专科，表 2 = 高职本科
    zhongzhi, zhuanke, zhiben = voc[0], voc[1], voc[2]

    payload = {
        'sources': [
            {'degree': '本科', 'title': '普通高等学校本科专业目录（2025年）', 'publisher': '教育部', 'date': '2025-04'},
            {'degree': '专科（高职）', 'title': '职业教育专业目录（2021年）· 高等职业教育专科专业', 'publisher': '教育部', 'date': '2021-03'},
            {'degree': '职业本科', 'title': '职业教育专业目录（2021年）· 高等职业教育本科专业', 'publisher': '教育部', 'date': '2021-03'},
        ],
        'benke': benke,
        'zhuanke': zhuanke['groups'],
        'zhiben': zhiben['groups'],
        'zhongzhi': zhongzhi['groups'],
    }
    OUT.mkdir(parents=True, exist_ok=True)
    target = OUT / 'major-catalog.json'
    target.write_text(json.dumps(payload, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print('written', target, target.stat().st_size, 'bytes')


if __name__ == '__main__':
    sys.exit(main())
