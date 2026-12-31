# FETimes

디자인 시스템, AI, 프론트엔드, 디자인 트렌드, CSS, 접근성 소식을 중심으로 매일 아침 8시에 발행하는 소식지입니다.
AI가 글을 고르고 요약하며, 묶음과 이름도 그날 모인 내용에 맞춰 정합니다.
화면은 [tsryu.github.io](https://github.com/tsryu/tsryu.github.io)의 디자인을 그대로 씁니다.

https://tsryu.github.io/fetimes/

## 구조

- `src/`: 화면. 날짜마다 한 장이고, 제목을 누르면 요약이 펼쳐집니다.
- `public/issues/`: 발행한 호. 날짜별 JSON 파일이며 중복 확인의 기준이기도 합니다.
- `tools/sources.json`: 수집할 매체 목록. 여기에 추가하거나 빼면 다음 호부터 반영됩니다.
- `tools/publish.py`: 수집, 선별, 요약, 배포를 맡는 프로그램. 매일 PC에서 실행됩니다.
- `tools/hermes-plugin/`: Slack 알림 스레드에 글 번호를 남기면 요약이나 공유 문구를 답하는 Hermes 플러그인입니다.
- `.github/workflows/deploy.yml`: `main`에 올라오면 빌드해서 GitHub Pages에 배포합니다.

## 명령

```sh
yarn start                           # 화면 개발
python tools/publish.py --check      # 매체 점검
python tools/publish.py --dry-run    # 오늘 호를 만들기만 하고 배포하지 않음
python tools/publish.py --now        # 오늘 호를 바로 발행
```
