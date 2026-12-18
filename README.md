# Busan Web Archive Workshop

교육 홍보·공유 원페이지와 기록 탐색용 실습 아카이브를 함께 준비하는 정적 웹 프로젝트입니다. 원페이지는 루트에, 실습 앱은 `archive/`에 있습니다.

## 로컬 실행

프로젝트 루트에서 다음 명령을 실행합니다.

```bash
python3 -m http.server 8000
```

브라우저에서 다음 경로를 확인합니다.

- 교육 안내: <http://localhost:8000/>
- 기록 탐색 실습 앱: <http://localhost:8000/archive/>

`file://`로 직접 열면 브라우저 보안 정책 때문에 앱이 데이터 파일을 불러오지 못할 수 있습니다.

## 프로젝트 구조

```text
.
├── index.html                  # 교육 홍보·공유 원페이지
├── style.css                   # 원페이지 스타일
├── js/site.js                  # 원페이지 메뉴 전환
├── archive/
│   ├── index.html              # 기록 탐색 실습 앱
│   └── style.css               # 기록 탐색 UI 스타일
├── js/                         # 기록 앱의 화면·데이터·검색 로직
├── data/                       # 컬렉션 및 Markdown 실습 기록
│   ├── manifest.json
│   ├── collections.json
│   └── records/
├── assets/images/              # 실습 이미지 자료 위치
└── docs/                       # 프로젝트 및 교육 준비 문서
```

## 기록 데이터 편집

기록 탐색 앱의 데이터는 프로젝트 루트의 파일을 사용합니다.

- `data/records/*.md`: 기록 메타데이터와 본문
- `data/manifest.json`: 앱에서 읽을 Markdown 파일 목록
- `data/collections.json`: 컬렉션 정보
- `assets/images/`: 권리·개인정보를 점검한 이미지 자료를 둘 위치

새 기록을 추가할 때는 Markdown 파일을 만들고 `data/manifest.json`의 `records` 배열에 경로를 추가합니다. `id`는 중복되지 않아야 하며 `collection` 값은 `collections.json`에 존재해야 합니다.

## 빠른 점검

1. `/archive/`에서 예제 기록 3건이 보이는지 확인합니다.
2. `초량`, 생산자 이름, `환경` 등 제목·생산자·주제·본문 키워드로 검색합니다.
3. 컬렉션 필터, 목록 선택, `?record=rec-001` 직접 링크가 동작하는지 확인합니다.
4. 상세 화면의 원본 Markdown 링크가 열리는지 확인합니다.
5. 기록 Markdown을 수정하고 새로고침해 변경이 반영되는지 확인합니다.
6. 작은 화면에서 소개 원페이지와 탐색 앱이 모두 읽기 쉬운지 확인합니다.

Markdown 원문은 신뢰할 수 없는 입력으로 처리하며, 앱은 기록 본문을 텍스트로 표시합니다. 개인정보·저작권·이용 조건을 확인하지 않은 자료를 공개 저장소나 외부 서비스에 올리지 마세요.

## 문서

교육 목표·행사 정보·원페이지 기획·준비 TODO는 [`docs/README.md`](docs/README.md)에서 확인할 수 있습니다.
