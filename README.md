# Triplog.

여행의 순간과 비행의 기록을 지도, 사진과 타임라인으로 탐색하는 개인 인터랙티브 여행 아카이브입니다. 은영환의 포트폴리오 브랜드와 빨간 점을 이어받아 Nuxt 정적 사이트로 구성했습니다.

[서비스](https://yheun03.github.io/triplog/) | [GitHub](https://github.com/yheun03/triplog)

![Triplog 홈 화면](docs/images/home.webp)

## 프로젝트 위치와 적용 기준

GitHub 프로젝트는 `/Users/eun/Desktop/GITHUB/`에서 관리하며 이 프로젝트의 실제 경로는 `/Users/eun/Desktop/GITHUB/triplog`입니다. 저장소 루트가 Nuxt 앱 루트입니다. 공통 개발 지침은 CLAUDE.md, 프로젝트별 내용은 이 문서와 docs에서 관리합니다.

별도 서버, DB, 로그인, 관리자, 외부 CMS와 유료 API가 없습니다. 운영 콘텐츠는 저장소 내부의 JSON, Markdown과 승인된 이미지입니다. 브라우저는 공개 콘텐츠를 열람하며 저장소에 기록을 작성하지 않습니다.

## 주요 화면

| 화면 | 기능 |
| --- | --- |
| Home | 실제 대표 사진 커버와 전환, 통계, 최근 비행과 사진 및 스토리 |
| Atlas | 국가, 도시, 항공편, 사진, 타임라인 모드, 필터와 지도 및 여행 재생 |
| Journeys | Grid, List, Timeline, 검색과 분류, 상세와 스크롤 지도 연동 |
| Flights | 항공편 검색과 상세, 현지 시각, 통계, 기체와 항공사 컬렉션 |
| Gallery | 사진 분류, 반응형 이미지, Lightbox와 키보드 및 Swipe |
| Passport | 실제 여행의 기념 스탬프, 페이지와 필터, SVG 저장 |
| Wrapped | 연도별 결산, 자동 및 수동 슬라이드, PNG와 URL 공유 |
| Stories | 정적 Markdown 이야기와 연결 항공 기록, 관련 프로젝트 |

한국어와 영어, Light와 Dark 및 System 테마를 지원합니다. 본문의 번역이 없으면 원문임을 안내합니다. [구현 상태와 콘텐츠 조건](docs/status.md)을 참고하세요.

## 데이터 현황

공개 여행은 12개이며 사진은 총 6,181장입니다. 녕니일기의 여행 글 73개를 12개 여행으로 묶었습니다. 본문은 핵심 동선과 기억할 장면을 짧게 요약하고, 자세한 내용은 일차별 블로그 링크로 안내합니다. 동일한 이미지 58개는 파일을 공유하므로 블로그 사진의 실제 파일은 6,162개입니다. 센다이 블로그 사진 292장과 기존 선별 사진 19장을 포함해 총 6,181개입니다.

도쿄, 유럽 3국, 상하이, 미서부, 대만, 싱가포르, 북유럽, 괌, 연변, 마쓰야마, 오사카와 센다이가 블로그 기반 기록입니다. 글자 수를 채우기 위해 본문을 늘리지 않으며, 센다이를 포함한 모든 여행에 짧은 일차 요약을 제공합니다. 사진은 하단 갤러리에서 볼 수 있습니다. 기존 사진 5,889장을 대조해 블로그 사진 3,145장과 센다이 사진 19장을 더 큰 원본으로 교체했습니다. 현재 파일보다 큰 원본을 확보하지 못한 2,725장은 유지합니다. 블로그 사진은 가로 최대 1920px를 기본으로 일부 2560px까지, 센다이는 최대 2560px의 고해상도 AVIF로 제공하며 EXIF를 제거했습니다. AI 업스케일은 적용하지 않았습니다. 촬영 일시를 확인할 수 없는 사진에는 임의의 날짜를 넣지 않았습니다. 동영상은 원문 링크에서 볼 수 있습니다.

센다이는 준비 글과 Day 1부터 Day 4까지 5개 원문을 반영했습니다. 기존 선별 사진 19개를 유지하고 블로그 사진 292개를 추가했으며 각 일차에 원문 링크를 연결했습니다. 블로그와 연결되지 않은 제주 왕복과 뉴욕 왕복 4편은 사용자 요청으로 제거해 비행 기록은 24개만 남겼습니다. 항공사는 7개, 등록번호가 있는 기체는 23대입니다. 예정편은 반영하지 않습니다. 원본 항공 스냅샷은 Clone Flighty 2026-10-22 기준이며 이후의 실시간 동기화는 없습니다.

방문 국가와 지역 13개, 도시와 지역 39곳은 실제 방문지 기준입니다. 환승과 계획만 했던 방문지는 집계하지 않습니다. 블로그 본문에서 언급한 항공편과 기존 스냅샷의 연결 항공편을 구분합니다. 여행 상세 지도는 블로그 지도 카드 584개의 좌표와 기존 확인 지점을 원문 순서대로 연결합니다. 경유, 외관 구경과 참고 장소도 포함하므로 실제 이동 경로와 다를 수 있습니다. 각 places.json의 coordinateSource에 원문 또는 좌표 출처를 남깁니다. 항공 경로는 연결된 기존 기록을 사용합니다. [블로그 반영 기준](docs/blog-import.md)과 [전체 반영 수량](docs/blog-content-inventory.json)을 참고하세요.

Goodbye Asiana는 개인 회고 원문이 필요한 초안입니다. 데모 여행 101개는 별도 검사 작업 공간에만 생성합니다.

## 실행과 검사

Node.js 24.19.0을 기준으로 하며 .nvmrc와 engines를 사용합니다. 기존 프로젝트의 전역 환경을 변경하지 마세요.

```sh
cd /Users/eun/Desktop/GITHUB/triplog
nvm install
nvm use
npm ci
npm run dev
```

개발 서버는 로컬호스트의 http://127.0.0.1:3000/triplog/ 에서 실행합니다.

```sh
npm run check
npm test
npm run generate
npx playwright install chromium webkit
npm run test:e2e
npm run test:fixtures
npm run test:webkit
npm run deploy
```

check는 타입, ESLint와 공개 콘텐츠 검사, build는 Nuxt 운영 빌드, generate는 GitHub Pages 정적 생성과 용량 검사입니다. deploy는 검사, 단위 테스트와 정적 생성 후 gh-pages에 게시합니다. main push CI는 검사만 수행하므로 수동 배포와 중복되지 않습니다. 실제 검증 기록은 [verification.md](docs/verification.md)에 있습니다.

## 구조와 데이터 흐름

- app/pages: 정적 및 동적 경로의 화면 연결
- app/components/common: 공통 UI와 기능별 화면 구성
- app/store: 공유 UI 상태
- app/assets/scss: 포트폴리오 기반 토큰과 반응형 SCSS
- app/utils: 통계와 지리 계산
- content/trips: 여행별 JSON, Markdown, 사진과 공개 장소 메타데이터
- content/stories: 특별 콘텐츠 원문
- data/archive.json: 생성한 공개 요약
- data/details: 지연 로딩하는 여행별 생성 데이터
- data/photos.json: 갤러리에서 로드하는 공개 사진 메타데이터
- scripts: 등록과 가져오기, 검사, 이미지, OG와 크기 보고
- tests: 단위, 운영 브라우저, 격리 데모와 WebKit 검사
- public: 승인된 출력 이미지, 자체 호스팅 지도와 폰트

원본을 수정한 뒤 content:check로 생성 파일을 갱신합니다. 생성 파일을 직접 편집하지 않습니다. private, originals, imports와 .worklog는 Git 제외 대상입니다. 새 여행 초안도 기본적으로 Git에서 제외하며 공개 전환 명령으로 검증 후 해제합니다.

## 유지보수

[콘텐츠 등록과 대표 여행 및 스토리](docs/content-guide.md), [사진과 최적화](docs/photo-guide.md), [Flighty CSV와 JSON](docs/flight-import.md), [데이터와 통계 기준](docs/data-model.md), [디자인](docs/design-system.md), [배포](docs/deployment.md)를 참고하세요.

```sh
npm run trip:add
npm run trip:import -- --trip ID --source /path/to/photos --dry-run
npm run trip:publish -- --trip ID
npm run trip:validate
npm run trip:stats
npm run flight:import -- /path/to/flights.json --dry-run
```

## 개인정보와 권리

위치 권한과 개인정보를 수집하지 않습니다. 테마와 목록 보기 같은 UI 설정만 localStorage에 저장하며 원본 기록은 브라우저 저장소에 의존하지 않습니다. 예약번호, 메모와 동행자 정보는 항공 가져오기의 허용 필드에서 제외합니다. 사진은 EXIF를 제거해 가공하며 이미지에 찍힌 개인정보와 얼굴은 직접 검토해야 합니다.

전체 저장소에 오픈소스 라이선스를 부여하지 않습니다. 소스와 개인 콘텐츠를 허가 없이 재사용하지 마세요. Natural Earth는 공개 도메인, 공항 데이터는 CC BY 4.0, 항공사 파생 데이터베이스는 ODbL 1.0 / DbCL, Pretendard는 OFL입니다. 각 외부 데이터의 권리는 [sources.md](docs/sources.md)에 따릅니다. 항공사 로고와 제3자가 촬영한 기체 사진은 재사용 권리 확인 전에는 포함하지 않습니다.

실제 iOS 기기와 화면낭독기 전체 감사는 자동 검사와 별개입니다. 지도는 실제 비행 궤적이나 도로 경로가 아닌 대권 및 방문 순서 연결선입니다. HEIC는 설치된 디코더의 지원 범위에 따릅니다.
