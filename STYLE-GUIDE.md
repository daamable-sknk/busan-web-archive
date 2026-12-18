# Busan Web Archive 스타일 가이드

> 기준 디자인: `web-archivists`의 모노크롬 탐색 도구 레이아웃
> 적용 대상: `busan-web-archive/archive/index.html`, `archive/style.css`
> 참고: 루트 `index.html`은 교육 홍보 원페이지이며 별도 디자인 기준을 사용한다.

## 1. 목표

`busan-web-archive`는 기록을 검색하고 상세 정보를 읽는 인터랙티브 아카이브다. 따라서 `web-archivists`의 시각 언어를 참고하되, 홍보 페이지가 아니라 **탐색 도구**로서의 명료함을 우선한다.

- 좌측에는 프로젝트의 맥락과 이용 안내를 둔다.
- 우측에는 검색, 결과 목록, 기록 상세를 둔다.
- 기록 탐색 기능은 페이지의 중심이며, 장식보다 읽기와 비교를 우선한다.
- HTML과 CSS만으로 기본 화면이 성립해야 하며, JavaScript는 데이터를 채우고 상태를 갱신한다.

## 2. 반드시 유지할 앱 계약

`js/app.js`는 아래 요소를 ID로 찾는다. 레이아웃을 변경해도 삭제하거나 ID를 바꾸지 않는다.

| 용도 | 필수 ID | 권장 요소 |
| --- | --- | --- |
| 오류 또는 상태 안내 | `status-message` | `<p>` |
| 컬렉션 필터 | `collection-filter` | `<select>` |
| 키워드 검색 | `search-input` | `<input type="search">` |
| 결과 수 | `result-count` | `<p>` |
| 기록 목록 | `record-list` | `<div>` |
| 선택한 기록의 상세 | `record-detail` | `<article>` |

모듈 스크립트도 유지한다.

```html
<script type="module" src="js/app.js"></script>
```

## 3. 정보 구조

### 데스크톱

```text
┌───────────────────────────────┬──────────────────────────────────────────┐
│ 사이드바                      │ 메인                                     │
│ 프로젝트명 · 설명             │ 제목 · 짧은 이용 안내                    │
│ 이용 방법                     ├──────────────────────────────────────────┤
│ 데이터와 권리 안내             │ 컬렉션 필터 · 키워드 검색                │
│ 컬렉션 또는 주제              ├───────────────────┬──────────────────────┤
│ 출처 · 크레딧                 │ 결과 목록          │ 선택한 기록 상세   │
└───────────────────────────────┴───────────────────┴──────────────────────┘
```

### 모바일

- 사이드바는 페이지 상단의 소개와 이용 안내로 전환한다.
- 검색 도구는 소개 바로 아래에 둔다.
- 결과 목록 다음에 기록 상세를 세로로 배치한다.
- 목록에서 선택한 기록은 명확한 배경색 또는 좌측 선으로 구분한다.

## 4. 디자인 토큰

```css
:root {
  --paper: #ffffff;          /* 메인 배경 */
  --sidebar: #fafafa;        /* 사이드바 배경 */
  --ink: #000000;            /* 기본 텍스트 */
  --muted: #666666;          /* 보조 텍스트 */
  --faint: #999999;          /* 레이블 및 비활성 정보 */
  --line: #e0e0e0;           /* 기본 구분선 */
  --line-strong: #d0d0d0;    /* 강조 구분선 */
  --hover: #f5f5f5;          /* 행과 카드 호버 */
  --focus: #000000;          /* 키보드 포커스 */
  --sidebar-width: 360px;
  --page-padding: clamp(1.5rem, 4vw, 3rem);
  --sans: "Noto Sans KR", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  --mono: ui-monospace, SFMono-Regular, Menlo, monospace;
}
```

- 메인 배경은 흰색, 사이드바는 아주 옅은 회색으로 나눈다.
- 강조색을 추가해야 할 경우에도 링크, 성공 상태 등 제한된 용도로만 사용한다.
- 그림자는 기본값으로 사용하지 않는다. 선택 또는 호버 상태에는 1px 선, 배경 변화, 작은 이동을 우선한다.

## 5. 타이포그래피

| 대상 | 권장 값 |
| --- | --- |
| 본문 | `1rem / 1.7`, regular |
| 메인 제목 | `clamp(1.75rem, 4vw, 2.75rem) / 1.2`, 600–700 |
| 기록 상세 제목 | `1.5rem / 1.3`, 600 |
| 섹션 제목 | `0.75rem / 1.2`, 600, 대문자 또는 짧은 레이블 |
| 목록의 기록 제목 | `1rem / 1.45`, 600 |
| 메타데이터와 설명 | `0.8125rem–0.875rem / 1.6` |

- 한글 문단에는 `word-break: keep-all`과 `overflow-wrap: break-word`를 적용한다.
- 제목에는 지나친 자간 축소를 피하고, 짧은 레이블에만 `letter-spacing`을 사용한다.
- 컬렉션명, 식별자, 날짜처럼 기계적으로 읽는 값에는 `--mono`를 선택적으로 사용한다.

## 6. 컴포넌트 규칙

### 사이드바

- 고정 폭: `var(--sidebar-width)`.
- 데스크톱에서는 `position: sticky; top: 0; height: 100vh; overflow-y: auto`를 사용한다.
- 프로젝트명, 설명, 이용 방법, 권리 안내를 각각 얇은 선으로 구분한다.
- 링크는 검정 텍스트와 1px 밑줄로 표시하며, 외부 링크에만 `↬`를 붙인다.

### 검색 도구

- 필터와 검색 입력창을 하나의 `controls` 영역으로 묶는다.
- 입력 요소의 최소 높이는 `2.75rem` 이상으로 한다.
- 테두리는 `1px solid var(--line-strong)`; 모서리는 과도하게 둥글리지 않는다.
- 포커스는 색상만 바꾸지 말고 `outline: 2px solid var(--focus)`로 명확하게 표시한다.

### 기록 목록

- 목록 항목은 `<button>`으로 유지해 키보드로 선택 가능해야 한다.
- 항목은 제목, 날짜, 생산자 또는 주제를 짧게 보여준다.
- 각 행은 하단 구분선을 사용한다.
- 호버와 선택 상태는 `var(--hover)` 배경과 진한 좌측 선으로 구분한다.
- 빈 검색 결과는 단순하고 친절한 문장으로 표시한다.

### 기록 상세

- 제목, 한 줄 설명, 메타데이터, 본문 또는 링크 순서로 배치한다.
- 메타데이터는 `dl`을 사용하고, 넓은 화면에서 2열 레이블/값 구조를 유지한다.
- 긴 URL과 식별자는 줄바꿈 가능해야 한다.
- 권리와 공개 상태는 다른 정보와 섞지 말고 눈에 띄는 위치에 둔다.

### 상태 메시지

- 오류는 `role="alert"`를 유지한다.
- 오류와 빈 상태를 혼동하지 않는다. 오류는 원인과 다음 행동을 안내한다.
- 로딩 상태가 필요하면 결과 영역에 짧은 텍스트로 표시한다.

## 7. 레이아웃 CSS 시작점

```css
body {
  margin: 0;
  color: var(--ink);
  background: var(--paper);
  font-family: var(--sans);
  line-height: 1.7;
}

.archive-shell {
  display: flex;
  min-height: 100vh;
}

.archive-sidebar {
  width: var(--sidebar-width);
  flex: 0 0 var(--sidebar-width);
  min-height: 100vh;
  padding: 3rem 2.5rem;
  background: var(--sidebar);
  border-right: 1px solid var(--line);
}

.archive-main {
  min-width: 0;
  flex: 1;
  padding: 3rem var(--page-padding);
}

.workspace {
  display: grid;
  grid-template-columns: minmax(240px, 0.8fr) minmax(0, 1.6fr);
  gap: 1.5rem;
}

@media (max-width: 1024px) {
  .archive-shell { display: block; }
  .archive-sidebar { width: 100%; min-height: auto; padding: 2rem var(--page-padding); border-right: 0; border-bottom: 1px solid var(--line); }
}

@media (max-width: 700px) {
  .archive-main { padding: 2rem 1.5rem; }
  .controls, .workspace { display: block; }
  .record-list-panel { margin-bottom: 1.5rem; padding-bottom: 1.5rem; border-bottom: 1px solid var(--line); }
}
```

## 8. 구현 순서

1. 현재 `index.html`을 복사해 백업한다.
2. `<body>`에 `.archive-shell`, `.archive-sidebar`, `.archive-main`을 도입한다.
3. 검색 앱의 필수 ID를 가진 요소를 `.archive-main` 안에 그대로 배치한다.
3. `archive/style.css`에 토큰과 레이아웃 규칙을 먼저 추가한다.
5. 목록, 상세, 상태 메시지의 스타일을 순서대로 다듬는다.
6. 데스크톱과 700px 이하 화면에서 검색, 목록 선택, 상세 표시를 모두 확인한다.

## 9. 피해야 할 것

- `js/app.js`가 사용하는 ID를 변경하거나 중복하는 일
- 기록 목록 버튼을 클릭 불가능한 `<div>`로 바꾸는 일
- 상세 화면의 긴 텍스트를 고정 높이로 잘라내는 일
- 기본 포커스 표시를 제거하는 일
- 참고 ZIP의 실습 진행, 로컬 저장, 파일 내보내기 기능을 목적 없이 한 번에 이식하는 일
- `web-archivists`의 전체 CSS를 그대로 덮어써 기존 검색 UI를 깨뜨리는 일

## 10. 참고 파일

- 레이아웃과 정보 위계: `/Users/skunk/docs/daam/web-archivists/index.html`
- 모노크롬 사이드바와 반응형 규칙: `/Users/skunk/docs/daam/web-archivists/css/style.css`
- 현재 검색 애플리케이션 계약: `js/app.js`
- 교육 정보 구조·외부 사례: `docs/04-교육-참고자료.md`
