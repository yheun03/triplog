# 콘텐츠 관리

`npm run trip:add`를 실행하고 질문에 답합니다. 영문 slug는 직접 확인합니다. 생성 상태는 항상 draft입니다. content/trips/연도/slug/index.json과 day-01.md, photos.json, places.json이 생성됩니다.

일자별 Markdown을 day-02.md 형식으로 추가하면 이름순으로 읽습니다. 일반 제목, 본문, 인용문, 목록, 이미지와 링크를 지원합니다. HTML 직접 삽입은 비활성화되어 있습니다. 영어 번역이 없는 여행기는 한국어 원문입니다.

index.json의 status를 published, visibility를 public으로 바꾸면 공개 대상이 됩니다. 공개 전 날짜, 국가, 도시, 본문과 사진의 개인정보를 검토하세요. 사진은 approved=true인 항목만 공개 목록에 반영됩니다.

`npm run content:check`로 검증하고 `npm run generate`로 반영합니다. 새 폴더는 자동 검색하므로 import 문을 추가할 필요가 없습니다. 본문 수정은 해당 Markdown을 수정합니다. 비공개 데이터는 Git에 추가하지 말고 private에 원본을 보관하세요.

대표 여행과 스토리 편집 기능은 현재 미구현입니다. 기존 항공편만으로 여행 기간이나 방문을 생성하지 않습니다.
