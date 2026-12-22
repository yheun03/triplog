# 데이터 모델과 산출 기준

타입 원본은 app/types/archive.ts입니다. Trip은 id, title, status, visibility, startDate, endDate, countries, cities, description, flights를 가집니다. days는 Markdown에서 생성합니다. Photo는 id, tripId, src, width, height, alt, approved를 가집니다. Flight는 id, date, airline, number, status, departure, arrival, aircraft, seat, cabin을 사용합니다.

여행은 공개이며 published인 ID 중복 제거 결과입니다. 항공편은 completed인 ID 중복 제거 결과입니다. 등록번호가 없는 항공편은 기체 수집에서 제외합니다. 방문 국가와 도시는 여행의 명시된 국가와 도시만 집계합니다. 환승 공항은 방문으로 추정하지 않습니다.

여행 일수는 현지 달력 날짜의 양 끝을 포함합니다. 비행시간은 actualAt의 오프셋을 UTC로 환산한 차이입니다. 누락이면 null입니다. 예정 시간을 실제 시간에 섞지 않습니다. 화면의 총 실제 시간은 실제 시간이 확인된 구간의 부분 합계입니다.

대권거리의 지구 평균 반지름은 6371.0088km입니다. Haversine을 사용하며 실제 비행거리가 아닌 추정값입니다. 지도 연결선은 구면 보간이며 날짜 변경선에서 분할합니다. 기체나 항공사 통계는 필터 결과에 동기화됩니다.
