# 항공 기록 가져오기

```sh
npm run flight:import -- /path/to/clone-flighty/src/data/temp/flights.json --dry-run
npm run flight:import -- /path/to/clone-flighty/src/data/temp/flights.json
npm run content:check
```

JSON 변환기를 제공합니다. Flighty CSV 직접 파서는 아직 없습니다. 기존 Clone Flighty에서 변환된 JSON을 사용합니다. completed이며 취소와 동행자 기록이 아닌 항공편만 허용합니다. 날짜 비교로 예정편을 승격하지 않습니다.

예약번호와 메모는 허용 필드에 포함하지 않습니다. 항공편 ID 중복은 오류입니다. 공항 좌표와 시간대는 data/airports.json에 있어야 합니다. 가져오기 후 공항 유효성 검사와 실제 시각의 출처를 확인하세요. 기존 ID의 사용자 수정값은 보존하고 차이가 있으면 검토 대상으로 출력합니다. 원본에서 사라진 항공편은 자동 삭제하지 않습니다. 명령은 data/flights.json을 갱신하므로 실행 전 Git 차이를 확인하고 원본을 보관하세요.
