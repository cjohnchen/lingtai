#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Build assets/web/data/knowledge.js from the 七政四余 study archive (read-only).

Usage: python3 tools/build_knowledge_db.py /data/qizheng app/src/main/assets/web/data/knowledge.js
"""
import sys, os, re, json, subprocess, tempfile
from pathlib import Path

CN = {'一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '八': 8}
CN_LIST = ['一', '二', '三', '四', '五', '六', '七', '八']


def clean_md(s):
    return s.replace('\r\n', '\n').replace('\r', '\n').strip() + '\n'


def clean_plain(s):
    s = s.replace('\r\n', '\n').replace('\r', '\n').replace('\x0c', '\n\n')
    lines = []
    blank = 0
    for ln in s.split('\n'):
        ln = ln.replace('\u3000', ' ').rstrip()
        ln = ln.strip() if (len(ln.strip()) < 90 and re.match(r'^\s+', ln)) else ln
        if not ln.strip():
            blank += 1
            if blank <= 1:
                lines.append('')
        else:
            blank = 0
            lines.append(ln)
    return '\n'.join(lines).strip() + '\n'


def extract_text(p: Path):
    suf = p.suffix.lower()
    note = ''
    if suf == '.txt':
        try:
            raw = p.read_bytes()
            for enc in ('utf-8-sig', 'utf-8', 'gb18030', 'utf-16'):
                try:
                    t = raw.decode(enc)
                    break
                except Exception:
                    t = ''
            if not t:
                t = raw.decode('utf-8', errors='ignore')
            return clean_plain(t), note
        except Exception as e:
            return '', '读取失败：' + str(e)
    if suf == '.pdf':
        tmp = tempfile.NamedTemporaryFile(suffix='.txt', delete=False)
        tmp.close()
        try:
            subprocess.run(['pdftotext', '-enc', 'UTF-8', str(p), tmp.name],
                           check=False, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
            t = Path(tmp.name).read_text(errors='ignore')
        finally:
            try:
                os.unlink(tmp.name)
            except Exception:
                pass
        if len(t.strip()) < 500:
            note = '扫描影印版，无完整文字层；可检索文字极少，研读请参考对应学习笔记。'
            return clean_plain(t) if len(t.strip()) > 80 else '', note
        if len(t.strip()) < 6000:
            note = '扫描件仅少量可提取文字，内容以学习笔记为准。'
        return clean_plain(t), note
    if suf == '.docx':
        try:
            import docx
            d = docx.Document(str(p))
            parts = []
            for par in d.paragraphs:
                if par.text.strip():
                    parts.append(par.text)
            for tb in d.tables:
                for row in tb.rows:
                    parts.append('\t'.join(c.text.strip() for c in row.cells))
            return clean_plain('\n'.join(parts)), note
        except Exception as e:
            return '', '读取失败：' + str(e)
    return '', '不支持的格式'


def parse_outline(path: Path):
    text = clean_md(path.read_text(encoding='utf-8'))
    lines = text.split('\n')
    parts = []
    cur = None
    in_outline = False
    extras = []
    # extras by '## ' sections
    sec_title = None
    sec_buf = []
    def flush_extra():
        if sec_title:
            body = '\n'.join(sec_buf).strip()
            if body and '课程大纲' not in sec_title:
                extras.append({'title': sec_title, 'text': body})
    for ln in lines:
        if ln.startswith('## '):
            flush_extra()
            sec_title = ln[3:].strip()
            sec_buf = []
            if '课程大纲' in sec_title:
                in_outline = True
            else:
                in_outline = False
            continue
        if in_outline:
            m = re.match(r'^### 第([一二三四五六七八])部分：(.+?)(?:（(.+?)）)?\s*$', ln)
            if m:
                cur = {'id': CN[m.group(1)], 'no': m.group(1), 'name': m.group(2).strip(),
                       'subtitle': (m.group(3) or '').strip(), 'items': []}
                parts.append(cur)
                continue
            m = re.match(r'^(\d+)\.\s+(.+?)\s*$', ln)
            if m and cur is not None:
                seq = int(m.group(1))
                cur['items'].append({
                    'id': '%02d-%d' % (cur['id'], seq), 'part': cur['id'], 'seq': seq,
                    'title': m.group(2).strip()
                })
        if sec_title is not None:
            sec_buf.append(ln)
    flush_extra()
    return parts, extras, text


def parse_readme(path: Path, parts):
    text = clean_md(path.read_text(encoding='utf-8'))
    lines = text.split('\n')
    coverage = {}
    for ln in lines:
        m = re.match(r'^\|\s*(\d+)\s*\|\s*(\d{2})-(\d)\s+(.+?)\s*\|\s*([●○✗])\s*\|\s*(.+?)\s*\|\s*$', ln)
        if m:
            pid = '%s-%s' % (m.group(2), m.group(3))
            coverage[pid] = {'status': m.group(5), 'coverageTitle': m.group(4).strip(),
                             'evidence': m.group(6).strip()}
    # materials table
    materials = []
    in_mat = False
    for ln in lines:
        if ln.startswith('## 二、'):
            in_mat = True
            continue
        if in_mat and ln.startswith('## '):
            break
        if in_mat and ln.startswith('|'):
            cells = [c.strip() for c in ln.strip().strip('|').split('|')]
            if len(cells) >= 6 and re.match(r'^\d+$', cells[0]):
                materials.append({
                    'no': int(cells[0]),
                    'name': cells[1].replace('**', ''),
                    'source': cells[2],
                    'category': cells[3].replace('`', ''),
                    'notePath': cells[4].replace('`', ''),
                    'summary': cells[5].replace('**', '')
                })
    # glossary section
    gloss = []
    in_gl = False
    grp = None
    gbuf = []
    def flush_group():
        nonlocal grp, gbuf
        if grp:
            body = '\n'.join(gbuf).strip()
            terms = []
            for row in body.split('\n'):
                if not row.strip().startswith('|'):
                    continue
                cells = [c.strip() for c in row.strip().strip('|').split('|')]
                if not cells or all(re.match(r'^:?-{2,}:?$', c) for c in cells if c):
                    continue
                if any(c in ('化曜', '法', '术语', '项目', '#') for c in cells):
                    continue
                if len(cells) == 2:
                    terms.append({'term': cells[0].replace('**', ''), 'def': cells[1].replace('**', '')})
                elif len(cells) == 4:
                    terms.append({'term': cells[0].replace('**', ''), 'def': cells[1].replace('**', '')})
                    terms.append({'term': cells[2].replace('**', ''), 'def': cells[3].replace('**', '')})
            gloss.append({'group': grp, 'text': body, 'terms': terms})
        grp = None
        gbuf = []
    for ln in lines:
        if ln.startswith('## 四、核心术语速查'):
            in_gl = True
            continue
        if in_gl and ln.startswith('## '):
            break
        if not in_gl:
            continue
        m = re.match(r'^###\s+(.+?)\s*$', ln)
        if m:
            flush_group()
            grp = m.group(1)
            gbuf = []
        elif grp:
            gbuf.append(ln)
    flush_group()
    # attach coverage to items
    for p in parts:
        for it in p['items']:
            cv = coverage.get(it['id'], {})
            it['status'] = cv.get('status', '')
            it['coverageTitle'] = cv.get('coverageTitle', '')
            it['evidence'] = cv.get('evidence', '')
    return coverage, materials, gloss, text


def split_detail(body):
    """Split a detail section body into intro + ### subsections."""
    subs = []
    lines = body.split('\n')
    intro = []
    cur = None
    buf = []
    for ln in lines:
        m = re.match(r'^###\s+(.+?)\s*$', ln)
        if m:
            if cur is not None:
                cur['text'] = '\n'.join(buf).strip() + '\n'
            else:
                intro = buf
            cur = {'heading': m.group(1).strip(), 'text': ''}
            subs.append(cur)
            buf = []
        else:
            buf.append(ln)
    if cur is not None:
        cur['text'] = '\n'.join(buf).strip() + '\n'
    else:
        intro = buf
    return '\n'.join(intro).strip(), [s for s in subs if s['text'] or s['heading']]


def parse_note_links(text, parts_by_id, items_by_id):
    ids = set()
    for m in re.finditer(r'(?<!\d)(\d{2})[-–—](\d)(?!\d)', text):
        pid = '%s-%s' % (m.group(1), m.group(2))
        if pid in items_by_id:
            ids.add(pid)
    for m in re.finditer(r'([一二三四五六七八])[·.．](\d)', text):
        pid = '%02d-%s' % (CN[m.group(1)], m.group(2))
        if pid in items_by_id:
            ids.add(pid)
    # header clause analysis
    head = []
    for ln in text.split('\n'):
        if ln.startswith('>'):
            head.append(ln)
        elif head:
            break
    h = '\n'.join(head)
    if h:
        # range e.g. 第二至第八部分
        for m in re.finditer(r'第([一二三四五六七八])至第?([一二三四五六七八])部分', h):
            a, b = CN[m.group(1)], CN[m.group(2)]
            for pi in range(min(a, b), max(a, b) + 1):
                for it in parts_by_id[pi]['items']:
                    ids.add(it['id'])
        for m in re.finditer(r'第([一二三四五六七八])部分([^；;。]*)', h):
            pi = CN[m.group(1)]
            seg = m.group(2)
            items = parts_by_id[pi]['items']
            if '全' in seg or '皆' in seg or '全部' in seg:
                for it in items:
                    ids.add(it['id'])
            for mm in re.finditer(r'(?<![\d.])([1-9])(?![\d.%])', seg):
                seq = int(mm.group(1))
                pid = '%02d-%d' % (pi, seq)
                if pid in items_by_id:
                    ids.add(pid)
    return sorted(ids)


def main():
    src = Path(sys.argv[1] if len(sys.argv) > 1 else '/data/qizheng')
    out = Path(sys.argv[2] if len(sys.argv) > 2 else 'app/src/main/assets/web/data/knowledge.js')

    parts, extras, outline_text = parse_outline(src / '00_课程纲要.md')
    parts_by_id = {p['id']: p for p in parts}
    items_by_id = {}
    for p in parts:
        for it in p['items']:
            items_by_id[it['id']] = it
    coverage, materials, glossary, readme_text = parse_readme(src / 'README.md', parts)

    docs = []

    def add_doc(d):
        docs.append(d)
        return d

    add_doc({'id': 'doc-outline', 'type': '纲要', 'part': 0, 'title': '课程纲要（八部分 · 47 条）',
             'path': '00_课程纲要.md', 'chars': len(outline_text), 'content': outline_text})
    add_doc({'id': 'doc-readme', 'type': '总索引', 'part': 0, 'title': '七政四余学习资料库 · 总索引',
             'path': 'README.md', 'chars': len(readme_text), 'content': readme_text})

    part_dirs = sorted([d for d in src.iterdir() if d.is_dir() and re.match(r'^\d{2}_', d.name)])
    for d in part_dirs:
        pid = int(d.name[:2])
        # detail doc
        for f in sorted(d.glob('00_*_纲目详解.md')):
            text = clean_md(f.read_text(encoding='utf-8'))
            title = text.split('\n', 1)[0].lstrip('# ').strip()
            rel = f.relative_to(src).as_posix()
            docid = 'detail-%02d' % pid
            source_line = ''
            for ln in text.split('\n'):
                if ln.startswith('> 依据材料'):
                    source_line = ln.lstrip('> ').strip()
                    break
            blocks = re.split(r'^##\s+(.+?)\s*$', text, flags=re.M)
            # blocks: pre, h1, body1, h2, body2...
            part_obj = parts_by_id.get(pid)
            if part_obj is not None:
                part_obj['detailDoc'] = docid
                part_obj['detailTitle'] = title
                part_obj['sourceLine'] = source_line
            for i in range(1, len(blocks), 2):
                hd = blocks[i].strip()
                body = blocks[i + 1] if i + 1 < len(blocks) else ''
                m = re.match(r'^(\d+)\.\s*(.+)$', hd)
                if not m:
                    continue
                seq = int(m.group(1))
                pid2 = '%02d-%d' % (pid, seq)
                if pid2 not in items_by_id:
                    continue
                intro, subs = split_detail(body)
                items_by_id[pid2]['detail'] = {
                    'heading': hd, 'intro': intro.strip(),
                    'subs': subs, 'docId': docid
                }
            add_doc({'id': docid, 'type': '纲目详解', 'part': pid, 'title': title,
                     'path': rel, 'chars': len(text), 'content': text})
        # notes
        for f in sorted(d.glob('*_学习笔记.md')):
            if f.name.startswith('00_'):
                continue
            text = clean_md(f.read_text(encoding='utf-8'))
            title = text.split('\n', 1)[0].lstrip('# ').strip()
            rel = f.relative_to(src).as_posix()
            docid = 'note-%02d-%s' % (pid, f.name[:2])
            links = parse_note_links(text, parts_by_id, items_by_id)
            add_doc({'id': docid, 'type': '学习笔记', 'part': pid, 'title': title,
                     'path': rel, 'chars': len(text), 'content': text,
                     'itemLinks': links})
        # raw materials
        rawdir = d / '原始材料'
        if rawdir.is_dir():
            for f in sorted(rawdir.iterdir()):
                if not f.is_file():
                    continue
                txt, note = extract_text(f)
                rel = f.relative_to(src).as_posix()
                docid = 'raw-%02d-%s' % (pid, re.sub(r'[^0-9A-Za-z\u4e00-\u9fff]+', '-', f.stem)[:24])
                title = f.stem
                add_doc({'id': docid, 'type': '原文', 'part': pid, 'title': title,
                         'path': rel, 'chars': len(txt), 'content': txt,
                         'note': note, 'ext': f.suffix.lower().lstrip('.')})

    # de-duplicate doc ids
    seen = {}
    for d in docs:
        i = 1
        base = d['id']
        while d['id'] in seen:
            i += 1
            d['id'] = '%s-%d' % (base, i)
        seen[d['id']] = True

    meta = {
        'title': '七政四余知识库',
        'source': '七政四余「四派混合」学习资料归档',
        'generated': '2026-12-17',
        'parts': len(parts),
        'items': sum(len(p['items']) for p in parts),
        'docs': len(docs),
        'chars': sum(len(d.get('content', '')) for d in docs),
        'note': '离线内嵌知识库：按《课程纲要》八部分 47 条细目组织，含纲目详解、学习笔记与原典原文。'
    }

    payload = {
        'meta': meta, 'parts': parts, 'docs': docs,
        'glossary': glossary, 'materials': materials, 'extras': extras
    }
    out.parent.mkdir(parents=True, exist_ok=True)
    js = '/* 自动生成：tools/build_knowledge_db.py —— 七政四余知识库（离线内嵌） */\n'
    js += 'window.KNOWLEDGE_DB = ' + json.dumps(payload, ensure_ascii=False, separators=(',', ':')) + ';\n'
    out.write_text(js, encoding='utf-8')
    print('wrote', out, len(js), 'bytes;', meta)
    print('docs:', [(d['id'], d['type'], d['chars']) for d in docs])


if __name__ == '__main__':
    main()
