# 여행과 스토리 콘텐츠 관리

## 여행 생성과 공개

```sh
npm run trip:add
```

질문에 답하면 content/trips/연도/slug 아래에 index.json, 전체 일차 Markdown, photos.json과 places.json이 생성됩니다. 항상 draft 상태로 시작하며 새 폴더의 .gitignore로 원본 초안의 Git 추적도 차단합니다. 비영문 제목은 안전한 영문 기본 slug를 제안하므로 알아보기 좋은 이름으로 변경하세요.

날짜와 도시, 국가, 연결 항공편을 확인하고 일자별 Markdown을 편집합니다. 핵심 동선과 기억할 장면만 짧게 요약하고, 글자 수를 채우기 위해 늘리지 않습니다. 상세 내용은 일차별 블로그 링크로 안내하고 사진은 갤러리에서 제공합니다. Markdown의 직접 HTML과 위험한 링크는 허용하지 않습니다. 본문의 # 제목은 페이지 안에서 h2로 표시됩니다. 사진 속 얼굴, 예약번호와 개인 장소의 공개 범위도 직접 검토하세요.

```sh
npm run trip:import -- --trip 2026-example --markdown /path/to/day.md --day day-01 --replace
```

--replace가 없으면 기존 Markdown을 덮어쓰지 않습니다. --dry-run으로 쓰기 없이 확인할 수 있습니다.

준비가 끝나면 index.json의 status를 published, visibility를 public으로 설정하고 공개 전환 명령을 실행합니다.

```sh
npm run trip:publish -- --trip 2026-example
npm run content:check
npm run generate
```

전체 공개 검증을 통과해야 초안의 Git 제외를 해제합니다. git diff로 실제 공개 내용을 확인한 다음 커밋합니다. 승인되지 않은 사진이나 비공개 기록을 public에 옮기지 마세요.

## 비공개 초안 미리보기

```sh
npm run trip:preview -- --trip 2026-example
```

여행을 `.worklog/draft-preview/ID`에 복사해 기존 화면으로 정적 생성하고, 로컬호스트 4180 포트에서 엽니다. `--port 4181`로 포트를 바꾸거나 `--build-only`로 생성만 할 수 있습니다. 이 명령은 배포와 푸시를 실행하지 않습니다.

초안의 사진은 `private/processed/ID`에서 읽으며 원본 index.json의 draft/private와 사진의 approved:false를 유지합니다. 렌더링용 복사본만 공개 상태로 바꾸므로 생성된 `.worklog` 결과물을 배포하지 마세요. 미리보기에는 noindex를 적용합니다. 공개 승인 전 초안은 Git 제외 상태로 보관하며, 공개 전환은 위의 trip:publish 절차를 따릅니다.

## index.json 예시

아래는 형식 설명용이며 개인의 실제 여행 기록이 아닙니다.

```json
{
    "id": "2026-example",
    "title": "여행 제목",
    "status": "draft",
    "visibility": "private",
    "startDate": "2026-01-01",
    "endDate": "2026-01-02",
    "countries": ["JP"],
    "cities": ["도시명"],
    "description": "작성한 여행 소개",
    "flights": [],
    "timeZone": "Asia/Tokyo",
    "currency": "JPY",
    "season": "winter",
    "companion": "solo",
    "type": "international",
    "continent": "AS",
    "cover": "공개 사진 ID",
    "featured": false,
    "memorable": false,
    "days": [{ "id": "day-01", "date": "2026-01-01", "blocks": [] }]
}
```

대표 여행은 featured, 주관적인 올해의 여행은 memorable, 대표 사진은 여행지 풍경이나 랜드마크가 보이는 공개 사진을 직접 골라 cover에 사진 ID를 지정하고, 해당 사진의 featured를 true로 맞춥니다. 공항, 라운지나 첫 번째 사진을 자동으로 대표 사진으로 사용하지 않습니다. 영어 도시명은 englishName, 원어 표기는 nativeName, 마무리 글은 epilogue, 원문 링크는 blog를 사용합니다. 등록된 값이 없는 필터는 화면에서 생략합니다.

## 장소와 블록

places.json의 장소는 id, name, city, country, lat, lng, day, order, public을 사용합니다. 좌표를 확인한 공개 문서 링크는 coordinateSource에 기록합니다. 원문에 공개된 장소나 좌표를 확인한 지점을 입력하고 public을 true로 명시해야 지도에 포함됩니다. 블로그에 이미 공개된 지도 장소는 사용자 요청 범위에 따라 원문 좌표와 함께 등록합니다. 블로그에 없는 개인 위치를 추정하지 않습니다.

days의 blocks는 text, quote, photo, panorama, pair, asymmetric, slideshow, place, flight, tip, cost, stay, food, link, divider를 지원합니다. 사진은 photos 배열에 사진 ID, 장소는 placeId, 항공편은 flightId를 연결합니다. text와 title은 일반 문자열이며 링크는 HTTPS만 사용합니다. 비용은 amount와 currency로 표시합니다.

## 스토리

content/stories/slug/index.json에 id, title, description, date, status, visibility를 설정하고 body.md를 작성합니다. 공개 조건은 여행과 동일합니다. airline, trips, cover, externalUrl을 지정하면 해당 항공 기록과 여행, 외부 아카이브를 연결합니다.

Goodbye Asiana 초안은 원문을 작성하기 전까지 공개하지 마세요. 영어 번역이 없는 본문은 원문으로 안내합니다. 새 콘텐츠 폴더는 자동 검색하며 Vue 코드나 수동 import를 추가하지 않습니다.
