#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Build assets/web/data/knowledge.js from the 七政四余 study archive (read-only).

Usage: python3 tools/build_knowledge_db.py /data/qizheng app/src/main/assets/web/data/knowledge.js
"""
import sys, os, re, json, subprocess, tempfile, difflib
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
            t = '\n'.join(parts)
            # python-docx 会漏掉文本框/表格布局中的内容；文本过短时退回直接解析 word/document.xml
            xml_t = ''
            try:
                import zipfile, html
                import xml.etree.ElementTree as ET
                with zipfile.ZipFile(str(p)) as z:
                    raw = z.read('word/document.xml')
                root = ET.fromstring(raw)
                W = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'
                paras = []
                for par in root.iter(W + 'p'):
                    if any(sub.tag == W + 'p' for sub in par.iter(W + 'p') if sub is not par):
                        continue
                    buf = []
                    for node in par.iter():
                        if node.tag == W + 't' and node.text:
                            buf.append(node.text)
                        elif node.tag == W + 'tab':
                            buf.append('\t')
                        elif node.tag == W + 'br':
                            buf.append('\n')
                    s = html.unescape(''.join(buf)).strip()
                    if s:
                        paras.append(s)
                xml_t = '\n'.join(paras)
            except Exception:
                xml_t = ''
            if len(xml_t.strip()) > len(t.strip()) * 1.5:
                t = xml_t
            return clean_plain(t), note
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


def clean_pdf_block(seg):
    """Join PDF-extracted prose, dropping page furniture but keeping 夹注/【按】."""
    seg = seg.replace('\x0c', '\n')
    lines = []
    for ln in seg.split('\n'):
        ln = ln.strip()
        if not ln:
            continue
        if re.match(r'^images/', ln):
            continue
        if re.match(r'^\d{2,3}$', ln):
            continue
        if re.match(r'^张果星宗', ln):
            continue
        lines.append(ln)
    text = ''.join(lines)
    text = re.sub(r'\s+', '', text)
    text = text.replace('【按】', '\n\n【按】')
    return text.strip()


def parse_zheng_volume(text):
    """Extract 陆位序, 40 郑氏星案 and 杜氏星案 from 《张果星宗》卷十."""
    lead = re.search(r'张果星宗卷之十\s*\n\s*郑氏星案\s*\n\s*命之理微', text)
    if not lead:
        return None
    start = text.find('命之理微', lead.start())
    end = text.find('杜氏星案', start)
    if start < 0 or end < 0:
        return None
    body = text[start:end]
    gz = '[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]'
    heads = list(re.finditer(
        r'(?m)^(\d{2})\s+([^\n：]+)：(' + gz + '/' + gz + '/' + gz + '/' + gz + r')\s*$', body))
    if len(heads) != 40:
        print('warning: expected 40 Zheng cases, got', len(heads))
        return None
    intro = clean_pdf_block(body[:heads[0].start()])
    cases = []
    for i, m in enumerate(heads):
        seg_end = heads[i + 1].start() if i + 1 < len(heads) else len(body)
        cases.append({
            'no': m.group(1), 'category': m.group(2).strip(),
            'pillars': m.group(3).strip(),
            'text': clean_pdf_block(body[m.end():seg_end]),
        })
    du = clean_pdf_block(text[end:])
    return intro, cases, du


CN_DIGIT = {'零': 0, '一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9}


def cn_num(s):
    if '十' in s:
        a, b = s.split('十', 1)
        return (CN_DIGIT.get(a, 1) if a else 1) * 10 + (CN_DIGIT.get(b, 0) if b else 0)
    return CN_DIGIT.get(s, 0)


def clean_note_block(s):
    """Merge PDF line breaks into paragraphs; keep blank-line paragraph breaks."""
    paras = []
    cur = []
    for raw in s.split('\n'):
        x = raw.strip()
        if not x:
            if cur:
                paras.append(''.join(cur))
                cur = []
            continue
        cur.append(x)
    if cur:
        paras.append(''.join(cur))
    out = []
    for para in paras:
        t = re.sub(r'[ \t]+', ' ', para).strip()
        t = re.sub(r'(?<=[\u4e00-\u9fff，。；：、！？「」『』（）《》〈〉—…·])\s+'
                   r'|\s+(?=[\u4e00-\u9fff，。；：、！？「」『』（）《》〈〉—…·])', '', t)
        if t:
            out.append(t)
    return '\n\n'.join(out)


def parse_zheng_notes(notes_path: Path, orig_cases):
    """Parse 《郑氏星案-李光浦&九紫辰注释》 into 40 annotated cases."""
    if not notes_path.is_file():
        print('warning: 缺少注释本源文件', notes_path)
        return None
    raw = (notes_path.read_text(encoding='utf-8')
           .replace('\r\n', '\n').replace('\r', '\n').replace('\x0c', '\n'))
    lines = []
    for ln in raw.split('\n'):
        s = ln.strip()
        if not s:
            lines.append('')
            continue
        if '.png' in s or re.match(r'^\d{4}-\d{1,2}-\d{1,2}\s+\d{1,2}:\d{2}$', s):
            continue
        if re.match(r'^郑氏星案新诠(?:——李光浦)?$', s):
            continue
        if re.match(r'^\?+$', s) or re.match(r'^\d{1,3}$', s):
            continue
        lines.append(s)
    joined = '\n'.join(lines)

    titles = []
    m1 = re.search(r'(?m)^星案一$', joined)
    if not m1:
        print('warning: 注释本未找到星案一')
        return None
    titles.append({'no': '01', 'start': m1.start(), 'end': m1.end(),
                   'category': orig_cases[0]['category'] if orig_cases else '三品命'})
    for m in re.finditer(r'案([一二三四五六七八九十]+)\s*[:：]\s*([^\n]+)', joined):
        n = cn_num(m.group(1))
        if 2 <= n <= 40 and m.start() > m1.start():
            titles.append({'no': '%02d' % n, 'start': m.start(), 'end': m.end(),
                           'category': m.group(2).strip()})
    titles.sort(key=lambda x: x['start'])
    seen, uniq = set(), []
    for t in titles:
        if t['no'] in seen:
            continue
        seen.add(t['no'])
        uniq.append(t)
    if len(uniq) != 40:
        print('warning: 注释本解析案件数', len(uniq))
        return None

    orig_by_no = {c['no']: c for c in orig_cases}
    gz = '[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]'
    marker_re = re.compile(
        r'九紫注\s*[：:]?|李光浦\s*新诠\s*[：:]?|李光浦\s*[：:]|双鱼戏水(?:案)?\s*[：:]?')

    def marker_kind(s):
        if s.startswith('九紫'):
            return '九紫注'
        if s.startswith('双鱼'):
            return '双鱼戏水'
        if '新诠' in s:
            return '李光浦新诠'
        return '李光浦'

    cases = []
    intro = clean_note_block(joined[:uniq[0]['start']])
    if intro.startswith('郑氏星案引'):
        intro = intro[len('郑氏星案引'):].strip()
    for i, t in enumerate(uniq):
        end = uniq[i + 1]['start'] if i + 1 < len(uniq) else len(joined)
        seg = joined[t['end']:end]
        mg = re.search(gz + r'\s+' + gz + r'\s+' + gz + r'\s+' + gz + r'\s*(男命|女命)', seg[:2000])
        if not mg:
            print('warning: 注释本案', t['no'], '未找到四柱')
            continue
        gender = mg.group(1)
        pillars = mg.group(0)[:-2].split()
        xi = seg.find('所喜星格', mg.end())
        ji = seg.find('所忌星格', max(mg.end(), xi))
        if xi < 0 or ji < 0:
            print('warning: 注释本案', t['no'], '未找到所喜/所忌星格')
            continue
        target = orig_by_no.get(t['no'], {}).get('text', '')[:90]
        starts = [0] + [m.end() for m in re.finditer(r'\n', seg)]
        best_ratio, best_off = -1.0, None
        for off in starts:
            if off <= ji + 4:
                continue
            ch = re.sub(r'\s+', '', seg[off:off + 220])
            if not ch or not target:
                continue
            r = difflib.SequenceMatcher(None, target, ch[:len(target)]).ratio()
            if r > best_ratio + 1e-9 or (abs(r - best_ratio) < 1e-9 and off > (best_off or 0)):
                best_ratio, best_off = r, off
        if best_off is None:
            print('warning: 注释本案', t['no'], '原文定位失败')
            continue
        like_raw = re.sub(r'^[\s:：]+', '', seg[xi + len('所喜星格'):ji])
        avoid_raw = re.sub(r'^[\s:：]+', '', seg[ji + len('所忌星格'):best_off])
        like_txt = re.sub(r'\s+', '', like_raw)
        avoid_txt = re.sub(r'\s+', '', avoid_raw)
        if len(like_txt) % 4 or len(avoid_txt) % 4:
            print('warning: 注释本案', t['no'], '星格切分异常', len(like_txt), len(avoid_txt))
        xi_stars = [like_txt[k:k + 4] for k in range(0, len(like_txt), 4) if like_txt[k:k + 4]]
        ji_stars = [avoid_txt[k:k + 4] for k in range(0, len(avoid_txt), 4) if avoid_txt[k:k + 4]]
        rest = seg[best_off:]
        evs = list(marker_re.finditer(rest))
        first = evs[0].start() if evs else len(rest)
        original = clean_note_block(rest[:first])
        blocks = []
        for k, ev in enumerate(evs):
            e2 = evs[k + 1].start() if k + 1 < len(evs) else len(rest)
            txt = clean_note_block(rest[ev.end():e2])
            if txt:
                blocks.append({'kind': marker_kind(ev.group(0)), 'text': txt})
        cases.append({
            'no': t['no'], 'category': t['category'],
            'pillars': '/'.join(pillars), 'gender': gender,
            'xiStars': xi_stars, 'jiStars': ji_stars,
            'original': original, 'blocks': blocks,
            'matchRatio': round(best_ratio, 3),
        })
    return {'intro': intro, 'cases': cases}


def render_note_sections(blocks):
    parts = []
    i = 0
    while i < len(blocks):
        kind = blocks[i]['kind']
        texts = [blocks[i]['text']]
        j = i + 1
        while j < len(blocks) and blocks[j]['kind'] == kind:
            texts.append(blocks[j]['text'])
            j += 1
        parts.append('### ' + kind + '\n' + '\n\n'.join(texts))
        i = j
    return '\n\n'.join(parts)


def build_zheng_notes_docs(parsed_notes):
    """Build docs for the annotated edition + index."""
    if not parsed_notes:
        return []
    docs = []
    rows = []
    kind_counter = {}
    for c in parsed_notes['cases']:
        no = c['no']
        for b in c['blocks']:
            kind_counter[b['kind']] = kind_counter.get(b['kind'], 0) + 1
        kinds = []
        for b in c['blocks']:
            if b['kind'] not in kinds:
                kinds.append(b['kind'])
        content = (
            '# 郑氏星案 %s · %s（注释本）\n\n'
            '四柱：%s · %s\n'
            '出处：《郑氏星案-李光浦&九紫辰注释》·星案%s（原断：元明·郑希诚；今人注家：九紫辰、李光浦、双鱼戏水）\n'
            '说明：本页为今人注释本整理，郑氏原文与九紫注、李光浦新诠、双鱼戏水/李光浦分段保留；'
            '引用时须区分原断与注家之说，不得将注家观点当作郑氏原断或古籍原文。\n\n'
            '### 所喜星格\n%s\n\n'
            '### 所忌星格\n%s\n\n'
            '### 郑氏原文（注释本所录）\n%s\n\n%s\n'
        ) % (no, c['category'], c['pillars'], c['gender'], no,
             '、'.join(c['xiStars']) or '（原文未列）',
             '、'.join(c['jiStars']) or '（原文未列）',
             c['original'], render_note_sections(c['blocks']))
        docs.append({
            'id': 'zheng-%s-notes' % no, 'type': '星案', 'part': 2,
            'title': '郑氏星案 %s 注释 · %s（九紫注/李光浦新诠）' % (no, c['category']),
            'path': '郑氏星案-李光浦&九紫辰注释 · 星案 %s' % no,
            'chars': len(content), 'content': content,
            'zhengNo': no, 'zhengCategory': c['category'],
            'zhengPillars': c['pillars'], 'zhengGender': c['gender'],
            'xiStars': c['xiStars'], 'jiStars': c['jiStars'],
            'noteKinds': kinds, 'notesEdition': True,
        })
        rows.append('| %s | %s | %s | %s | %s | %s |' % (
            no, c['category'], c['pillars'], c['gender'],
            '／'.join(kinds), '；'.join(c['xiStars'] + c['jiStars'])))
    index_content = (
        '# 郑氏星案注释本总目\n\n'
        '> 出处：《郑氏星案-李光浦&九紫辰注释》（今人注释本）。原断为元明·郑希诚，'
        '注家含九紫辰、李光浦、双鱼戏水。引用须区分郑氏原断与九紫注、李光浦新诠、'
        '双鱼戏水等今人注说，不得把注家观点当作郑氏原断或古籍原文。\n\n'
        '## 郑氏星案引（陆位）\n\n' + parsed_notes['intro'] + '\n\n'
        '## 四十案目录（注释本）\n\n'
        '| 案号 | 命类 | 四柱 | 性别 | 注家 | 所喜/所忌星格 |\n'
        '| --- | --- | --- | --- | --- | --- |\n' + '\n'.join(r for r in rows if r) + '\n\n'
        '## 注释统计\n\n'
        '共 %d 案；注家段落统计：%s。\n' % (
            len(parsed_notes['cases']),
            '、'.join('%s %d 段' % (k, v) for k, v in kind_counter.items())))
    docs.insert(0, {
        'id': 'zheng-notes-index', 'type': '星案', 'part': 2,
        'title': '郑氏星案注释本总目（九紫注·李光浦新诠·双鱼戏水）',
        'path': '郑氏星案-李光浦&九紫辰注释 · 总目',
        'chars': len(index_content), 'content': index_content,
    })
    return docs


def build_star_case_docs(src, sources_dir=None):
    """Build structured docs for 卷十 郑氏星案 40 案 + 杜氏星案 (derived, read-only source)."""
    rawdir = src / '02_果老核心理论' / '原始材料'
    pdfs = sorted(rawdir.glob('*张果星宗*.pdf'))
    if not pdfs:
        return []
    text, _ = extract_text(pdfs[0])
    parsed = parse_zheng_volume(text)
    if not parsed:
        print('warning: 郑氏星案 40 案未能从原典中解析')
        return []
    intro, cases, du_text = parsed
    notes = None
    if sources_dir is not None:
        notes = parse_zheng_notes(sources_dir / 'zheng-notes.txt', cases)
    notes_by_no = {c['no']: c for c in notes['cases']} if notes else {}
    docs = []
    rows = []
    for c in cases:
        no, cat, pillars = c['no'], c['category'], c['pillars']
        content = ('四柱：' + pillars + '\n'
                   '出处：《张果星宗》卷十·郑氏星案（精校本 v2.0，陆位辑）\n\n'
                   + c['text'] + '\n')
        doc = {
            'id': 'zheng-' + no, 'type': '星案', 'part': 2,
            'title': '郑氏星案 %s · %s' % (no, cat),
            'path': '张果星宗 卷十 · 郑氏星案 %s（%s）' % (no, pillars),
            'chars': len(content), 'content': content,
            'zhengNo': no, 'zhengCategory': cat, 'zhengPillars': pillars,
        }
        nc = notes_by_no.get(no)
        if nc:
            doc.update({
                'zhengGender': nc['gender'],
                'xiStars': nc['xiStars'], 'jiStars': nc['jiStars'],
                'notesDoc': 'zheng-%s-notes' % no,
            })
        docs.append(doc)
        rows.append('| %s | %s | %s |' % (no, cat, pillars))
    index_content = (
        '# 郑氏星案 40 案总目\n\n'
        '> 出处：《张果星宗》卷十·郑氏星案（精校本 v2.0，明·陆位辑）。'
        '以下 40 案按卷十原序分案录入，夹注与【按】随文保留；引用原案标〔星案·郑氏 XX〕。'
        '今人注释本（九紫注、李光浦新诠、双鱼戏水）另见 zheng-XX-notes 与 zheng-notes-index。\n\n'
        '## 陆位序\n\n' + intro + '\n\n'
        '## 四十案目录\n\n'
        '| 案号 | 命类 | 四柱 |\n| --- | --- | --- |\n' + '\n'.join(rows) + '\n')
    docs.insert(0, {
        'id': 'zheng-index', 'type': '星案', 'part': 2,
        'title': '郑氏星案 40 案总目（卷十·陆位序）',
        'path': '张果星宗 卷十 · 郑氏星案总目',
        'chars': len(index_content), 'content': index_content,
    })
    du_content = ('出处：《张果星宗》卷十·杜氏星案（卷十附，明·陆位辑）\n\n' + du_text + '\n')
    docs.append({
        'id': 'du-xingan', 'type': '星案', 'part': 2,
        'title': '杜氏星案（张果星宗卷十附）',
        'path': '张果星宗 卷十 · 杜氏星案',
        'chars': len(du_content), 'content': du_content,
    })
    if notes:
        docs.extend(build_zheng_notes_docs(notes))
    return docs


def parse_kanpan(kanpan_path: Path):
    """Parse 《看盘入手》 (34 modern compiled articles) from txt."""
    if not kanpan_path.is_file():
        print('warning: 缺少看盘入手源文件', kanpan_path)
        return None
    raw = (kanpan_path.read_text(encoding='utf-8')
           .replace('\r\n', '\n').replace('\r', '\n'))
    lines = raw.split('\n')
    meta_re = re.compile(
        r'星尘若明\s+七政四余果老星宗天官研习集论\s+(\d{4}-\d{1,2}-\d{1,2})\s+(\d{1,2}:\d{2})')
    pur = lambda s: s.replace('\x0c', '').strip()
    metas = [(i, meta_re.search(lines[i])) for i in range(len(lines)) if meta_re.search(lines[i])]

    def find_title(meta_i):
        j = meta_i - 1
        block = []
        while j >= 0:
            s = pur(lines[j])
            if s:
                block.append(s)
                if s.startswith('七政四余'):
                    break
            j -= 1
        block = list(reversed(block))
        if not block or not block[0].startswith('七政四余'):
            return None, None
        first = block[0].rstrip('—-－ ')
        rest = [x for x in block[1:] if x not in ('——', '—', '--', '')]
        title = first + ('——' + ' '.join(rest) if rest else '')
        title = re.sub(r'\s*——\s*', '——', title)
        return title.strip(), j

    articles = []
    for k, (i, m) in enumerate(metas):
        title, start = find_title(i)
        if not title:
            continue
        end = find_title(metas[k + 1][0])[1] if k + 1 < len(metas) else len(lines)
        paras, cur = [], []
        for ln in lines[i + 1:end]:
            s = pur(ln)
            if not s:
                if cur:
                    paras.append(''.join(cur))
                    cur = []
                continue
            if s == '图片':
                continue
            s = s.replace('\uf0fc', '·').replace('\uf06c', '·')
            cur.append(s)
        if cur:
            paras.append(''.join(cur))
        body = '\n\n'.join(paras).strip()
        articles.append({
            'no': '%02d' % (k + 1), 'title': title,
            'date': m.group(1), 'time': m.group(2), 'body': body,
        })
    return articles


def build_kanpan_docs(kanpan_path: Path):
    articles = parse_kanpan(kanpan_path)
    if not articles:
        return []
    docs = []
    rows = []
    for a in articles:
        title = a['title']
        content = (
            '# %s\n\n'
            '来源：《看盘入手》· 星尘若明（微信公众号「七政四余果老星宗天官研习集论」）%s %s\n'
            '说明：《看盘入手》为今人文章汇编（内含古籍引文与转载，非古籍原文）；'
            '引用请标〔看盘入手·%s〕，不得称其为古籍。\n\n%s\n'
        ) % (title, a['date'], a['time'], title, a['body'])
        docs.append({
            'id': 'kanpan-' + a['no'], 'type': '看盘入手', 'part': 0,
            'title': title,
            'path': '看盘入手 · %s' % title,
            'chars': len(content), 'content': content,
            'kanpanNo': a['no'], 'kanpanDate': a['date'],
        })
        rows.append('| %s | %s | %s | %d |' % (a['no'], title, a['date'], len(content)))
    index_content = (
        '# 看盘入手 · 34 篇总目\n\n'
        '> 来源：《看盘入手》PDF（微信公众号文章汇编，整理/作者：星尘若明）。'
        '本书为今人文章汇编，内含古籍引文与转载，非古籍原本；'
        '引用须标〔看盘入手·篇名〕，并与《张果星宗》《郑氏星案》等古籍原文区分，'
        '不得将今人汇编称作古籍。\n\n'
        '## 篇目\n\n'
        '| 序号 | 篇名 | 日期 | 字数 |\n| --- | --- | --- | --- |\n'
        + '\n'.join(rows) + '\n')
    docs.insert(0, {
        'id': 'kanpan-index', 'type': '看盘入手', 'part': 0,
        'title': '看盘入手 · 34 篇总目',
        'path': '看盘入手 · 总目',
        'chars': len(index_content), 'content': index_content,
    })
    return docs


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

    sources_dir = Path(__file__).resolve().parent / 'sources'
    star_docs = build_star_case_docs(src, sources_dir)
    for d in star_docs:
        add_doc(d)
    kanpan_docs = build_kanpan_docs(sources_dir / 'kanpan.txt')
    for d in kanpan_docs:
        add_doc(d)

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
        'generated': '2026-12-30',
        'parts': len(parts),
        'items': sum(len(p['items']) for p in parts),
        'docs': len(docs),
        'chars': sum(len(d.get('content', '')) for d in docs),
        'starCases': sum(1 for d in star_docs if d.get('zhengNo') and not d.get('notesEdition')),
        'starNoteCases': sum(1 for d in star_docs if d.get('notesEdition')),
        'kanpanDocs': sum(1 for d in kanpan_docs if d.get('kanpanNo')),
        'note': '离线内嵌知识库：按《课程纲要》八部分 47 条细目组织，含纲目详解、学习笔记与原文典籍；'
                '《张果星宗》卷十郑氏星案 40 案分案录入并附杜氏星案；'
                '《郑氏星案-李光浦&九紫辰注释》40 案全文（郑氏原文、所喜/所忌星格、九紫注、李光浦新诠、双鱼戏水）'
                '与《看盘入手》34 篇今人文章汇编全文亦已入库（后者为今人汇编，非古籍）；'
                '另收今人研习文章《看小限法在七政四余中的深入应用》（公众号「虚中之行」·踏歌独行，2026-09-09，非古籍），'
                '其小限法五层流星用于 05-7 流星应用与流年推演；'
                '05-4 太岁填钓补逐宫轮转、冲填空实与《星学大成》〈太岁歌〉专题笔记，单列今人文章对太岁填实的异议；'
                '05-1 洞微大限补起限、百六＝100.5 年、〈论百六数有增减〉与逐宫/逐度/逐年原文明表专题笔记，未文字化图格与逐度/逐年细目边界如实标明；'
                '05-5 顶星据《天官抄录》《天官五星》《张果星宗》《乾元秘旨》散见原文整理为专题笔记（升 ○）：定义＝限行顶到本命星曜所躔度，对宫对度属冲、三方吊照属钓均不称顶星，吉凶看星性及原守/流年/太岁生克，'
                '古籍「过/脱/差/离」为特定语境宽差、无统一±1°，今人文章「顶星存在偏差」仅指应期前后差一年（非古籍）；'
                '郑氏星案 40 案限运流年另作专题笔记（note-05-05）：原断以「限路」为体（限宫/限主/限度主、出X入Y交送、限行遇星与止数、生克财官三方援救、神煞加临、顺逆未顺），'
                '以今岁流年/流星/流煞落在限上为用（流年干支天禄禄元、流星入限冲钓退行、流年神煞叠加、季节月令应期、限年叠加），附 40 案速查与占断取用清单；'
                '原断全文「洞微」「顶星」「顶度」「飞限」「阳九」「太岁」0 见，「小限」仅 1 见为「大小限」连称，李光浦新诠明言郑氏四十星案并未用小限法；'
                '九紫注、李光浦新诠、双鱼戏水之补充与校勘均属今人注家（非郑氏原断、非古籍），按注家分别标注；'
                '第九节按本纲目附「知识库已有相关内容归类」，只列 docid/篇名/已见位置，不重复纳入；'
                '《星学大成》十二宫安命论（卷十一〈十二宫安命论上〉、卷十二〈十二宫安命论下〉十二宫全文，附卷五〈陈都宪十二宫安命论（理精）〉）另立原典专档（raw-01-星学大成-十二宫安命论，35,237 字），作为「占断入手必过第一篇」随 AI 提示词置顶常驻全文，并同步离线占断十二宫安命规则与引文标签〔原典·十二宫安命论〕；'
                '今另增徐伟刚《星学正脉》（今人著作，非古籍）原典两档（227 页删减版对开扫描本，原书页＝PDF 页＋276）：'
                '〈十二宫安命论（上/下）〉（raw-01-星学正脉-十二宫安命论，28,572 字，第十三、十四章十二宫取用歌/定数赋/喜忌论/安命＋方位格＋120 例实例索引）与《星学大成》本并列为「占断入手必过第一篇」置顶常驻全文（标签〔原典·正脉十二宫安命论〕），离线占断十二宫安命规则同步增补；'
                '第十二章〈星盘分类概论〉六节（raw-07-星学正脉-星盘分类概论，原书页 277–282：论性情［采录《果老星宗·性情论》全文］、论父母、论读书功名、论财运、论官运事业、论健康疾病）归 07 专题论断；笔记 note-01-03（含 120 例实例索引与《星学大成》卷五互校异文）、note-07-02；'
                '郑氏星案综合断法技巧另作专题笔记（note-02-02）：以原断 40 案为主，归纳断案总纲与五段式、命局星格喜忌并陈、四时昼夜、生克援救、化曜神煞、疾病寿元、六亲（父母/兄弟/妻/子/本身）、女命（案 36–40，九紫注重身度主、李光浦重太阴并作现代反思）、断语分寸、注家补充与校勘，附 40 案速查表与占断取用清单；限运流年细目交叉引用 note-05-05 不重复，原断与今人注家严格分层，六亲女命按现代中性口径；'
                '《看盘入手》〈七政四余技法篇——天官经论命主旨〉补录口诀「贵人之命，以日月为一，天官为二，生星为三。」（原篇未载，标明补录），用于看盘入手三层检核（日月→天官→生星，必看不漏）；检核须逐项看本宫、对宫、三方，兼及经络贯通（经络貫串、填冲守钓）与从阳（日从阳、夜从阴，向明不背）等等；'
                '《星学汇通-行限流年卷》（涛君编撰，公众号「涛君谈星」，Author 侯轲晨，WPS，2026-11-15；142 页 PDF，5,085,377 字节，md5 43e35b68648e66911e03686f316f5042）为第 13 份材料，属今人编撰或汇编（非古籍），原文归 raw-05-星学汇通-行限流年卷-涛君编撰，笔记 note-05-06（05_行限详论/06_星学汇通行限流年卷_学习笔记.md）：'
                '含大限起例与行度率、百六限十二宫祸福、倒限直指五大互躔、余奴伤主与划度不划诀/玄奥经/玄妙经、依梁三关、岁君论/岁驾岁籍/太岁歌、流年神煞诸赋、论煞刃、五煞、流年十二变曜（煞主运用非十干化曜，冬至日起）、小限/月限诸篇、童限诸说；'
                '详解 05 补 1–7 节并新增第 9 节倒限与划度、第 10 节依梁三关与童限、第 11 节流年神煞与十二变曜；05-6 月限由汇通升 ●（起月限法/逐月移宫/日宿断例齐，完整逐月逐日表仍待补），05-2 阳九仍 ○（仅歌诀与编者按今人推断），05-5 顶星仍 ○（无专章，仅顶度语境）；'
                '引用分层：〔汇通·篇名〕为合并校本正文，〔汇通·编者按〕为编者脚注或按语，回引原书须注明脚注所指诸书（如《天官五星》《星学大成》《星平会海》《果老星宗》等）；〈依梁三关划度图说〉p94–97 为图无文字层，数例疑误照录待校（依梁三关「巳亥二七」与「二度作一岁」不尽合、限步例「十三岁加前二十岁是三十岁」、〈福德〉善宿处罗睺异文、〈官禄〉四七/六六之年异文）等等；'
                '《看盘入手》起手必读十篇（kanpan-01 学看盘门径、02 霍敏卿首诀、04 观星要诀、08 行限看流年、09 流星用法、12 大限行度、13 小限法、14 命限流年总论、23 童限、34 天官五星集腋行限，共约 1.88 万字）定为看盘必须内容：随 AI 提示词强制常驻全文（不占检索名额与摘录预算），每次看盘先依此十篇起手次第与行限流年法；其余 24 篇仍按核心库（2 万字）/全库（12 万字）检索节录；离线占断大限、小限、月限规则同步引其要诀作为佐证（今人文章汇编，非古籍，引用标〔看盘入手·篇名〕）；'
                '《木马七政四余课程（完整版）》（499 页 PDF，15,786,642 字节，md5 831579a9407a1f22829f4b8307fdfca1；WPS，2018-11-21）为第 14 份材料，属今人课程讲义（非古籍），原文归 raw-02-木马七政四余课程-完整版，共 65 课＋书末六篇古籍附篇；'
                '笔记 note-02-03（总：全书结构、尽三、三步论宫、三度调整、余奴相犯、十神/气数/旺衰、起手式、五行深入、附篇分层）、note-01-04（基础与星曜）、note-05-07（运势流年）、note-06-01（神煞）、note-07-03（专题论断）；'
                '02 详解新增第 10 节「尽三（三步论宫与三度调整）」：尽三＝命宫→命主星所在宫→月亮所在宫，各看本宫/对宫/三方四正，先近后远；用神只在尽三定；成/败；三度＝命度、命主星所在度、身度，同五行四度相通；'
                '余奴相犯（火罗/水孛/木气/土计）为独立原则：论宫三方四正、论度同度，犯死＝无第三者在场则不参与尽三生克，犯不尽仍参与；十神/气数/旺衰（得令、升殿、入垣得其一一不弱）；日月命不论十神；女命诀课程称《望斗经》已有需回查原典；'
                '月限起法照录课程原例（2018 小限在午，午宫安亥生月，逆数至亥宫安午月）；07-8 合盘与占卜由 ✗ 升 ○（第 60 课占盘、第 61 课生肖代入合盘、第 62 课月亮代入合盘、第 58 课择日、第 63 课生时校正、第 64 课生肖看法，属今人课堂经验法，未成系统、系统法待补）；'
                '书末六篇古籍附篇（《七政四时论》七政七篇并附九紫辰评注；《气象篇》《女命口诀渭泾论》《月谈赋》《指金赋》夹授课者逐句讲解；《相心赋》赋体）引用须分层标〔古籍附篇·篇名〕/〔注·九紫辰〕/〔课程·附篇讲解〕，不得将今人评注/讲解混作古籍原文；'
                '课程课堂命例、疾病/官非/子女/婚姻/寿元等内容仅作教学示例，不作确定性宿命、医疗、人品或价值判断，古法措辞按现代中性口径；与既有 2.2.0 看盘十篇说明并存；'
                '《顶的解》（3 页 PDF，296,592 字节，md5 37562c948a5aa823461aab00c5d67240，WPS 2024-03-16；今人整理图文，非古籍）为第 15 份材料，原文归 raw-05-顶的解，并附文字整理 raw-05-顶的解-文字整理（五条原文逐字转录＋配图说明），笔记 note-05-08：'
                '「顶」的五种表述——大限行井谓之顶度；行限到本命度称「明顶」；炁星虽不在行限中、但在行限同络上称「暗顶」（同络非三方钓）；称月为天官有生官「顶度」（属天官法，黄道今宿盘）；命度是木、行限至木度，软件星图上显示「顶」（按命度五行同度）；'
                '属解释非起例，无统一 ±1°，05-5 仍 ○，离线自动核对仍按狭义「限行经过本命星曜所躔之度」；详解 05 新增 5.8（5.1–5.7 编号未动）；'
                '《土月同躔吉？凶？之论》（2 页 PDF，503,097 字节，md5 817174a2c6c035a5c728d09d9c4e1a7e，WPS 2021-05-08 制／2024-01-29 改；今人文章，非古籍）为第 16 份材料，原文归 raw-02-土月同躔吉凶之论，并附文字整理 raw-02-土月同躔吉凶之论-文字整理（第 71 条全文、眉注、今人按语、书影互校、第 1 页盘面），笔记 note-02-04：'
                '转引《张果星宗》书影第 71 条「若太阴属水，则不喜土月同躔」及「土月合照居于戌，命中相值贵儿郎」、《评人生禀赋分金论》李愷问答 185p6 须分层；'
                '常论夜月怕土计，反例救应则看昼夜、命/身宫是否辰酉金宫（或戌）、酉为身宫之主得土之生为有情、土为八杀而迁移退行与月有情、日在卯太阳门户水护阳光；'
                '不可概断凶亦不可概断吉，命例「母子先零仃被凶人劫去，后显。然后复姓，与母同居」仅作教学示例，不作确定性宿命；详解 02 新增第 11 节「土月同躔吉凶辨」；'
                '离线占断新增 ming-tu-moon-tongchan 规则（土月/土计同宫或同宿同度，条件式结论），AI 系统提示新增二·11「土月同躔吉凶辨」并同步检索词与来源标签〔今人整理·顶的解〕〔今人文章·土月同躔〕；'
                '李光浦《果老星宗新诠》（**今人著作，非古籍、非郑氏原断**；论坛帖汇编 docx，14,041,696 字节，md5 899707da90c5b52eeb7c128ff987063f，Pages 148/Words 20004，实收 36 案，缺 6/23/24/31，案一含曹仁麟原批＋潘文钦/子辰论坛校盘）为第 17 份材料，原文归 raw-02-果老星宗新诠-李光浦、清洗文字整理 raw-02-果老星宗新诠-文字整理，笔记 note-02-05（占断入手必看·续编，与 note-02-02 并列，设为 AI 第二常驻必看笔记）：'
                '先天心法「先观主曜＝以度主为是，宫主为非」、三着眼、度主为量度（行限用命度不用身度）、用星/满用/令星当衡、看造化不看星格、岁差（郑氏每宫西移三度）与曹仁麟错盘校勘、异地安命（案三十六 1997 爱尔兰 Galway 日出于寅安命未）、'
                '行限「但逢克限之星便是兴灾之日」/限强宫强/宫限俱伤才大凶/大象小象与飞星破禄客曜临朝、断死五法及现代反思（以前有可能死的，今日未必会死）、六亲女命（妇人造化在于身、女命之月要清余奴不犯、时移世易）、36 案速查表；'
                '四派边界（2026-12-31 补）：果老重度主，天官、琴堂重宫主（李氏「以度主为是、宫主为非」非四派通例）；果老用恒星盘不讲岁差，天官用黄道今盘自带岁差（岁差校盘依流派）；罗计以盘面为准、不互换；童限用虚龄，默认以十年为基数（10 + 命度/3 年），旧例九年基数可在设置改选（9 + 命度/3 年）；'
                '转引《果老星宗》页码（武陵 1999 版）须标转引，案号与郑氏星案 40 案独立不可混引，命例仅教学示例；详解 02 新增第 12 节「《果老星宗新诠》续法」；docx 提取补 XML 兜底（python-docx 文本过短时读 word/document.xml 取全段，旧 03 两份 docx 不受影响）。'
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
