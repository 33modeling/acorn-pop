# acorn-pop · 코드와 운영 흐름

[README](../README.md) · [SVG](./code-atlas.svg) · [Git `1b4dd50885`](https://github.com/33modeling/acorn-pop/tree/1b4dd50885f0d0ff9e440f5f67696296adacc240)

대상 파일 36개 중 36개를 선택했습니다. 실행 기록은 수집하지 않습니다. 경로와 줄 번호를 누르면 분석한 버전으로 이동합니다.

![acorn-pop · 소스에서 확인한 구조](./code-atlas.svg)

## 01 · 데이터가 드나드는 지점

각 단계에서 찾은 독립적인 코드 위치입니다. 같은 데이터가 모든 지점을 통과하는지는 호출부에서 확인하세요.

- **입력** · `addEventListener` [`web/js/main.js:25`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/web/js/main.js#L25) · `readFile` [`scripts/server.mjs:14`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/scripts/server.mjs#L14)
- **처리** · `buildLevel` [`web/js/game.js:33`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/web/js/game.js#L33) · `filter` [`web/js/main.js:46`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/web/js/main.js#L46)
- **저장** · `localStorage` [`web/js/save.js:8`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/web/js/save.js#L8) · `write_text` [`artwork-source/build.py:257`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/artwork-source/build.py#L257)
- **출력** · `render` [`web/js/main.js:8`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/web/js/main.js#L8) · `drawImage` [`web/js/render.js:10`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/web/js/render.js#L10)

## 02 · 주요 호출 순서

[`web/js/main.js:44`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/web/js/main.js#L44) · `begin` · 함수 호출식

1. [`landOf:45`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/web/js/main.js#L45)
2. [`assign:46`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/web/js/main.js#L46)
3. [`closeCard:46`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/web/js/main.js#L46)
4. [`tip:46`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/web/js/main.js#L46)
5. [`clear:46`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/web/js/main.js#L46)
6. [`show:46`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/web/js/main.js#L46)

소스에 나타난 순서입니다. 분기, 중첩 호출, 비동기 처리에 따라 실행 순서는 달라집니다.

## 03 · 변경 영향

파일을 바꾸기 전에 직접 참조하는 코드와 역방향으로 연결된 테스트를 확인하세요. 합계에는 간접 참조도 들어갑니다.

- **[`web/js/game.js`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/web/js/game.js)** · 영향 후보 19 · [`scripts/autoplay.mjs`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/scripts/autoplay.mjs), [`scripts/sim.mjs`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/scripts/sim.mjs), [`tests/art.test.mjs`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/tests/art.test.mjs), [`tests/bot.test.mjs`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/tests/bot.test.mjs) …
  - 관련 테스트 · [`tests/art.test.mjs`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/tests/art.test.mjs), [`tests/blast.test.mjs`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/tests/blast.test.mjs), [`tests/bot.test.mjs`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/tests/bot.test.mjs) …
- **[`web/js/levels.js`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/web/js/levels.js)** · 영향 후보 20 · [`scripts/autoplay.mjs`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/scripts/autoplay.mjs), [`scripts/sim.mjs`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/scripts/sim.mjs), [`tests/art.test.mjs`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/tests/art.test.mjs), [`tests/bot.test.mjs`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/tests/bot.test.mjs) …
  - 관련 테스트 · [`tests/art.test.mjs`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/tests/art.test.mjs), [`tests/blast.test.mjs`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/tests/blast.test.mjs), [`tests/bot.test.mjs`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/tests/bot.test.mjs) …
- **[`web/js/grid.js`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/web/js/grid.js)** · 영향 후보 23 · [`tests/enemies.test.mjs`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/tests/enemies.test.mjs), [`tests/game.test.mjs`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/tests/game.test.mjs), [`tests/helpers.mjs`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/tests/helpers.mjs), [`tests/items.test.mjs`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/tests/items.test.mjs) …
  - 관련 테스트 · [`tests/art.test.mjs`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/tests/art.test.mjs), [`tests/blast.test.mjs`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/tests/blast.test.mjs), [`tests/bot.test.mjs`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/tests/bot.test.mjs) …
- **[`web/js/enemies.js`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/web/js/enemies.js)** · 영향 후보 20 · [`tests/art.test.mjs`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/tests/art.test.mjs), [`tests/enemies.test.mjs`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/tests/enemies.test.mjs), [`tests/game.test.mjs`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/tests/game.test.mjs), [`tests/levels.test.mjs`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/tests/levels.test.mjs) …
  - 관련 테스트 · [`tests/art.test.mjs`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/tests/art.test.mjs), [`tests/blast.test.mjs`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/tests/blast.test.mjs), [`tests/bot.test.mjs`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/tests/bot.test.mjs) …
- **[`web/js/bot.js`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/web/js/bot.js)** · 영향 후보 19 · [`scripts/sim.mjs`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/scripts/sim.mjs), [`tests/bot.test.mjs`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/tests/bot.test.mjs), [`tests/smoke.test.mjs`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/tests/smoke.test.mjs), [`web/js/game.js`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/web/js/game.js) …
  - 관련 테스트 · [`tests/art.test.mjs`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/tests/art.test.mjs), [`tests/blast.test.mjs`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/tests/blast.test.mjs), [`tests/bot.test.mjs`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/tests/bot.test.mjs) …

## 04 · 구성 요소와 경계

[구조도](./code-structure.svg)에서 모듈과 선언 위치를 확인할 수 있습니다.

- **화면** · `body` [`web/index.html:12`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/web/index.html#L12) · `document.querySelector` [`web/js/ui.js:10`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/web/js/ui.js#L10)
- **서버** · `createServer` [`scripts/server.mjs:9`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/scripts/server.mjs#L9)
- **데이터 저장** · `localStorage` [`web/js/save.js:8`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/web/js/save.js#L8)

- [`web/index.html`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/web/index.html) → 스타일 적용 [`web/css/style.css`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/web/css/style.css) · 불러옴 [`web/js/main.js`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/web/js/main.js)
- [`web/js/main.js`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/web/js/main.js) → 가져옴 [`web/js/levels.js`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/web/js/levels.js) · 가져옴 [`web/js/game.js`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/web/js/game.js) · 가져옴 [`web/js/bot.js`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/web/js/bot.js)
- [`web/js/game.js`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/web/js/game.js) → 가져옴 [`web/js/grid.js`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/web/js/grid.js) · 가져옴 [`web/js/blast.js`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/web/js/blast.js) · 가져옴 [`web/js/enemies.js`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/web/js/enemies.js)
- [`frame:112`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/web/js/main.js#L112) → 호출식 [`resume:63`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/web/js/main.js#L63) · 호출식 [`pause:62`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/web/js/main.js#L62) · 호출식 [`tick:104`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/web/js/main.js#L104)

## 05 · 다른 저장소와의 연결

검사한 코드·설정과 README에서 표시할 직접 참조를 찾지 못했습니다.

## 06 · 저장 구조와 관계

분석 범위에서 CREATE TABLE 선언을 찾지 못했습니다. 외부 DB나 ORM이 있을 수 있습니다.

- **데이터 저장** · `localStorage` [`web/js/save.js:8`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/web/js/save.js#L8)
- **저장** · `localStorage` [`web/js/save.js:8`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/web/js/save.js#L8) · `write_text` [`artwork-source/build.py:257`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/artwork-source/build.py#L257)

## 07 · 빌드와 배포

파일별 선언 순서입니다. 배포 성공 여부는 원격 실행 기록으로 확인하세요.

- [`scripts/build.mjs`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/scripts/build.mjs) · [`build.mjs:1`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/scripts/build.mjs#L1)
- [`package.json`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/package.json) · [`npm run test:8`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/package.json#L8) → [`npm run test:e2e:9`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/package.json#L9) → [`npm run build:10`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/package.json#L10)
- [`artwork-source/build.py`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/artwork-source/build.py) · [`build.py:1`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/artwork-source/build.py#L1)

## 08 · 문서 갱신

소유자 PC의 갱신기가 기본 브랜치의 새 커밋을 확인하고 입력이 달라졌을 때 이 문서와 그림을 다시 만듭니다. 관리 영역을 직접 고치거나 브랜치가 바뀌면 자동 반영을 중단합니다.

## 09 · 테스트 근거

테스트 파일 후보 12개 · 테스트에서 직접 참조한 파일 15개. 이 수치는 실행 통과율이나 코드 커버리지를 나타내지 않습니다.

루트 또는 coverage 폴더에 사용할 수 있는 coverage-summary.json이 없어 줄 커버리지는 미확인입니다.

[`tests/art.test.mjs`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/tests/art.test.mjs), [`tests/blast.test.mjs`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/tests/blast.test.mjs), [`tests/bot.test.mjs`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/tests/bot.test.mjs), [`tests/e2e/browser.e2e.mjs`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/tests/e2e/browser.e2e.mjs), [`tests/enemies.test.mjs`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/tests/enemies.test.mjs), [`tests/game.test.mjs`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/tests/game.test.mjs), [`tests/helpers.mjs`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/tests/helpers.mjs), [`tests/items.test.mjs`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/tests/items.test.mjs) …

- [`tests/bot.test.mjs:3`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/tests/bot.test.mjs#L3) → [`web/js/game.js`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/web/js/game.js)
- [`tests/bot.test.mjs:4`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/tests/bot.test.mjs#L4) → [`web/js/bot.js`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/web/js/bot.js)
- [`tests/bot.test.mjs:5`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/tests/bot.test.mjs#L5) → [`web/js/levels.js`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/web/js/levels.js)
- [`tests/blast.test.mjs:3`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/tests/blast.test.mjs#L3) → [`web/js/blast.js`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/web/js/blast.js)
- [`tests/levels.test.mjs:3`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/tests/levels.test.mjs#L3) → [`web/js/levels.js`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/web/js/levels.js)
- [`tests/levels.test.mjs:4`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/tests/levels.test.mjs#L4) → [`web/js/grid.js`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/web/js/grid.js)

## 10 · 유지보수 점검

순환 참조 그룹 1개 · 1 KiB 이상 동일 파일 그룹 0개. 정적 참조와 Git 파일 내용을 기준으로 확인했습니다.

- 순환 · [`web/js/bot.js`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/web/js/bot.js), [`web/js/game.js`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/web/js/game.js)

Python과 JS·TS의 이름 있는 함수 346개 중 80줄 초과 1개, 분기 지표 15 초과 31개입니다. 지표는 1에 조건식, 반복, 예외 분기와 논리식 등을 더한 검토용 수치입니다.

- 길이 · [`createView:38`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/web/js/render.js#L38) (113) · [`botThink:34`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/web/js/bot.js#L34) (62) · [`stepGame:244`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/web/js/game.js#L244) (53)
- 분기 지표 · [`botThink:34`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/web/js/bot.js#L34) (98) · [`stepGame:244`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/web/js/game.js#L244) (95) · [`draw:110`](https://github.com/33modeling/acorn-pop/blob/1b4dd50885f0d0ff9e440f5f67696296adacc240/web/js/render.js#L110) (86)
