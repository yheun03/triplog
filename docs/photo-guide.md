# 사진 등록과 최적화

```sh
npm run trip:import -- --trip 2026-example --source /path/to/photos --dry-run
npm run trip:import -- --trip 2026-example --source /path/to/photos
```

기본 가공 결과는 private/processed에 보관합니다. 원본은 수정하거나 삭제하지 않습니다. EXIF를 출력에 복사하지 않고 회전을 보정한 WebP를 생성합니다. 회전 후 원본 크기를 기준으로 320, 768, 1440, 1920 폭 중 필요한 크기만 사용하며 업스케일하지 않습니다. --hero 옵션은 최대 2560 폭을 허용합니다. HEIC는 설치된 libvips 디코더에 따라 지원 여부가 달라집니다.

SHA-256 콘텐츠 식별자로 중복을 방지합니다. 기존 사진의 ALT는 다시 실행해도 보존합니다. 공개 승인을 받은 파일만 아래 명령으로 처리하세요. 기존 비공개 가공 결과도 같은 ID로 승격하며 중복 등록하지 않습니다.

```sh
npm run trip:import -- --trip 2026-example --source /path/to/approved --approved
```

photos.json의 alt를 실제 사진 설명으로 작성합니다. city, country, category, featured, 공개 가능한 camera 정보를 필요에 따라 추가합니다. 정확한 GPS, 기기 일련번호와 소유자 이름은 사용하지 않습니다. 출력 메타데이터 제거는 이미지에 찍힌 글씨나 얼굴을 제거하지 않으므로 직접 검토해야 합니다.

시간대가 EXIF에 없으면 여행의 명시된 timeZone 또는 --timezone Asia/Tokyo 같은 옵션이 필요합니다. 서머타임 중복 시각과 확인할 수 없는 날짜는 추정하지 않고 unclassified로 둡니다. .worklog/image-import.json에서 원본과 출력 크기, 절감량 및 미분류 ID를 확인합니다. 원본 날짜를 확인한 뒤 photos.json에서 촬영일과 classification을 보완하세요.

공개 검사는 승인된 여행과 사진이 참조하지 않는 public/images/trips 파일을 발견하면 중단합니다. 초안 사진이 운영 결과물에 우연히 포함되지 않도록 하는 검사입니다. 원본과 private 폴더는 Git에 추가하지 않습니다.

## 기존 사진 화질 개선

전체 사진 5,889장을 대조해 블로그 사진 3,145장과 센다이 사진 19장을 더 큰 원본으로 교체했습니다. 현재 파일보다 큰 원본을 확보하지 못한 2,725장은 유지합니다. 블로그 사진은 가로 최대 1920px를 기본으로 일부 2560px까지, 센다이는 최대 2560px의 고해상도 AVIF로 제공하며 EXIF를 제거했습니다. AI 업스케일은 적용하지 않았습니다.

[사진별 적용 결과](photo-quality-upgrade.json)를 참고하세요. 기존 사진 ID와 설명, 배치 순서는 유지하며 본문 이미지 참조와 반응형 메타데이터를 함께 갱신했습니다.

## 센다이 블로그 사진 추가

2026-12-31에 준비 글과 Day 1부터 Day 4까지 5개 글의 사진 292개를 추가했습니다. 기존 선별 사진 19개는 유지합니다. 새 사진은 블로그에서 제공하는 게시 해상도를 업스케일하지 않고 320px WebP 썸네일과 AVIF 본문 크기로 변환했으며 EXIF를 제거했습니다. 촬영일과 시각을 확인할 수 없어 null로 두고 해당 일차에만 분류했습니다. 현재 전체 사진은 6,181개입니다.
