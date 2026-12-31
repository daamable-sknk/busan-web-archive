# 챗봇 Worker

이 폴더의 `index.js`는 정적 화면과 함께 배포되는 챗봇 Worker입니다.

## 동작 방식

- 페이지는 Worker의 정적 자산으로 제공합니다.
- 챗봇 검색창은 `POST /api/chat`으로 질문을 보냅니다.
- Worker는 `data/data.json`에서 관련 기록을 검색하고, 찾은 기록만 묶어 Workers AI 모델에 전달합니다.
- 응답에는 답변과 근거 기록 목록이 함께 돌아옵니다.
- 모델은 Cloudflare 무료 모델 중 실제로 연결 가능한 것을 우선 선택합니다. 성능을 높이려면 카드를 연결하여 유료로 사용하는 것도 제안합니다. 유료 사용은 개인의 선택이며 결제와 API 사용량은 각자 관리합니다.
- 모델은 Cloudflare 무료 모델 중 실제로 연결 가능한 것을 우선 선택합니다. 성능을 높이려면 카드를 연결하여 유료로 사용하는 것도 제안합니다. 유료 사용은 개인의 선택이며 결제와 API 사용량은 각자 관리합니다.
- 오늘 사용한 뉴론 총량은 Worker의 날짜별 카운터에 누적하고 화면에 표시합니다.

## 배포

이 폴더(`start-dam/`)에서 배포합니다.

```bash
npx wrangler deploy
```

배포가 끝나면 Worker 주소가 출력됩니다. 예: `https://start-dam.<account>.workers.dev`

로컬에서 확인할 때는 다음 명령을 사용합니다.

```bash
npx wrangler dev
```
