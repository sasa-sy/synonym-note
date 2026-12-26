# 유의어 노트

바꿔 쓸 표현을 모으고 찾아서 복사하는 개인용 웹앱입니다. 주소: https://sasa-sy.github.io/synonym-note/

- [플로터](https://plotter-one-sand.vercel.app)의 유의어 노트와 **같은 계정의 같은 자료**를 씁니다. 한쪽에서 고치면 다른 쪽에도 나옵니다.
- 읽고 쓰는 자리는 `users/{uid}/synonyms`와 `settings/sync`의 분류뿐입니다. 자료는 Firestore 보안 규칙이 지킵니다.
- 계정은 여기서 만들지 않습니다. 연동하지 않은 Google 계정이면 먼저 계정명으로 로그인해 연동합니다.

## 고치는 방법

- 소스는 `source/`에 있고, 만든 파일은 저장소 맨 위에 둡니다(GitHub Pages가 `main`의 맨 위를 보여 줍니다). 맨 위의 `index.html`, `assets/`, `sw.js`는 직접 고치지 않습니다.
- `cd source && npm install && npm run build` 뒤에 함께 커밋합니다.
- 노트 화면은 플로터와 같은 파일을 씁니다. 플로터에서 고친 뒤 `npm run pull`로 베껴 옵니다(목록은 `source/scripts/from-plotter.mjs`).
- `source/.env`의 Firebase 값은 웹앱이 브라우저에 내려보내는 공개 값입니다. 비밀번호나 비밀 키는 이 저장소에 두지 않습니다.
