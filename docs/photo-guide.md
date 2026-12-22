# 사진 처리

```sh
npm run trip:import -- --trip 2026-example --source /path/to/photos --dry-run
npm run trip:import -- --trip 2026-example --source /path/to/photos
```

기본 가공 결과는 private/processed에 남습니다. 원본을 수정하거나 삭제하지 않습니다. EXIF를 출력에 복사하지 않고 회전을 보정한 WebP를 생성합니다. 원본 크기 이하 320, 768, 1440, 1920 폭을 사용하고 SHA-256 콘텐츠 식별자로 중복을 막습니다. HEIC 지원은 설치된 libvips의 디코더에 따라 달라집니다.

직접 사진 속 얼굴, 예약번호, 바코드와 개인 장소를 확인하고 공개가 승인된 원본만 별도 여행에 아래 명령으로 가져오세요.

```sh
npm run trip:import -- --trip 2026-example --source /path/to/approved --approved
```

이미 비공개로 처리한 해시의 승격은 자동 지원하지 않습니다. photos.json에서 해당 미승인 항목을 확인한 뒤 제거하고 승인된 원본으로 다시 가져옵니다. private 출력은 자동 삭제하지 않습니다.

alt를 실제 사진 설명으로 채우세요. 시간대가 확인되지 않으면 촬영일은 추정하지 않고 unclassified로 둡니다. 자동 일차 분류와 사진별 승인 UI는 제공하지 않습니다. photos.json의 출력 크기와 경로를 검토한 뒤 빌드하세요. EXIF 제거는 이미지 안에 찍힌 글씨를 제거하지 않습니다.
