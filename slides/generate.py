import pathlib, re, html, sys

def inline(s):
    s = html.escape(s.strip())
    s = re.sub(r'`([^`]+)`', r'<code>\1</code>', s)
    s = re.sub(r'\*\*([^*]+)\*\*', r'<strong>\1</strong>', s)
    s = re.sub(r'\[([^\]]+)\]\((https?://[^)]+)\)', r'<a href="\2" target="_blank" rel="noopener">\1</a>', s)
    return s

DECK_LABEL = ''

def gen(md_path, out_path, title):
    text = pathlib.Path(md_path).read_text()
    text = re.sub(r'^---\n.*?\n---\n', '', text, flags=re.S)
    chunks = [c.strip() for c in text.split('\n---\n') if c.strip()]
    sections = []
    for ch in chunks:
        kicker = h = None
        body = []; notes = []; in_note = False; in_code = False; code = []
        cover = 'slide-cover' in ch
        for ln in ch.splitlines():
            if ln.strip().startswith('<!--'):
                continue
            if in_code:
                if ln.strip().startswith('```'):
                    in_code = False
                    body.append('<pre><code>' + html.escape('\n'.join(code)) + '</code></pre>'); code = []
                else:
                    code.append(ln)
                continue
            if ln.strip().startswith('```'):
                in_code = True; code = []; continue
            if ln.startswith('Note:'):
                in_note = True; continue
            if in_note:
                notes.append(ln.strip()); continue
            if ln.startswith('### ') and kicker is None:
                kicker = ln[4:].strip()
            elif ln.startswith('# ') and h is None:
                h = ln[2:].strip()
            elif ln.startswith('## ') and h is None and not cover:
                h = ln[3:].strip()
            elif ln.strip():
                body.append(ln.strip())
        rendered = []; i = 0
        while i < len(body):
            ln = body[i]
            if ln.startswith('<pre><code>'):
                rendered.append(ln); i += 1
            elif ln.startswith('#### '):
                rendered.append(f'<div class="deck-step"><strong>{inline(ln[5:])}</strong></div>'); i += 1
            elif ln.startswith('- '):
                items = []
                while i < len(body) and body[i].startswith('- '):
                    items.append(body[i][2:]); i += 1
                rendered.append('<ul>' + ''.join(f'<li>{inline(x)}</li>' for x in items) + '</ul>')
            elif re.match(r'\d+\.\s', ln):
                items = []
                while i < len(body) and re.match(r'\d+\.\s', body[i]):
                    items.append(re.sub(r'^\d+\.\s', '', body[i])); i += 1
                rendered.append('<ol>' + ''.join(f'<li>{inline(x)}</li>' for x in items) + '</ol>')
            elif ln.startswith('|'):
                rows = []
                while i < len(body) and body[i].startswith('|'):
                    cells = [c.strip() for c in body[i].strip('|').split('|')]
                    if not all(re.match(r'-+$', c) for c in cells):
                        rows.append(cells)
                    i += 1
                rendered.append('<table>' + ''.join('<tr>' + ''.join(f'<td>{inline(c)}</td>' for c in r) + '</tr>' for r in rows) + '</table>')
            else:
                cls = 'deck-lead' if (cover and not rendered) else ('deck-callout' if cover else '')
                rendered.append(f'<p class="{cls}">{inline(ln)}</p>' if cls else f'<p>{inline(ln)}</p>'); i += 1
        tag = 'h1' if cover else 'h2'
        sec = [f'<section class="slide-cover">' if cover else '<section>']
        sec.append(f'<div class="deck-breadcrumb"><span>2027 · 부산대학교 문헌정보학과 · 부산 웹 아카이브 워크숍</span><span class="crumb-current">{inline(DECK_LABEL)}</span></div>')
        sec.append(f'<{tag}>{inline(h or "")}</{tag}>')
        sec.append('<div class="deck-body">' + ''.join(rendered) + '</div>')
        sec.append(f'<aside class="notes">{inline(" ".join(notes))}</aside>')
        sec.append('</section>')
        sections.append('\n'.join(sec))
    sections.append('<section class="slide-cover">\n<h1>End of Documents.</h1>\n<aside class="notes">덱 종료 표지입니다. 각 문서의 끝을 알립니다.</aside>\n</section>')
    head = f'''<!doctype html>
<html lang="ko">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex">
  <title>{title} | 부산 웹 아카이브 워크숍</title>
  <link rel="icon" href="../../favicon.svg" type="image/svg+xml">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
  <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;600&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="../shared/reveal/dist/reveal.css">
  <link rel="stylesheet" href="../shared/theme.css">
</head>
<body>
  <div class="reveal">
    <div class="slides">
'''
    tail = '''
    </div>
  </div>
  <script src="../shared/reveal/dist/reveal.js"></script>
  <script>
    Reveal.initialize({ hash: true, slideNumber: 'c/t', controls: false, progress: false, width: 1600, height: 900, margin: 0.04 });
  </script>
</body>
</html>
'''
    out = pathlib.Path(out_path)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(head + '\n'.join(sections) + tail)
    print(out_path, 'slides:', len(sections), 'notes:', out.read_text().count('class="notes"'))

if __name__ == '__main__':
    DECK_LABEL = sys.argv[4] if len(sys.argv) > 4 else sys.argv[3]
    gen(sys.argv[1], sys.argv[2], sys.argv[3])
