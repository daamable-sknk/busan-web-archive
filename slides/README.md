# 슬라이드 원고와 출력본

오전은 시작에 앞서 `am0`에 이어 `am1`, `am2`, 오후는 `pm1`, `pm2`로 나눕니다.

| 원고 | 출력본 | 내용 |
|---|---|---|
| `am0.md` | `am0/index.html` | 시작에 앞서 슬라이드 |
| `am1.md` | `am1/index.html` | 오전 1강 슬라이드 |
| `am2.md` | `am2/index.html` | 오전 2강 슬라이드 |
| `pm1.md` | `pm1/index.html` | 오후 실습 1 슬라이드 |
| `pm2.md` | `pm2/index.html` | 오후 실습 2 슬라이드 |
| (없음, 직접 작성) | `styleguide/index.html` | 템플릿 스타일 예시 |

원고는 Markdown으로 관리합니다. 출력본은 reveal.js를 저장소에 넣어 둔 정적 HTML이며, 파일로 열어도 동작합니다. 작성 규격은 [`템플릿.md`](템플릿.md)를 따릅니다.

원고를 고치면 출력본도 함께 고칩니다. 슬라이드 순서는 원고와 출력본이 같아야 합니다.

공통 테마는 `shared/theme.css`입니다. reveal.js 본체와 라이선스는 `shared/reveal/`에 있습니다.

로컬 실행은 프로젝트 루트에서 다음 명령을 실행합니다.

```bash
python3 -m http.server 8000
```

- 시작에 앞서: <http://localhost:8000/slides/am0/>
- 오전 1강: <http://localhost:8000/slides/am1/>
- 오전 2강: <http://localhost:8000/slides/am2/>
- 오후 실습 1: <http://localhost:8000/slides/pm1/>
- 오후 실습 2: <http://localhost:8000/slides/pm2/>
- 스타일 예시: <http://localhost:8000/slides/styleguide/>
