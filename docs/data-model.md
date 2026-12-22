# 데이터 모델과 산출 기준

타입 원본은 app/types/archive.ts입니다. Trip은 id, title, status, visibility, startDate, endDate, countries, cities, description, flights를 가집니다. days는 Markdown에서 생성합니다. Photo는 id, tripId, src, width, height, alt, approved를 가집니다. Flight는 id, date, airline, number, status, departure, arrival, aircraft, seat, cabin을 사용합니다.

여행은 공개이며 published인 ID 중복 제거 결과입니다. 항공편은 completed인 ID 중복 제거 결과입니다. 등록번호가 없는 항공편은 기체 수집에서 제외합니다. 방문 국가와 도시는 여행의 명시된 국가와 도시만 집계합니다. 환승 공항은 방문으로 추정하지 않습니다.

여행 일수는 현지 달력 날짜의 양 끝을 포함합니다. 비행시간은 actualAt의 오프셋을 UTC로 환산한 차이입니다. 누락이면 null입니다. 예정 시간을 실제 시간에 섞지 않습니다. 화면의 총 실제 시간은 실제 시간이 확인된 구간의 부분 합계입니다.

대권거리의 지구 평균 반지름은 6371.0088km입니다. Haversine을 사용하며 실제 비행거리가 아닌 추정값입니다. 지도 연결선은 구면 보간이며 날짜 변경선에서 분할합니다. 기체나 항공사 통계는 필터 결과에 동기화됩니다.

## 생성 데이터 분리

content:check는 원본을 검증한 뒤 공개 요약을 data/archive.json, 전체 사진 메타데이터를 data/photos.json, 여행별 본문과 사진을 data/details/ID.json으로 생성합니다. 생성 파일은 직접 편집하지 않습니다. 홈은 여행 본문 전체와 전체 사진 메타데이터를 가져오지 않으며 상세와 갤러리에서 해당 데이터를 지연 로드합니다.

Place는 public=true인 장소만 포함합니다. 일자별 blocks와 places의 참조를 검사하며 공개 이미지에 ALT, 실제 크기와 파일이 있어야 합니다. 초안과 비공개 데이터, 승인되지 않은 이미지 파일은 운영 출력에서 제외합니다.

결산의 여행 횟수는 시작 연도 기준입니다. 여행 일수는 해당 연도의 달력 범위와 겹치는 부분만 계산합니다. 좌석 위치는 검증 출처가 있을 때만 분류하며 좌석 문자만으로 창가나 복도를 추정하지 않습니다.
