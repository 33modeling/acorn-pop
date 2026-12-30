<!-- repo-navigation:begin -->
# acorn-pop 작업 지침

도토리 펑 (Acorn Pop) — 다람쥐 도담이 도토리 폭탄으로 덤불 미로를 뚫고, 다섯 고장의 대장을 물리쳐 숲의 씨앗을 되찾는 칸 단위 폭탄 미로 게임입니다. 의존성 없는 정적 웹앱(Canvas 2D)입니다.

먼저 `README.md`를 읽는다. 더 필요하면 `docs/ARCHITECTURE.md`(설계와 모듈 연결), `docs/code-atlas.md`(데이터 흐름과 바꿀 때 영향받는 곳)를 본다. 고칠 파일이 있는 폴더에 `AGENTS.md`가 따로 있으면 그 규칙을 먼저 따른다.

## 명령

저장소 맨 위 폴더에서 실행한다.

```bash
npm test          # node --test --test-concurrency=2 tests/*.test.mjs
npm run build     # node scripts/build.mjs
npm run test:e2e  # node --test --test-concurrency=1 tests/e2e/*.e2e.mjs
npm run autoplay  # node scripts/autoplay.mjs
```

서버를 띄우는 명령(`npm run serve`)은 사용자가 시켰을 때만 쓴다.

## 고치는 곳

- `scripts/build.mjs`: 결과 파일을 만드는 스크립트
- `scripts/server.mjs`: 요청 처리
- `web/js/game.js`: 시작 파일
- `web/js/main.js`: 시작 파일
- `web/index.html`: 화면과 스타일
- `scripts/serve.mjs`
- `scripts/autoplay.mjs`: 주요 함수 `autoplay`
- `web/js/input.js`: 주요 함수 `keydown`, `keyup`, `blur`
- `tests/`: 검사. 동작을 바꾸면 그 동작을 확인하는 검사도 함께 고친다.
- `dist/`는 `npm run build`가 만들며 저장소에 넣지 않는다.

## 일하는 규칙

- 질문에는 답만 한다. 고치라는 말이 있을 때 고치고, 시킨 범위만 바꾼다.
- 시작할 때 `git status --short`를 본다. 내가 바꾸지 않은 변경은 그대로 두고, 내 파일만 골라 커밋한다.
- 파일 이름, 명령, 숫자는 기억이 아니라 파일을 열어 확인하고 쓴다. 확인하지 못한 것은 확인하지 못했다고 적는다.
- 비밀번호, 토큰, 개인 자료는 커밋과 출력에 넣지 않는다. 커밋 문구와 파일에 AI 도구 이름이나 서명을 넣지 않는다.

## 끝내는 기준

1. 바꾼 뒤 `npm test`, `npm run build` 중 바꾼 부분에 해당하는 것을 실행했고 모두 통과했다. 실패하면 출력 그대로 보고하고 원인을 고친다.
2. 화면을 바꿨으면 폭 390px과 1280px에서 글자 넘침, 가로 스크롤, 콘솔 오류가 없는지 봤다.
3. 커밋하고 push한 뒤 `git ls-remote origin HEAD`가 내 커밋과 같은지 확인했다.
4. 보고에 바뀐 점, 실행한 명령과 결과, 하지 못한 확인을 적었다.
<!-- repo-navigation:end -->

<!-- guide-maintenance:begin -->
## 작업 지침을 갱신할 때

- 게임 원본과 빌드 결과를 구분한다. 화면 크기를 바꿔도 터치 지점과 실제 동작이 일치하고, 재시작 뒤 입력이 한 번씩만 처리돼야 한다. (`web/index.html`, `web/js/game.js`, `tests/bot.test.mjs`)
- `package.json`을 바꾸면 `npm test`의 실행 조건과 통과 기준을 확인한다. 원본과 생성물의 위치, 검증 명령, 배포 절차가 달라지면 이 문서도 고친다.
- 디자인 시안을 적용할 때는 해당 `DESIGN.md`를 참고하고 시안 이름, 적용 화면, 휴대폰과 태블릿에서 확인할 동작을 여기에 적는다.
- 새 저장소를 만들면 그 코드와 설정을 조사해 첫 커밋에 루트 `AGENTS.md`를 포함한다. 목적, 편집 원본과 생성물, 검증한 명령과 통과 기준, 해당하는 배포 절차를 적고 첫 푸시 후 원격 파일을 확인한다.
<!-- guide-maintenance:end -->

<!-- local-model:begin -->
## 로컬 모델에 맡겨 볼 일

새 PC에서 Muse Glimmer 30B나 Qwen4-35B-A3B 같은 로컬 모델로 작업할 때 이 목록에서 고른다. 두 모델은 글과 이미지를 읽고 글만 쓴다. 이 저장소에서 돌려 본 기록은 아직 없으니(2026-12-29) 한 번에 한 가지만 맡기고, 위 규칙과 검사로 결과를 확인한다.

- `web/js/blast.js`의 `resolveChain`에서 연쇄 불꽃 셋이 같은 덤불에 닿는 시험을 `tests/blast.test.mjs`에 추가
- `web/js/bot.js`의 `botThink`가 도토리를 놓은 뒤 막힌 길로 도망가는 배치 찾기와 수정
- `web/js/items.js`의 `ITEMS` 설명 문구와 `applyItem`의 실제 효과·상한 대조
- `web/js/save.js`의 `loadSave`에 없는 판 번호와 글자로 된 최고 점수를 넣는 시험 작성과 수정
- `web/js/enemies.js`의 `updateEnemy`에서 적이 바위와 도토리 사이에서 멈추는 경우 찾기
- 대전 화면 캡처를 읽고 `web/js/render.js`에서 캐릭터와 점수판이 겹치는 곳 수정

로컬 모델만으로 안 되는 일:

- 실제 키보드·터치·게임패드로 플레이 확인
- 캐릭터 그림과 효과음 제작
<!-- local-model:end -->

## 규칙과 그림의 자리

- 규칙은 `web/js/{grid,blast,items,enemies,levels,game,endless}.js`에만 둔다. 화면과 소리는 `game.events`를 받아 `main.js`가 옮긴다. 봇과 시험이 같은 코드를 돌리기 때문이다.
- 새 땅이나 물건은 `levels.js`의 `lay`에 더한다. 길을 끊으면 놓지 않는다. `tests/levels.test.mjs`가 35판을 봇으로 끝까지 깨 본다.
- 적·판·아이템의 값을 바꾸면 `node scripts/sim.mjs levels 100`과 `endless 100`으로 다시 재고 `docs/ARCHITECTURE.md`의 균형 표를 고친다.
- `web/art/acorn.webp`와 `web/js/art-map.js`는 `python3 -I artwork-source/build.py`(Pillow·numpy)가 만든다. 원본은 `artwork-source/ninja-adventure/`이고, 새로 넣은 그림의 출처를 `web/art/LICENSE.txt`에 적는다.
- 네 방향 그림은 아래·위·왼쪽·오른쪽 순서다. 그림이 없을 때의 색(`render.js`의 `FALL`)도 함께 고친다.
- 새 창과 글자는 `web/js/ui.js`가 만든다. `web/index.html`은 허브가 배포할 때 뒤에 코드를 덧붙이므로 적게 고친다.
