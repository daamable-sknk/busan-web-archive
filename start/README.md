# 아카이브 이름

한 줄 소개를 적는 자리입니다. 이 아카이브가 무엇을 담았는지 한 문장으로 씁니다.

스크린샷: (작업 후 대표 화면 이미지 추가)

## 소개

이 프로젝트는 준비한 기록을 웹에 올려 목록과 검색과 상세 화면으로 다시 찾아보는 작은 웹 아카이브입니다. 기록은 `data/my_data/data.json`에 담기고, 챗봇은 이 기록들만 근거로 답합니다.

- 만든 사람:
- 만든 계기나 배경:
- 공개 범위:

## 주요 기능

- 기록 목록: 제목과 설명, 이미지 썸네일을 한눈에 봅니다.
- 검색: 제목, 주제, 설명에 단어가 포함된 기록만 남깁니다.
- 상세 화면: 만든 사람, 날짜, 유형, 주제어, 설명, 권리, 출처 링크를 봅니다. 이미지가 없는 기록은 기본 썸네일을 보여 줍니다.
- 챗봇: 아카이브에 담긴 기록을 근거로 질문에 답하고, 근거 기록의 제목을 함께 보여 줍니다.

## 담긴 기록

- 기록 1:
- 기록 2:
- 기록 3:

## 기술 스택

- 화면: HTML, CSS, JavaScript
- 데이터: JSON (`data/my_data/data.json`)
- 로컬 확인: Python 정적 파일 서버
- 배포와 챗봇 서버: Cloudflare Workers 정적 에셋과 Worker, Workers AI

## 시작하기

### 로컬에서 실행하기

로컬 실행은 Python으로 이 폴더를 임시 웹서버로 띄우는 것입니다. 터미널에서 이 폴더로 이동한 뒤 아래 명령을 실행하고 브라우저에서 `http://localhost:8000/`을 엽니다. Windows에서는 `python3` 대신 `py`를 씁니다.

```bash
python3 -m http.server 8000
```

터미널 여는 법과 Python 설치 확인은 [매뉴얼 2장](docs/manual/02-empty-screen.md)의 로컬 서버 켜기를 봅니다.

## 데이터

- `data/my_data/data.json`: 화면에 보이는 내용은 전부 여기서 옵니다. 안은 둘로 나뉩니다. `site`는 사이트 전체의 기본 정보와 화면 문구를 변수로 모아 둔 부분이고, `items`는 아카이브의 실제 기록 목록입니다.
- `data/example_data/sample.json`: `data.json`과 같은 구조(`site`와 `items`)인 예제 데이터입니다. 두 파일을 나란히 놓고 비교하면 무엇이 다른지 알 수 있습니다. 화면에는 쓰이지 않습니다.
- `template/item-template.json`: 빈 항목 틀입니다.
- `assets/images/`: 기록에 쓸 이미지 파일을 넣는 폴더입니다.
- 데이터를 바꾼 뒤에는 다시 배포해야 챗봇 근거에도 반영됩니다.

## 배포

- 배포 주소:
- 배포 방식: Cloudflare Workers (정해지면 기록)
- Worker 이름: `wrangler.toml`의 `name` 값으로 정합니다.
- 배포일:
- 현재 상태: (제작 중 / 공개 / 비공개 중 선택해 기록)

배포하면 페이지와 데이터 파일, 이미지가 함께 올라가고 챗봇 검색창이 같은 Worker에 연결됩니다.

```bash
npx wrangler deploy
```

## 프로젝트 구조

```text
start/
├── index.html          화면 뼈대
├── favicon.svg         브라우저 탭 아이콘
├── README.md           이 문서
├── css/
│   └── style.css       화면 스타일 전체
├── js/
│   ├── app.js          목록·검색·상세 표시
│   └── chat.js         챗봇 창과 질문 전송
├── data/
│   ├── example_data/   예시용 데이터 (메모 파일과 사진, CSV, JSON이 채워져 있음)
│   └── my_data/        참여자 데이터. example_data와 같은 구조이지만 내용은 비어 있음
│       ├── images/
│       └── data.json   실제로 화면에 표시되는 데이터
├── template/
│   └── item-template.json 빈 항목 틀
├── assets/
│   └── images/         이미지 파일을 넣는 폴더
├── docs/
│   ├── manual/
│   │   ├── 00-ai-guide.md           AI에게 설명 맡기기와 규칙 정의 흐름
│   │   ├── 01-folder-structure.md   폴더 구조 이해하기
│   │   ├── 02-empty-screen.md       빈 화면 확인하기
│   │   ├── 03-basic-info.md         기본 정보 정하기
│   │   ├── 04-data-conversion.md    데이터 변환하기
│   │   ├── 05-cloudflare-deploy.md Cloudflare 배포하기
│   │   ├── 06-chatbot-connection.md 챗봇 연결하기
│   │   ├── 07-operation-and-improvement.md 운영과 유지, 개선
│   │   ├── index.html               화면 주석 안내
│   │   └── README.md                매뉴얼 입구
│   ├── concept.md      내 아카이브 컨셉
│   ├── data-rules.md   데이터 규칙
│   └── ia.md           정보 구조 (IA)
├── worker/
│   ├── index.js        챗봇 Worker 코드
│   └── README.md       Worker 설명
└── wrangler.toml       배포 설정
```

## 문서

- [매뉴얼 입구](docs/manual/README.md)
- [화면 주석 안내](docs/manual/index.html)
- [내 아카이브 컨셉](docs/concept.md)
- [데이터 규칙](docs/data-rules.md)
- [정보 구조 IA](docs/ia.md)

## 라이선스와 작성자

- 작성자:
- 라이선스: (추후 기록)
- 사용한 자료의 권리:
