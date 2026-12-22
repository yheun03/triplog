# 배포

저장소: yheun03/triplog, 소스 main, 산출물 gh-pages입니다. Nuxt baseURL은 /triplog/이며 정적 출력은 .output/public입니다. 기본 배포는 수동 npm run deploy 한 가지입니다. CI는 main push에 검사, 테스트와 정적 생성만 수행합니다.

```sh
npm run deploy
```

GitHub Pages 설정은 gh-pages 브랜치의 / 루트를 사용합니다. 첫 배포 뒤 해당 신규 저장소만 설정합니다. 다른 저장소와 기존 사이트 설정을 바꾸지 않습니다. 배포 전 git diff와 git ls-files로 원본 사진, 비공개 데이터와 인증값을 검사하세요.

배포 후 실제 URL의 홈, 영어 페이지, 항공편 상세 직접 접근과 새로고침, GeoJSON, 아이콘, sitemap.xml, robots.txt, 알 수 없는 URL의 404를 검사합니다. 정적 호스팅 특성상 알 수 없는 URL은 404.html에서 처리합니다.

공식 GitHub Pages 제한 문서에서 게시 사이트 최대 1GB, 소스 저장소 권장 1GB, 월 대역폭 소프트 한도 100GB를 확인했습니다. 사진 추가 후 .output/public과 저장소 용량을 다시 확인하세요. [공식 제한](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)

## 최초 배포 확인

2026-12-22에 main 푸시, npm run deploy, 실제 Pages 공개와 운영 URL 검증을 완료했습니다. Pages의 실제 source는 gh-pages / 입니다. 검증 workflow와 GitHub Pages 배포 workflow 모두 success를 확인했습니다. 자세한 항목은 verification.md를 참고하세요.
