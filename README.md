# 날려버려! 온라인
최대 8명 온라인 난투 게임. 빈자리는 봇이 채운다.

- 페이지는 정적 사이트(안 잠듦), 대전 서버는 nallyeo.onrender.com. 페이지가 열리면 서버를 깨운다
- `src/sim.js` 게임 규칙·맵 기믹·봇 (서버와 화면이 같이 씀). 캐릭터 수치는 맨 위 `CHARS`
- `src/room.js` 방, `server.js` 서버
- `src/main.js` 화면·조작, `hero.js` 캐릭터·모션, `stage.js` 맵, `fx.js` 이펙트, `audio.js` 소리
- 고친 뒤: `npm install && npm run build` → `public/index.html` 생성, 실행은 `npm start`
- 밸런스 확인: `node simtest.mjs`
