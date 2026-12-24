# 출처와 참고 범위

기존 저장소는 임시 읽기 전용 clone에서 README, Vue와 데이터 구조를 확인했습니다. 기존 원격과 배포 설정은 수정하지 않았습니다.

- [yheun03.github.io](https://github.com/yheun03/yheun03.github.io): README, SCSS 토큰과 배포 방식. 공통 브랜드 토큰을 적용했습니다.
- [clone-flighty](https://github.com/yheun03/clone-flighty): 실제 제공 CSV에서 변환된 공개 항공 기록과 공항, 항공사 스냅샷. 2026-10-22 기준 completed 28편에서 시작했으며, 이후 사용자 요청으로 블로그와 연결되지 않은 제주와 뉴욕 왕복 4편을 제거해 현재 24편을 사용합니다. 미래 항공편은 제외했습니다.
- [sunseat](https://github.com/yheun03/sunseat) (이전 flight-shade): 대권 경로, 시간대, 공유와 모바일 패널 설계를 확인했습니다. 실시간 동기화하지 않습니다.
- [planearby](https://github.com/yheun03/planearby): 지도와 기체 패널을 참고했습니다. 위치 요청과 실시간 항공기 API를 가져오지 않았습니다.
- [airplan](https://github.com/yheun03/airplan) (이전 flight-scheduler): Nuxt 정적 구조와 검사, 배포 패턴을 참고했습니다.
- [clone-asiana](https://github.com/yheun03/clone-asiana): 공개 아카이브의 범위를 확인했습니다. 개인 회고는 창작하지 않았습니다.
- [airbook](https://github.com/yheun03/airbook) (이전 flight-booking), [packping](https://github.com/yheun03/packping): 공개 저장소 존재를 확인했습니다. jetlag는 조회되지 않았습니다. 미확인 서비스 링크를 노출하지 않았습니다.

국가 경계는 [Natural Earth 110m](https://www.naturalearthdata.com/about/terms-of-use/) 공개 도메인입니다. nvkelso/natural-earth-vector의 ne_110m_admin_0_countries.geojson을 자체 호스팅하며 데이터 변경은 없습니다.

공항 데이터는 Aashish Vanand / airport-data-js의 CC BY 4.0 데이터에서 필요한 20개 공항을 추렸습니다. [원본](https://github.com/aashishvanand/airport-data-js), [라이선스](https://creativecommons.org/licenses/by/4.0/). 필드 구조와 좌표, IANA 시간대는 유지했습니다.

항공사 기준 데이터는 [OpenFlights](https://openflights.org/data.php)의 ODbL 1.0 / DbCL 파생 데이터베이스이며 data/airlines.json도 같은 조건으로 제공합니다. 원본은 [Clone Flighty](https://github.com/yheun03/clone-flighty)의 공개 기준 데이터 스냅샷입니다. 소스코드 전체의 라이선스로 확대 적용하지 않습니다.

로고와 개인 콘텐츠에 다른 데이터의 라이선스를 확대 적용하지 않습니다. 항공사 로고와 제3자가 촬영한 기체 사진은 권리 확인 전에는 가져오지 않았습니다.

디자인 방향 검토에는 Apple iPhone 제품 페이지의 제목과 섹션 위계, Flighty의 항공 정보 우선순위, National Geographic Travel의 사진과 기사 계층, Airbnb의 목적별 탐색을 참고했습니다. Google Earth는 현재 문서 접근 환경에서 지원되지 않는다는 화면을 반환했고 Awwwards 여행 페이지는 접근에 실패했으므로 실제 화면을 검토했다고 기록하지 않습니다. Apple Photos Memories의 앱 화면도 검증하지 않았습니다. 서비스 자산은 복사하지 않았습니다.

아이콘은 [Lucide](https://lucide.dev/)의 [Vue 패키지](https://www.npmjs.com/package/@lucide/vue)를 사용하며 [ISC 라이선스](https://github.com/lucide-icons/lucide/blob/main/LICENSE)를 따릅니다.

Pretendard는 공식 [orioncactus/pretendard](https://github.com/orioncactus/pretendard)의 커밋 7aeb0698819be2b4097dae8ec8fe6a795e5cf3ae에서 가져왔습니다. public/fonts/OFL.txt를 함께 제공하며 Unicode 서브셋 바이너리는 변경하지 않았습니다. CSS의 font-display만 optional로 조정했습니다. 워드마크는 해당 글꼴의 700 굵기 윤곽에서 제작했습니다.

여행 상세 지도는 본문에 명시된 공개 명소와 도시 기준점을 일차와 본문 순서로 연결합니다. 좌표는 Wikipedia GeoData와 연결된 Wikidata의 지리 좌표에서 확인했으며, 각 places.json의 coordinateSource에 해당 문서나 항목을 기록합니다. 도시 기준점은 이름에서 구분하며 정확한 입장 위치나 실제 도로 이동 경로를 뜻하지 않습니다. 좌표를 확인하지 못한 장소, 숙소와 사적 장소는 추가하지 않았습니다. 기존의 센다이와 오사카 도시 좌표는 본문에서 위치와 순서를 확인한 공개 명소로 교체했습니다.

상세 배경 지도는 [OpenFreeMap](https://openfreemap.org/quick_start/)의 Liberty 스타일과 OpenMapTiles, OpenStreetMap 데이터를 사용합니다. 지도 안에 제공자와 [OpenStreetMap 저작권](https://www.openstreetmap.org/copyright) 링크를 표시합니다. 상세 지도 연결이 실패하면 기존의 자체 호스팅 Natural Earth 배경에서 방문 지점과 연결선을 유지합니다. 세계지도와 항공 상세의 배경은 기존 방식을 유지합니다.

녕니일기 여행 카테고리의 본문 68개와 사진 전체는 작성자인 사용자가 Triplog 반영과 공개를 승인했습니다. 각 일차에 원문 링크를 연결하며 반영 수량은 docs/blog-content-inventory.json에 기록합니다. 네이버 메뉴와 광고 및 댓글, 외부 미리보기 문구는 가져오지 않았고 동영상은 원문에서 볼 수 있습니다.
