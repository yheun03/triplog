# Flighty 항공 기록 가져오기

## 기존 JSON

```sh
npm run flight:import -- /path/to/clone-flighty/src/data/temp/flights.json --dry-run
npm run flight:import -- /path/to/clone-flighty/src/data/temp/flights.json
```

기존 스냅샷의 completed 상태를 사용하며 오늘 날짜로 상태를 재계산하지 않습니다. 초기 공개 28편은 사용자가 날짜, 공항, 편명, 시각, 기종, 등록번호, 좌석과 클래스 공개를 승인한 범위입니다. 예약번호, 메모, 동행자는 허용 필드에서 제외합니다.

기존 ID의 사용자 수정값과 등록번호는 보존하고 차이는 검토 대상으로 출력합니다. 원본에서 사라진 항공편도 자동 삭제하지 않습니다. 완전히 같은 ID 중복은 오류로 처리합니다. 업데이트 뒤 git diff를 검토하세요.

## Flighty CSV

```sh
npm run flight:import -- /path/to/FlightyExport.csv --dry-run
npm run flight:import -- /path/to/FlightyExport.csv --completed /path/to/confirmed-flight-ids.json
```

CSV의 Status가 completed이거나 --completed JSON 배열에서 사용자가 확인한 ID만 반영합니다. 기본 Flighty CSV에 완료 여부가 없으면 날짜나 실제 시각만으로 탑승 완료를 추정하지 않습니다. ID는 항공사 IATA, 편명, 날짜를 소문자 하이픈으로 연결합니다. 예: ke-1269-2017-05-31.

Date, Airline, Flight, From, To, Gate Departure/Arrival (Scheduled/Actual), Aircraft Type Name, Tail Number, Seat, Cabin Class, Canceled를 읽습니다. 기존 기준 정보의 ICAO 항공사 코드는 IATA로 연결합니다. PNR과 Notes 및 동행자 정보는 가져오지 않습니다.

오프셋 없는 현지 시각은 공항의 IANA 시간대로 변환합니다. 서머타임 중복 시각과 존재하지 않는 시각은 null로 두며 .worklog/flight-review.json에 검토 사유를 남깁니다. 공항 기준 정보가 없으면 가져오기를 중단합니다. 기존 프로젝트를 수정하거나 다시 전송하지 않는 단방향 로컬 도구입니다.
