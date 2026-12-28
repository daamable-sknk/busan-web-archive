# Busan Web Archive Workshop

부산 웹 아카이브 워크숍 안내 원페이지와 교육 자료, 참여자 아카이브 목록을 담은 정적 웹 프로젝트입니다.

## 로컬 실행

프로젝트 루트에서 다음 명령을 실행합니다.

```bash
python3 -m http.server 8000
```

브라우저에서 다음 경로를 확인합니다.

- 교육 안내: <http://localhost:8000/>
- 교육 자료: <http://localhost:8000/curriculum/>
- 참여자 아카이브: <http://localhost:8000/participants/>

`file://`로 직접 열면 브라우저 보안 정책 때문에 일부 파일을 불러오지 못할 수 있습니다.

## 프로젝트 구조

```text
.
├── index.html                  # 교육 홍보·공유 원페이지
├── style.css                   # 원페이지 스타일
├── js/site.js                  # 원페이지 메뉴 전환
├── curriculum/
│   └── index.html              # 신청 완료자 전용 교육 자료
├── participants/
│   └── index.html              # 참여자 아카이브 목록
├── start/                      # 참가자용 스타터 키트
├── examples/meta-archives/     # 강사 예제 아카이브와 Worker
├── favicon.svg
├── og-image.svg
├── CNAME
└── docs/                       # 프로젝트 및 교육 준비 문서 (비공개)
```

## 빠른 점검

1. 원페이지의 네 섹션과 메뉴 전환이 동작하는지 확인합니다.
2. 작은 화면에서 메뉴와 행사 정보가 접히는지 확인합니다.
3. 교육 자료와 참여자 아카이브 페이지가 같은 골격으로 보이는지 확인합니다.

개인정보나 비공개 기록을 공개 저장소나 외부 서비스에 올리지 마세요.
