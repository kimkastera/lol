# 주사위 세계일주

2~4인 온라인 2.5D 보드게임. 서버는 Node.js, 화면은 HTML과 Three.js.

## 무료 클라우드에 올리기 (Render)

1. GitHub에 새 저장소를 만들고 이 폴더 **안의 내용물**을 전부 올린다. `package.json`이 저장소 맨 위에 있어야 한다. `node_modules`는 올리지 않는다.
2. render.com에 GitHub 계정으로 가입하고 **New > Web Service**에서 그 저장소를 고른다.
3. 아래처럼 넣고 만든다.
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Instance Type: **Free**
4. 배포가 끝나면 나오는 `https://….onrender.com` 주소를 연다. 이 주소를 친구한테 보내면 된다.

무료 서버는 15분 동안 아무도 안 쓰면 잠들고, 다시 열 때 1분쯤 걸린다. 서버가 잠들거나 다시 켜지면 열려 있던 방은 사라진다.

## 내 PC에서 켜기

Node.js 18 이상을 깔고 이 폴더에서:

```
npm install
npm start
```

`http://localhost:3000`을 연다. 같은 와이파이의 다른 기기는 `http://PC의 IP:3000`으로 들어온다.

## 파일

| 파일 | 하는 일 |
|---|---|
| `server.js` | 웹 서버, 온라인 방, 재접속, 제한 시간 |
| `public/engine.js` | 룰, 판 데이터, 찬스카드, 봇. 서버와 화면이 같이 쓴다 |
| `public/world.js` | 3D 보드, 말, 주사위, 건물, 카메라 |
| `public/main.js` | 버튼, 연출 순서, 온라인 접속 |
| `public/style.css` | 화면 모양 |
| `test/sim.js` | 봇끼리 돌려서 룰과 밸런스 검사 |
| `test/online.js` | 서버를 켜서 온라인 방 검사 |

도시 이름, 땅값, 통행료 배율, 찬스카드는 `public/engine.js` 맨 위에 모여 있다. 고친 뒤에는 `npm test`로 밸런스를 본다.
