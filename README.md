# Triplog.

여행의 순간과 비행의 기록을 지도, 사진과 타임라인으로 탐색하는 개인 여행 아카이브입니다. 은영환의 포트폴리오 브랜드에서 공통 토큰과 빨간 점을 이어받았습니다.

[서비스](https://yheun03.github.io/triplog/) | [GitHub](https://github.com/yheun03/triplog)

![Triplog 홈 화면](docs/images/home.webp)

## 적용 기준

Nuxt 4, Vue 3, TypeScript, SCSS, MapLibre로 정적 HTML을 생성합니다. 이 저장소 루트가 앱 루트이며 client 폴더를 중복 생성하지 않습니다. 서버, 데이터베이스, 로그인과 콘텐츠 저장 API는 없습니다. 공통 지침은 CLAUDE.md 한 곳에서 관리합니다. 정적 콘텐츠에는 API 계층을 만들지 않습니다.

## 프로젝트 위치

GitHub 프로젝트는 `/Users/eun/Desktop/GITHUB/` 아래에서 관리합니다. Triplog의 경로는 `/Users/eun/Desktop/GITHUB/triplog`입니다.

## 실행

Node.js 26.15.1에서 검증합니다. 전역 Node 설정을 바꾸지 말고 버전 관리자를 사용하세요.

```sh
nvm install
nvm use
npm ci
npm run dev
```

개발 주소는 http://localhost:3000/triplog/ 입니다.

```sh
npm run check
npm test
npm run generate
npx playwright install chromium
npm run test:e2e
npm run deploy
```

build는 Nuxt 운영 빌드, generate는 GitHub Pages에 필요한 정적 빌드입니다. deploy는 검사와 테스트 후 gh-pages 브랜치에 게시합니다. main push CI는 검사만 수행하므로 중복 배포하지 않습니다.

## 화면

Home, Atlas, Journeys, Flights, Gallery, Passport, Wrapped, Stories를 한국어와 영어로 제공합니다. 항공편 상세는 ID별 정적 HTML로 생성됩니다. 사진과 여행 본문이 없는 메뉴에는 빈 화면을 제공합니다. 가짜 여행이나 사진은 포함하지 않습니다.

실제 제공 기능은 항공편 검색, 연도와 항공사 필터, URL 필터 공유, 기체 등록번호별 집계, 현지 시간과 한국 시간, 대권 경로, 2D와 Globe, 지도 확대와 초기화, 클립보드 공유, 시스템 테마입니다. 여행 등록 도구와 Markdown 본문 렌더링, 사진 비공개 가공과 공개 승인 출력, 기본 갤러리 모달이 포함되어 있습니다.

요청 전체가 구현 완료된 상태는 아닙니다. [구현 범위와 제한](docs/status.md)을 반드시 확인하세요.

## 데이터

초기 항공 기록은 Clone Flighty의 2026-10-22 스냅샷 중 completed인 28편입니다. 예정 4편은 날짜가 지나도 변환하지 않습니다. 여행은 항공편만으로 추정하지 않습니다. 공개 여행 0건, 사진 0장입니다. 방문 국가와 도시는 여행 콘텐츠가 확인되기 전에는 0으로 표시합니다. 공항과 방문 도시는 서로 다른 개념입니다.

원본 콘텐츠는 content/trips, 비행은 data/flights.json, 공항과 항공사는 data에 있습니다. scripts/content.mjs가 공개 콘텐츠만 data/archive.json으로 컴파일합니다. data/archive.json은 생성 파일이므로 직접 수정하지 않습니다. private, originals, imports 폴더는 Git 제외 대상입니다. 원본을 public에 복사하지 마세요.

## 구조

- app/pages: 라우트와 페이지 구성
- app/components/common: 공통 로고, 지도, 목록, 여행기, 사진 모달
- app/assets/scss: 공통 토큰과 반응형 스타일
- app/utils/statistics.ts: 공통 통계
- content/trips: 연도와 여행별 JSON, Markdown
- data: 확인된 공개 스냅샷과 빌드용 콘텐츠
- scripts: 여행 등록, 이미지 처리와 가져오기
- tests: 단위와 실제 Chromium 검사
- public/maps: 자체 호스팅 국가 경계

## 유지보수

[콘텐츠 관리](docs/content-guide.md), [사진 처리](docs/photo-guide.md), [Flighty 가져오기](docs/flight-import.md), [데이터 모델](docs/data-model.md), [디자인](docs/design-system.md), [배포](docs/deployment.md)를 참고하세요.

## 권리와 개인정보

전체 저장소에 오픈소스 라이선스를 부여하지 않습니다. 소스와 개인 여행 콘텐츠를 허가 없이 재사용하지 마세요. 외부 데이터의 권리는 [출처](docs/sources.md)에 따릅니다. Natural Earth는 공개 도메인, 공항은 CC BY 4.0, 항공사 파생 데이터베이스는 ODbL 1.0 / DbCL입니다. 항공사 로고와 타인의 사진은 포함하지 않았습니다.

위치 권한과 개인정보를 수집하지 않습니다. 지도는 자체 호스팅 GeoJSON만 사용합니다. localStorage에는 ui:theme만 저장하며 저장소 접근이 차단되어도 공개 콘텐츠를 읽을 수 있습니다. 공유는 현재 URL을 클립보드로 복사합니다. 원본의 예약번호, 메모, 동행자 정보는 가져오지 않습니다.

## 지원 환경

최신 Chromium을 Playwright로 검사합니다. Safari와 iOS 실기기 검증은 아직 수행하지 않았습니다. WebGL을 사용할 수 없으면 지도 대신 안내를 제공하고 항공 목록으로 탐색합니다. Lighthouse 수치는 측정 기록이 있는 경우에만 별도로 보고합니다.
