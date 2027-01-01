#!/usr/bin/env python3
"""스타터 매뉴얼 MD들을 모아 웹 매뉴얼 한 페이지(manual/index.html)로 렌더링합니다.

사용법: python3 tools/build-manual.py
필요: pandoc (설치돼 있지 않으면 오류가 납니다)
"""
import pathlib
import re
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
MANUAL_DIR = ROOT / "start" / "docs" / "manual"
DOCS_DIR = ROOT / "start" / "docs"
OUT = ROOT / "manual" / "index.html"

# (파일, 섹션 id, 매뉴얼 번호 레이블)
CHAPTERS = [
    (MANUAL_DIR / "README.md", "start", "시작하기"),
    (MANUAL_DIR / "00-ai-guide.md", "ch00", "00"),
    (MANUAL_DIR / "01-folder-structure.md", "ch01", "01"),
    (MANUAL_DIR / "02-empty-screen.md", "ch02", "02"),
    (MANUAL_DIR / "03-basic-info.md", "ch03", "03"),
    (MANUAL_DIR / "04-data-conversion.md", "ch04", "04"),
    (MANUAL_DIR / "05-cloudflare-deploy.md", "ch05", "05"),
    (MANUAL_DIR / "06-chatbot-connection.md", "ch06", "06"),
    (MANUAL_DIR / "07-operation-and-improvement.md", "ch07", "07"),
    (DOCS_DIR / "concept.md", "concept", "정의 문서"),
    (DOCS_DIR / "data-rules.md", "datarules", "정의 문서"),
    (DOCS_DIR / "ia.md", "ia", "정의 문서"),
]

LINK_REWRITES = [
    ("(00-ai-guide.md)", "(#ch00)"),
    ("(01-folder-structure.md)", "(#ch01)"),
    ("(02-empty-screen.md)", "(#ch02)"),
    ("(03-basic-info.md)", "(#ch03)"),
    ("(04-data-conversion.md)", "(#ch04)"),
    ("(05-cloudflare-deploy.md)", "(#ch05)"),
    ("(06-chatbot-connection.md)", "(#ch06)"),
    ("(07-operation-and-improvement.md)", "(#ch07)"),
    ("(README.md)", "(#start)"),
    ("(manual/00-ai-guide.md)", "(#ch00)"),
    ("(manual/03-basic-info.md)", "(#ch03)"),
    ("(concept.md)", "(#concept)"),
    ("(data-rules.md)", "(#datarules)"),
    ("(ia.md)", "(#ia)"),
    ("(../concept.md)", "(#concept)"),
    ("(../data-rules.md)", "(#datarules)"),
    ("(../ia.md)", "(#ia)"),
    ("(04-data-conversion.html)", "(../start/docs/manual/04-data-conversion.html)"),
    ("(index.html)", "(../start/docs/manual/index.html)"),
]

CSS = """
:root{--ink:#111;--muted:#666;--line:#ddd;--sans:-apple-system,BlinkMacSystemFont,"Segoe UI","Noto Sans KR",sans-serif;--mono:ui-monospace,SFMono-Regular,Menlo,monospace}
*{box-sizing:border-box}
body{margin:0;font-family:var(--sans);color:var(--ink);line-height:1.7;word-break:keep-all;background:#fafafa}
.wrap{max-width:880px;margin:0 auto;padding:2rem 1.25rem 4rem}
.crumb{display:flex;justify-content:space-between;gap:1rem;font-family:var(--mono);font-size:.72rem;font-weight:700;letter-spacing:.04em}
.crumb .right{color:var(--muted);font-weight:400;text-align:right}
h1{font-size:2rem;line-height:1.25;margin:1rem 0 .4rem;letter-spacing:-.02em}
.lead{color:#333;max-width:44rem}
.toc{border:1px solid var(--ink);background:#fff;padding:1rem 1.25rem;margin:1.5rem 0}
.toc ol{margin:.5rem 0;padding-left:1.4rem}
section.chapter{border-top:2px solid var(--ink);margin-top:3rem;padding-top:1rem}
section.chapter h2{font-size:1.6rem;line-height:1.3;margin:.2rem 0 1rem}
section.chapter h3{font-size:1.15rem;margin:1.8rem 0 .5rem}
section.chapter h4{font-size:1rem;margin:1.4rem 0 .4rem}
p{margin:.45rem 0}
code{font-family:var(--mono);font-size:.85em;background:#f0f0ee;border:1px solid var(--line);padding:.05em .3em}
pre{background:#111;color:#f5f5f5;padding:1rem;overflow-x:auto;font-size:.8rem;line-height:1.6}
pre code{background:none;border:0;padding:0;color:inherit}
table{border-collapse:collapse;width:100%;font-size:.88rem;margin:1rem 0;display:block;overflow-x:auto}
th,td{text-align:left;vertical-align:top;padding:.55rem .6rem;border-bottom:1px solid var(--line)}
th{border-bottom:2px solid var(--ink);white-space:nowrap}
blockquote{border-left:3px solid var(--ink);margin:1rem 0;padding:.2rem 1rem;color:#333}
a{color:var(--ink)}
hr{border:0;border-top:1px solid var(--line);margin:2rem 0}
.manual-layout{display:grid;grid-template-columns:minmax(0,1fr) 230px;gap:2.5rem;align-items:start;margin-top:2rem}
.manual-body{min-width:0}
.manual-body section.chapter{scroll-margin-top:2rem}
.manual-toc{position:sticky;top:1.5rem}
.manual-toc-title{font-family:var(--mono);font-size:.72rem;font-weight:700;letter-spacing:.08em;margin:0 0 .6rem}
.manual-toc ol{list-style:none;margin:0;padding:0}
.manual-toc li{margin:0}
.manual-toc a{display:block;padding:.42rem .6rem;border-left:2px solid var(--line);color:#333;text-decoration:none;font-size:.88rem;line-height:1.45}
.manual-toc a:hover{border-left-color:var(--ink);background:#f0f0ee;color:var(--ink)}
@media (max-width:1020px){
  .manual-layout{grid-template-columns:1fr}
  .manual-toc{position:static;order:-1}
}

"""


def demote_headings(html: str) -> str:
    for level in (6, 5, 4, 3, 2, 1):
        html = re.sub(rf"<h{level}([ >])", f"<h{level + 1}\\1", html)
        html = re.sub(rf"</h{level}>", f"</h{level + 1}>", html)
    return html


def render(md_path: pathlib.Path) -> str:
    text = md_path.read_text(encoding="utf-8")
    for a, b in LINK_REWRITES:
        text = text.replace(a, b)
    proc = subprocess.run(
        ["pandoc", "--to=html5", "--wrap=none"],
        input=text, capture_output=True, text=True, encoding="utf-8",
    )
    if proc.returncode != 0:
        sys.exit(f"pandoc failed for {md_path}: {proc.stderr}")
    html = demote_headings(proc.stdout)
    # 매뉴얼 본문의 링크는 모두 새 탭으로 엽니다.
    html = re.sub(r'<a href=', '<a target="_blank" rel="noopener" href=', html)
    return html


def main() -> None:
    toc_items = []
    sections = []
    for path, anchor, label in CHAPTERS:
        if not path.exists():
            sys.exit(f"missing: {path}")
        body = render(path)
        # 첫 h2(원 제목)에서 라벨 추출용 제목을 만듭니다
        m = re.search(r"<h2[^>]*>(.*?)</h2>", body, re.S)
        title = re.sub(r"<[^>]+>", "", m.group(1)).strip() if m else path.stem
        toc_items.append(f'<li><a href="#{anchor}">{title}</a></li>')
        sections.append(f'<section class="chapter" id="{anchor}">\n{body}\n</section>')
    toc = "\n".join(toc_items)
    page = f"""<!doctype html>
<html lang="ko">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="부산 웹 아카이브 워크숍 매뉴얼">
  <meta name="robots" content="noindex">
  <link rel="icon" href="../favicon.svg" type="image/svg+xml">
  <title>매뉴얼 | 부산 웹 아카이브 워크숍</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Noto+Sans+KR:wght@300;400;500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="../style.css">
  <style>{CSS}</style>
</head>
<body>
  <a class="skip-link" href="#main">본문으로 건너뛰기</a>
  <div class="brochure-shell">
    <aside class="sidebar" id="site-sidebar" aria-labelledby="site-title">
      <div class="sidebar-inner">
        <header class="sidebar-header">
          <p class="brand-label">2027 · 부산대학교 문헌정보학과</p>
          <h1 id="site-title"><a href="../curriculum/">부산 웹 아카이브 워크숍</a></h1>
          <p class="sidebar-intro">BUSAN WEB ARCHIVE WORKSHOP</p>
        </header>
        <div class="sidebar-actions"><a class="sidebar-link" href="../">메인 화면으로 돌아가기 <span aria-hidden="true">↗</span></a></div>
        <nav class="sidebar-nav" aria-label="워크숍 안내">
          <a class="nav-item" href="../curriculum/"><span>자료</span> 교육 자료</a>
          <a class="nav-item" href="../participants/"><span>목록</span> 참여자 아카이브</a>
          <a class="nav-item" href="../cases/"><span>사례</span> 사례 비교자료</a>
          <a class="nav-item is-active" href="../manual/" aria-current="page"><span>책</span> 매뉴얼</a>
        </nav>
        <div class="sidebar-actions">
          <div class="sidebar-action-group">
            <p class="sidebar-action-label">참가자 소통</p>
            <a class="sidebar-link" href="https://discord.gg/AE4ByeWVaR" target="_blank" rel="noopener">참가자 소통 공간(Discord) <span aria-hidden="true">↗</span></a>
          </div>
        </div>
        <footer class="sidebar-footer">
          <span>부산대학교 문헌정보학과</span>
          <span>WEB ARCHIVE WORKSHOP</span>
        </footer>
      </div>
    </aside>

    <main class="main-content" id="main">
      <section class="view-panel">
        <div class="panel-kicker"><span>MANUAL</span><span>스타터 매뉴얼</span></div>
        <header class="panel-heading">
          <p class="section-label">읽고 · 만들고 · 확인하기</p>
          <h2>매뉴얼</h2>
          <p>스타터 키트 안에 들어 있는 매뉴얼 Markdown을 웹에서 읽을 수 있게 한 페이지로 모았습니다. 오른쪽 목차에서 원하는 장으로 바로 이동합니다. 화면 주석 안내는 <a href="../start/docs/manual/index.html">별도 페이지</a>를 봅니다.</p>
        </header>
        <div class="manual-layout">
          <article class="manual-body">
{chr(10).join(sections)}
          </article>
          <aside class="manual-toc" aria-label="매뉴얼 목차">
            <nav>
              <p class="manual-toc-title">목차</p>
              <ol>
{toc}
              </ol>
            </nav>
          </aside>
        </div>
      </section>
    </main>
  </div>
</body>
</html>
"""
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(page, encoding="utf-8")
    print(f"written: {OUT} ({len(page)} chars)")


if __name__ == "__main__":
    main()
