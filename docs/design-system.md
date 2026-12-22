# Triplog 디자인 적용

공통 색상과 반응형 토큰 원본은 CLAUDE.md, 실행 스타일은 app/assets/scss/_tokens.scss입니다. 편집형 큰 제목과 얇은 구분선, 번호 체계, 넓은 비대칭 여백을 사용합니다. 지도와 경로는 차콜과 빨간 점 계열로 구분합니다.

추가 여행 사진이 없으므로 대체 스톡 사진이나 가상의 여행 비주얼을 사용하지 않았습니다. 사진 중심 최종 디자인은 실제 승인 사진이 들어온 뒤 추가 검토가 필요합니다. 현재 글꼴은 Pretendard가 설치된 경우 해당 글꼴을 사용하고 나머지는 시스템 글꼴로 표시합니다. 자체 호스팅 서브셋은 아직 포함하지 않았습니다.

AppLogo, AppAtlas, AppFlightList, AppEmpty, AppJourneyDetail, AppGallery는 이름과 역할이 대응됩니다. 템플릿 뒤에 TypeScript를 배치하고 BEM과 4칸 들여쓰기를 사용합니다. 시스템, 라이트, 다크를 지원합니다.
