# HQ 캐릭터 제작 및 사용 기록

2027-01-01 · v328 · 배포용 원본 대조 기준 2c48add84d10a7ec643d1a1df397525c163e3eac

## 제작 이력

- 꽃핀을 단 인물과 갈색 머리 인물, 몽글이는 제작자가 Codex로 직접 생성했다고 확인했다. 아래 파일은 저장소에서 확인한 배포본이다. 최초 생성 날짜, 사용 계정의 계약 유형, 원본 프롬프트, 입력 이미지 및 외부 도구의 이용 조건은 확인되지 않았다.
- 몽글이는 살구빛 털과 처진 귀가 있는 강아지다. 이번 버전에서 정면 대기 자세에 남색 삼각 목장식과 금빛 단추를 추가했다. 원본 이미지는 유지한다.
- 잎콩이는 이번 버전에서 도형과 코드로 만든 새다. 청록색 몸, 크림색 배, 두 잎 깃, 살구색 부리와 나뭇잎 지붕 둥지를 사용한다. 외부 이미지나 기존 캐릭터의 프레임을 사용하지 않는다. 걷기, 눈 깜빡임, 호흡과 잠든 자세는 features/room-motion.js의 leafbean, 목장식은 mongleCharm, 둥지는 features/interior-catalog.js의 leafbeanHouse가 원본이다.
- 이전 동반 동물의 이미지와 표시 이름은 현행 배포에서 제외한다. 옛 설정 키는 가구 위치 및 휴식 상태를 이전하는 데만 읽는다. 과거 Git 이력은 보존된다.
- avatar-modern.png는 별도의 구형 금발 이미지다. 현재 주인공 선택에 쓰이지 않지만 기존 코드가 미리 불러온다. 출처 미확인으로 새 앱에 포함할 자산에서 제외한다.

## 사용 범위

[OpenAI 개인 약관](https://openai.com/policies/terms-of-use/)과 [서비스 계약 4조](https://openai.com/policies/services-agreement/)에 따르면 관련 법률이 허용하는 범위에서 OpenAI와의 관계상 출력물은 각각 사용자 또는 계약 고객에게 귀속된다. 조직의 계약으로 생성했다면 개인 프로젝트에 사용할 권한을 별도로 확인한다. [서비스별 약관 4조](https://openai.com/policies/service-terms/)에 따라 코드 생성 결과에는 제3자 라이선스가 적용될 수 있다.

이 문서는 외부 이용자에게 재배포 권리를 부여하지 않는다. 출력물의 유일성, 제3자 권리 비침해, 독점 저작권이나 상표 등록 가능성을 보증하지 않는다. [한국저작권위원회 안내서](https://www.copyright.or.kr/eng/doc/etc_pdf/Guide_to_Copyright_Registration_for_Generative_AI-Assisted_Works.pdf)에 따라 사람이 창작적으로 선택하고 수정한 부분을 따로 기록한다.

## 배포본 식별표

| 저장소 경로 | Git blob SHA |
|---|---|
| assets/avatar-cute-stand.webp | d5c2c18299e163714f7d3ff04b65fe290c9b51e3 |
| assets/avatar-cute-sit.webp | b539fa0354d65115c3d246f3105f74e6bcb4760c |
| assets/avatar-cute-lie.webp | 11f1b96c9a3ec77d7c15a3bfdb01534ec32b3558 |
| assets/avatar-cute-study.webp | 1998b862c4e43cf71d0c8424bf4e931fb79cadb5 |
| assets/avatar-boy-balanced-stand.webp | cffe15b57da66f1662d0a82f1c80aa2bfff95151 |
| assets/avatar-boy-balanced-sit.webp | 030f419e12cf5796699e462dc8f3036719a5a1f2 |
| assets/avatar-boy-balanced-lie.webp | c352ba0a906ad624806edad391df1a4b8c30603c |
| assets/avatar-boy-study.webp | 5398dc45052c589f25b6dd4634671c3a00aa6960 |
| assets/mongle-hd.webp | 726912fe7aa0c1b654eaf212d0613b234caa959a |
| assets/mongle-chin-rest.webp | 67a302c62ef23f211912ae52558342c122745a31 |
| assets/avatar-modern.png | 6c02740197322f554525135d0cfc76682a6b045b |

## 새 버전에 남길 항목

제작일, 제작 도구와 계정 유형, 원본 파일과 버전, 사용한 참고 자료의 이용 조건, 사람이 직접 설계하거나 수정한 부분, 적용 약관 및 허락 범위를 기록한다. 프롬프트와 증빙 원본은 비공개로 보관한다.
