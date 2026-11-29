# acorn-pop 소프트웨어 설계

도토리 펑 — 다람쥐 도담의 칸 단위 폭탄 미로 웹 게임(35판·대장 5·같은 화면 대전)

브라우저 진입 파일은 `web/index.html`입니다.
HTML에 선언된 로컬 스크립트 순서는 `web/js/main.js`입니다.

### 실행과 구성

`web/index.html`, `scripts/server.mjs`, `web/js/main.js`, `package.json`, `scripts/build.mjs`, `scripts/autoplay.mjs`, `scripts/serve.mjs`, `web/js/audio.js`

### 모듈 연결

| 호출 또는 재노출 모듈 | 참조하는 로컬 모듈 |
|---|---|
| `web/js/main.js` | `web/js/levels.js`, `web/js/game.js`, `web/js/bot.js`, `web/js/render.js`, `web/js/enemies.js`, `web/js/items.js`, `web/js/save.js`, `web/js/input.js`, `web/js/audio.js` |
| `scripts/autoplay.mjs` | `web/js/levels.js`, `web/js/game.js`, `web/js/bot.js` |
| `scripts/serve.mjs` | `scripts/server.mjs` |
| `web/js/blast.js` | `web/js/grid.js` |

### 코드에서 찾을 수 있는 동작

| 구현 위치 | 함수 또는 타입 |
|---|---|
| `scripts/server.mjs` | `startServer` |
| `web/js/main.js` | `show`, `refreshTitle`, `drawLogo`, `buildMap`, `mini` |
| `scripts/autoplay.mjs` | `autoplay` |
| `web/js/audio.js` | `setSound`, `unlockAudio`, `tone`, `noise`, `playEvents` |
| `web/js/blast.js` | `blastCells`, `resolveChain`, `dangerMap` |

### 변경 검증

프로젝트가 제공하는 명령은 `npm run build`, `npm test`, `npm run test:e2e`입니다.
관련 검사는 `tests/blast.test.mjs`, `tests/bot.test.mjs`, `tests/enemies.test.mjs`, `tests/game.test.mjs`, `tests/items.test.mjs`, `tests/levels.test.mjs`, `tests/save.test.mjs`에서 확인할 수 있습니다.

### 요청과 상태 변경

- `web/js/main.js` — 처리하는 이벤트는 `click`, `touchstart`입니다.

### 구성요소 간 처리 흐름

- `web/js/main.js:94` · `buildHelp` → {`$`, `sec`, `mini`, `drawItemIcon`}
- `web/js/main.js:187` · `pauseMenu` → {`overlay`, `hideOverlay`, `startStage`, `startVersus`}
- `web/js/levels.js:86` · `buildLevel` → {`patternCells`, `connectedNonHard`, `softs`, `far`}
- `web/js/levels.js:47` · `patternCells` → {`add`}

### 테스트로 고정한 동작

- 불꽃은 십자로 power 칸까지 뻗는다 (`tests/blast.test.mjs`)
- 바위 앞에서 멈추고 바위 칸은 타지 않는다 (`tests/blast.test.mjs`)
- 컴퓨터는 자기가 놓은 도토리에서 피한다(판 20개 × 30초) (`tests/bot.test.mjs`)
- 위험한 칸에 있으면 안전한 칸으로 걷는다 (`tests/bot.test.mjs`)

검토 기준 커밋은 `c22c788b04accfc24dbd0cb0adfc96d8f73aabef`입니다.
