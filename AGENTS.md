> **작업 순서** · 이 문서와 [프로젝트 안내](./README.md)를 먼저 읽는다. 수정할 파일까지 경로를 따라 하위 지침을 확인하고, 기존 변경 사항과 이번 작업의 검증 범위를 구분한다.

<!-- repo-navigation:begin -->
# 에이전트 작업 가이드 · acorn-pop

도토리 펑 (Acorn Pop) — 다람쥐 도담이 도토리 폭탄으로 덤불 미로를 뚫고, 다섯 고장의 대장을 물리쳐 숲의 씨앗을 되찾는 칸 단위 폭탄 미로 게임입니다. 의존성 없는 정적 웹앱(Canvas 2D)입니다.

- 작업 전 읽을 문서 · `README.md`, `docs/ARCHITECTURE.md`.

## 변경 지점 찾기

- 환경·빌드 설정 · `package.json`. 버전과 작업 디렉터리를 확인하고 기존 잠금 파일을 유지한다.
- 산출물 생성 — `scripts/build.mjs`
- 요청 처리 — `scripts/server.mjs` · `startServer`
- 진입 후보 — `web/js/game.js` · `createGame`, `stepGame`, `bombAt`, `overlaps`
- 진입 후보 — `web/js/main.js` · `startStage`, `startVersus`, `buildMap`, `setupCanvas` · `requestAnimationFrame`
- 화면 구성 — `web/index.html` · `btn-vs-start`, `scr-game`, `app`, `scr-title`
- `scripts/serve.mjs`
- `scripts/autoplay.mjs` · `autoplay`
- `web/js/input.js` · `createInput`, `slot`, `showDir`, `pollPads`

## 함께 추적할 참조

- `web/js/game.js`에서 참조하는 경로 · `web/js/grid.js`, `web/js/blast.js`, `web/js/items.js`, `web/js/enemies.js`.
- `web/js/main.js`에서 참조하는 경로 · `web/js/levels.js`, `web/js/game.js`, `web/js/bot.js`, `web/js/render.js`.
- `web/index.html`에서 참조하는 경로 · `web/css/style.css`, `web/js/main.js`.
- `scripts/serve.mjs`에서 참조하는 경로 · `scripts/server.mjs`.
- 이름이나 형식을 바꾸기 전에 참조 측의 기본값과 경로 해석을 확인한다. 직접 적힌 참조만으로 동적 로딩이나 모든 호출 관계가 드러나지는 않는다.
- 작성 당시 변경 이력에서 함께 살펴볼 파일 · `package.json`, `scripts/autoplay.mjs`. 작업 시점에는 `git log -5 --oneline -- .`에서 범위를 다시 확인한다.

## 작업 순서와 회귀 기준

- `web/js/game.js` · `stepGame` 정의 부근의 `placeBomb`, `movePlayer`, `ctxFor`, `explode` 호출을 대조한다. 입력 가공과 결과 반영 중 어느 단계에서 값이 달라지는지 나눠 본다.
- `web/js/main.js` · `pauseMenu` 정의 부근의 `overlay`, `startStage`, `startVersus`, `show` 호출을 대조한다. 입력 가공과 결과 반영 중 어느 단계에서 값이 달라지는지 나눠 본다.
- `web/js/input.js` · `bindTouch` 정의 부근의 `pollPads` 호출을 대조한다. 입력 가공과 결과 반영 중 어느 단계에서 값이 달라지는지 나눠 본다.
- `web/js/input.js` · `keydown`, `keyup`, `blur`, `pointerdown`, `pointermove`, `pointerup` 이벤트 등록 지점을 찾는다. 동일 동작에서 핸들러가 두 번 불리거나 화면 전환 후 남는지 확인한다.
- 같은 시작 상태로 입력 한 번, 연속 입력, 일시정지 후 재개, 종료 후 재시작을 비교한다. 화면 갱신과 규칙 갱신을 분리하고 프레임 간격이 길어져도 한 사건이 중복 계산되지 않는지 확인한다.
- 판정 오류는 입력 직전과 직후 상태를 먼저 비교한다. 판정은 맞는데 표시만 다르면 화면 좌표 변환, 크기 조정, 이전 장면의 이벤트 구독을 역순으로 점검한다.
- `web/js/main.js` · 중지와 재진입에서 예약된 콜백이 누적되지 않는지 확인한다. 탭 복귀 직후의 시간 차도 검사한다.

## 검증과 인계

- `tests/game.test.mjs`에서 `web/js/game.js`, `web/js/levels.js` 참조를 확인한다. 검토할 사례 · `모퉁이에 살짝 걸치면 길 가운데로 미끄러져 들어간다`, `바위·덤불 앞에서 멈춘다`.
- `tests/levels.test.mjs`에서 `web/js/levels.js`, `web/js/grid.js` 참조를 확인한다. 검토할 사례 · `판 35개, 월드 5개, 월드마다 대장 판이 하나`, `같은 판은 늘 똑같이 만들어진다`.
- `tests/bot.test.mjs`에서 `web/js/game.js`, `web/js/bot.js` 참조를 확인한다. 검토할 사례 · `위험한 칸에 있으면 안전한 칸으로 걷는다`, `컴퓨터끼리 대전하면 판이 끝나고 승패가 갈린다`.
- 기존 의존성 환경에서 `package.json`의 실행 내용을 확인한다. 변경 범위에 맞춰 `npm test` → `npm run build` 순으로 선택한다.
- 검사 후보 · `tests/game.test.mjs` — `run`, `emptyGame`.
- 검사 후보 · `tests/levels.test.mjs`.
- 검사 후보 · `tests/helpers.mjs` — `gridFrom`, `worldOf`.
- 검사 후보 · `tests/bot.test.mjs`.
- 좁은 범위로 재현할 때는 테스트의 사전 조건과 외부 의존성을 먼저 읽고 `node --test tests/game.test.mjs`, `node --test tests/levels.test.mjs` 중 해당하는 명령을 선택한다.
- 작업 전후 `git status --short`로 기존 변경을 구분한다. `git diff --cached --check`와 `git diff --cached --stat`으로 커밋 범위를 확인한다. 실행한 검사와 미실행 사유를 구분하고 인증값과 개인 자료는 제외한다.
<!-- repo-navigation:end -->
