# 도토리 펑 (Acorn Pop)

> **에이전트 작업 안내** · 수정 전 [AGENTS.md](./AGENTS.md)를 먼저 읽고 작업할 하위 폴더의 지침도 확인하세요. 자동으로 읽지 않는 도구에서는 첫 요청에 `저장소 루트의 AGENTS.md와 작업 경로의 하위 지침을 먼저 읽고 진행해.`를 덧붙이세요.

다람쥐 **도담**이 도토리 폭탄으로 덤불 미로를 뚫고, 다섯 고장의 대장을 물리쳐 숲의 씨앗을 되찾는 칸 단위 폭탄 미로 게임입니다. 의존성 없는 정적 웹앱(Canvas 2D)입니다.

- 판 35개: 월드 5개(도토리 숲·안개 늪·수정 동굴·눈꽃 고개·잿빛 화산) × 일반 6판 + 대장 1판
- 도토리는 2.4초 뒤 십자로 터지고, 바위는 막고 덤불은 부서지며, 다른 도토리에 닿으면 연쇄로 터집니다
- 아이템: 불씨(불꽃 길이), 도토리 주머니(동시에 놓는 수), 바람 깃털(걸음), 잎사귀 방패, 모래시계
- 적 6종(솔방울이·통통개구리·안개불·여우불·꾀돌이 두더지·돌껍질 거북)과 대장 5종이 저마다 다르게 움직입니다
- 같은 화면 대전: 사람 2명, 또는 사람 대 컴퓨터(실력 4단계), 컴퓨터를 더해 최대 4명. 1분 남으면 바위가 조여 옵니다
- 키보드(두 사람), 터치(방향 패드·도토리 단추), 게임패드(1·2번)
- 진행·최고 점수·설정은 이 기기의 localStorage 에 저장합니다

<!-- code-structure:begin -->
## 코드 구조

[**데이터 흐름 · 변경 영향 · 테스트 · 유지보수 보기 →**](./docs/code-atlas.md)

![acorn-pop · 코드 구조](./docs/code-structure.svg)

[원본 SVG](./docs/code-structure.svg) · [분석 기준 `d43fb24d7e`](https://github.com/33modeling/acorn-pop/tree/d43fb24d7e1de78cfceac92341835b7d9b1f7975)

<details>
<summary>그림에 표시한 경로와 근거</summary>

- [`web/index.html`](https://github.com/33modeling/acorn-pop/blob/d43fb24d7e1de78cfceac92341835b7d9b1f7975/web/index.html)
  - [L10](https://github.com/33modeling/acorn-pop/blob/d43fb24d7e1de78cfceac92341835b7d9b1f7975/web/index.html#L10) 스타일 적용 → [`web/css/style.css`](https://github.com/33modeling/acorn-pop/blob/d43fb24d7e1de78cfceac92341835b7d9b1f7975/web/css/style.css)
  - [L73](https://github.com/33modeling/acorn-pop/blob/d43fb24d7e1de78cfceac92341835b7d9b1f7975/web/index.html#L73) 불러옴 → [`web/js/main.js`](https://github.com/33modeling/acorn-pop/blob/d43fb24d7e1de78cfceac92341835b7d9b1f7975/web/js/main.js)
- [`web/js/main.js`](https://github.com/33modeling/acorn-pop/blob/d43fb24d7e1de78cfceac92341835b7d9b1f7975/web/js/main.js)
  - [L2](https://github.com/33modeling/acorn-pop/blob/d43fb24d7e1de78cfceac92341835b7d9b1f7975/web/js/main.js#L2) 가져옴 → [`web/js/levels.js`](https://github.com/33modeling/acorn-pop/blob/d43fb24d7e1de78cfceac92341835b7d9b1f7975/web/js/levels.js)
  - [L3](https://github.com/33modeling/acorn-pop/blob/d43fb24d7e1de78cfceac92341835b7d9b1f7975/web/js/main.js#L3) 가져옴 → [`web/js/game.js`](https://github.com/33modeling/acorn-pop/blob/d43fb24d7e1de78cfceac92341835b7d9b1f7975/web/js/game.js)
  - [L4](https://github.com/33modeling/acorn-pop/blob/d43fb24d7e1de78cfceac92341835b7d9b1f7975/web/js/main.js#L4) 가져옴 → [`web/js/bot.js`](https://github.com/33modeling/acorn-pop/blob/d43fb24d7e1de78cfceac92341835b7d9b1f7975/web/js/bot.js)
- [`web/js/game.js`](https://github.com/33modeling/acorn-pop/blob/d43fb24d7e1de78cfceac92341835b7d9b1f7975/web/js/game.js)
  - [L2](https://github.com/33modeling/acorn-pop/blob/d43fb24d7e1de78cfceac92341835b7d9b1f7975/web/js/game.js#L2) 가져옴 → [`web/js/grid.js`](https://github.com/33modeling/acorn-pop/blob/d43fb24d7e1de78cfceac92341835b7d9b1f7975/web/js/grid.js)
  - [L3](https://github.com/33modeling/acorn-pop/blob/d43fb24d7e1de78cfceac92341835b7d9b1f7975/web/js/game.js#L3) 가져옴 → [`web/js/blast.js`](https://github.com/33modeling/acorn-pop/blob/d43fb24d7e1de78cfceac92341835b7d9b1f7975/web/js/blast.js)
  - [L5](https://github.com/33modeling/acorn-pop/blob/d43fb24d7e1de78cfceac92341835b7d9b1f7975/web/js/game.js#L5) 가져옴 → [`web/js/enemies.js`](https://github.com/33modeling/acorn-pop/blob/d43fb24d7e1de78cfceac92341835b7d9b1f7975/web/js/enemies.js)
- [`web/js/main.js:260`](https://github.com/33modeling/acorn-pop/blob/d43fb24d7e1de78cfceac92341835b7d9b1f7975/web/js/main.js#L260) · [`tick`](https://github.com/33modeling/acorn-pop/blob/d43fb24d7e1de78cfceac92341835b7d9b1f7975/web/js/main.js#L260)
  - [L264](https://github.com/33modeling/acorn-pop/blob/d43fb24d7e1de78cfceac92341835b7d9b1f7975/web/js/main.js#L264) 호출식 → [`hideOverlay`](https://github.com/33modeling/acorn-pop/blob/d43fb24d7e1de78cfceac92341835b7d9b1f7975/web/js/main.js#L186)
  - [L264](https://github.com/33modeling/acorn-pop/blob/d43fb24d7e1de78cfceac92341835b7d9b1f7975/web/js/main.js#L264) 호출식 → [`pauseMenu`](https://github.com/33modeling/acorn-pop/blob/d43fb24d7e1de78cfceac92341835b7d9b1f7975/web/js/main.js#L187)
  - [L276](https://github.com/33modeling/acorn-pop/blob/d43fb24d7e1de78cfceac92341835b7d9b1f7975/web/js/main.js#L276) 호출식 → [`onEnd`](https://github.com/33modeling/acorn-pop/blob/d43fb24d7e1de78cfceac92341835b7d9b1f7975/web/js/main.js#L198)

같이 읽을 테스트

- [`tests/bot.test.mjs:3`](https://github.com/33modeling/acorn-pop/blob/d43fb24d7e1de78cfceac92341835b7d9b1f7975/tests/bot.test.mjs#L3) → [`web/js/game.js`](https://github.com/33modeling/acorn-pop/blob/d43fb24d7e1de78cfceac92341835b7d9b1f7975/web/js/game.js)
- [`tests/game.test.mjs:3`](https://github.com/33modeling/acorn-pop/blob/d43fb24d7e1de78cfceac92341835b7d9b1f7975/tests/game.test.mjs#L3) → [`web/js/game.js`](https://github.com/33modeling/acorn-pop/blob/d43fb24d7e1de78cfceac92341835b7d9b1f7975/web/js/game.js)

[docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) · [AGENTS.md](./AGENTS.md)

표시한 버전에서 확인한 경로만 발췌했습니다. 실행 순서와 조건별 분기는 해당 줄에서 확인하세요.

</details>
<!-- code-structure:end -->

## 실행

```sh
npm run serve      # http://127.0.0.1:8650/
npm run build      # dist/ 로 복사하고 모듈·경로 검사
```

## 시험

```sh
npm test           # 폭발 전파·연쇄·아이템·적 움직임·컴퓨터 상대·판 검사·저장·헤드리스 자동 플레이
npm run autoplay   # 판마다 자동 플레이 결과(무적·시간 제한 없음)
PLAYWRIGHT_MODULE=<playwright/index.mjs 경로> npm run test:e2e   # 헤드리스 브라우저 시험(없으면 건너뜀)
```

판 검사는 35판 모두에서 출구·적·아이템이 출발점에서 닿는 곳에 있는지 보고, 자동 플레이어가 실제 규칙(도토리로 덤불 부수기, 적·대장 쓰러뜨리기, 출구 도착)으로 모든 판을 끝까지 깨는지 확인합니다.

## 참고

장르 규칙은 MIT 라이선스 공개 웹 게임을 REA 로 정적 분석해 참고했고, 코드는 옮기지 않았습니다. 이름·캐릭터·그림·판은 모두 새로 만들었습니다. 자세한 내용은 [docs/rea/html5-bombergirl-analysis.md](docs/rea/html5-bombergirl-analysis.md).

라이선스: MIT
