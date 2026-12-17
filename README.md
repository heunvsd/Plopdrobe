# Plopdrobe

흰 여백, 상단 중앙의 작은 원본 로고, 클릭에 반응하는 좌우 대칭 타이포그래피.

## 바로 보기

VS Code에서 이 폴더를 열고 터미널에서 `npm run dev`를 실행한 뒤 http://localhost:5173 에 접속하세요. 별도 npm install은 필요 없습니다. 저장하면 브라우저가 자동으로 새로고침됩니다. 이미 실행 중이면 해당 주소만 열면 됩니다.

3D 모델을 불러오려면 위 로컬 서버 또는 VS Code Live Server로 열어 주세요.

## 수정할 곳

- `style.css`: 색상, 상단 로고 크기 및 위치, 폰트, 자간
- `app.js`에서 원 크기와 타원 비율, 그려지는 속도, 글자 크기와 문구 점유율을 설정합니다.
- `copy.js`: 새로 전달한 브랜드 문구 원문 전체. 문구를 자르지 않고 원 크기에 맞는 완결된 문구를 선택합니다.
- `assets/plopdrobe-logo.png`: 다운로드/로고/4x/대지 1@4x.png 원본
- 원형 문구는 `assets/1741-financiere-w00-italic.woff`를 사용하며 OTF와 Plop Garamond를 대체 글꼴로 둡니다.

## 동작

화면을 클릭하거나 터치하면 중앙선을 기준으로 대칭인 원 또는 타원이 그려집니다. 홈과 Simulation 모두 Financiere Italic 12px, 자간 -0.01em을 사용합니다. 왼쪽의 첫 글자와 오른쪽의 마지막 글자가 대칭 위치에서 나타나고 양쪽 모두 시계 방향으로 읽힙니다.

SVG에서 잰 문구 폭이 둘레의 68% 이내인 원문을 고릅니다. 윤곽선은 교차할 수 있습니다. 글자는 곡선을 따라 빈 구간을 찾고, 양쪽 글자의 실제 표시 영역을 검사해 다른 문구와 겹치는 배치를 제외합니다. 공간이 부족하면 다른 타원을 시도하고 그래도 한 문구가 들어가지 않으면 선만 그립니다. 창 크기가 바뀌면 위치를 다시 계산하고, 들어갈 자리가 없는 문구는 공간이 생길 때까지 숨깁니다.

초기 화면에는 원이 없습니다. 클릭할 때마다 한 쌍씩 계속 쌓이며, 개수 제한으로 기존 원이 자동 삭제되지 않습니다. Home 또는 Escape로 초기화합니다. Tab으로 화면을 선택한 후 Enter/Space로도 그릴 수 있습니다. 동작 줄이기 설정을 지원합니다.

Node.js 18 이상 권장. 3D용 Three.js는 로컬 `vendor/`에서 불러옵니다. 메뉴와 버튼은 지정 Adobe Fonts 키트의 Source Sans Pro를 사용합니다(인터넷 필요). 자간은 -0.01em이며 `--font-ui`와 공통 nav/button/.menu/.ui-text 스타일에 설정했습니다.

상단 메뉴: 왼쪽 Home / Shop / Collections, 오른쪽 Instructions / About / Cart. Source Sans Pro 13px, #858585, 자간 -0.01em. SHOP은 카탈로그로 연결되며 COLLECTIONS는 준비 안내입니다. 결제는 연결되지 않았습니다.

첫 화면 중앙에는 CLICK ANYWHERE, FIND YOUR RHYTHM 안내가 표시됩니다. 첫 클릭과 동시에 원이 그려지고 안내는 0.8초 동안 사라집니다. Home이나 Escape로 초기화하면 안내가 다시 표시됩니다.

클릭/터치/Enter/Space로 원을 만들 때 Web Audio로 합성한 짧은 피아노 느낌의 음이 재생됩니다. 실제 피아노 녹음이 아닙니다. C 메이저 펜타토닉 음계에서 무작위 선택하며 같은 음이 연속되지 않습니다. Instructions의 SOUND ON/OFF로 끌 수 있고 설정을 기억합니다. 페이지 진입 시 자동 재생하지 않습니다.

## Shop

`#shop/all`에서 가구 카테고리를 선택하거나 Simulation을 열 수 있습니다. `shop.js`의 `PRODUCTS`에서 제품 정보와 가격을 관리합니다. PLOPSTAND의 KRW 0은 임시 가격입니다.

- `assets/photos/shop/`의 MAIN을 목록과 장바구니 썸네일에 씁니다. `#product/plop-01`을 열 때마다 MAIN부터 시작해 2~11번 사진으로 이어집니다. 순서와 대체 텍스트는 `shop.js`의 `shopPhotos`에서 관리합니다.
- 좌우 버튼, 방향키 또는 가로 스와이프로 넘깁니다. 첫 사진과 마지막 사진은 이어지고 작은 썸네일을 누르면 MAIN으로 돌아갑니다.
- 사진은 가로 960px과 2400px 두 벌입니다. 작은 파일에는 `-small`을 붙입니다.
- 4·7·8·9·10번은 피사체가 좌우 끝에 닿아 있어 넓은 화면에서 사진을 가로로 채웁니다. `shopPhotos`의 세 번째 값으로 각 사진의 세로 위치를 조절합니다.
- 상품 설명은 `index.html`에서 수정합니다. Product Configuration을 펼치면 `assets/PRODUCTCONFIGURATION.svg` 도면과 Simulation 링크가 보입니다. 나무봉 길이는 한 세트에 1000, 1100, 1200 mm 중 하나를 선택하고, 장바구니는 길이별로 수량을 저장합니다.


## SIMULATION

SHOP에서 SIMULATION을 누르거나 `http://localhost:5173/#simulation`으로 이동하세요. 받침대와 봉, 재킷, 가방은 `assets/simulation/`의 GLB 3개에서 불러오고 흰색 볼캡과 스카프는 `simulation-textiles.mjs`에서 만듭니다. Three.js 라이브러리와 라이선스는 `vendor/`에 있습니다.

- 본체의 받침/중앙 기둥/링은 고정합니다. 원본 GLB 안의 Rod_Left와 Rod_Right를 각각 분리해 서로 다른 각도로 바닥에 눕혀 놓았습니다.
- 바닥에 있는 봉을 하나씩 집어 본체에 조립합니다. 검정 가죽 재킷과 흰색 볼캡은 어느 쪽이든 비어 있는 봉에 걸 수 있습니다. 검정 가방과 흰색 스카프는 봉을 조립하기 전에도 각각 링의 오른쪽과 앞쪽에 걸 수 있습니다. 한쪽을 내려도 다른 쪽은 그대로 유지됩니다.
- 장착 위치를 미리 보여 주는 원과 모델 잔상은 없습니다. 올바른 드롭에는 0.79초 lift-and-settle 및 작은 흔들림을 적용합니다.
- 드래그 후 손을 뗀 위치와 그 좌우 대칭 위치에 홈과 같은 12px 원형 문구가 쌓입니다.
- 잘못된 드롭과 포인터 취소는 드래그 시작 위치로 돌아갑니다. 장착된 물건은 제품에서 좌우로 충분히 떨어진 흰 여백에 내려놓아 분리할 수 있습니다. 각 봉을 빼기 전에는 그 봉에 걸린 물건만 먼저 내려놓습니다.
- RESET은 모든 물건과 누적된 원형 문구를 초기화합니다. 화면을 떠나도 조립 상태와 원형 문구를 유지하며, 다시 들어오면 이어서 사용할 수 있습니다. Tab으로 나타나는 대체 조작 버튼도 지원합니다.
- `open-leather-jacket.glb`는 검정 가죽 재킷 원본의 앞섶을 열고, 지퍼와 옷에 바닥에 펼친 모습과 봉에 걸린 모습을 담은 파일입니다. `OpenJacket`의 원점은 뒷목 안쪽입니다. `accessory-mounts.json`의 `assets.coat.hangerAngles`에서 봉별로 앞섶 방향과 기울기를 라디안 단위로 바꿀 수 있습니다.
- 가방은 `assets/simulation/leather-shoulder-bag.glb`입니다. `BagStrap`의 `Raised strap` 값이 0이면 원래처럼 끈을 접은 상태이고, 1이면 링에 걸린 상태입니다. `accessory-mounts.json`의 `assets.bag.position`에서 끈이 닿는 위치를 조정합니다.
- 가방 원본 모델 A0918B007과 가죽 텍스처 Arch49_leather_bump.jpg의 출처는 [CadNav](https://www.cadnav.com/)입니다. Plopdrobe 시뮬레이션용으로 가죽과 금속 재질을 나눠 적용하고 어깨끈 형태를 조정해 GLB로 변환했습니다.
- `simulation-textiles.mjs`에서 챙과 여섯 패널로 볼캡을 만들고 스카프에 두 가지 형태를 지정합니다. `assets.scarf.position`은 링 위에서 천이 접히는 지점입니다. `simulation.mjs`는 재킷과 지퍼, 가방끈, 스카프의 두 형태를 드래그 후 이동에 맞춰 전환합니다. 배치 규칙과 이동 속도는 `simulation-rules.mjs`에서 조정합니다.

## Instructions / About / Cart

상단 오른쪽 메뉴는 각각 `#instructions`, `#about`, `#cart`로 연결됩니다. 브라우저 뒤로 가기와 직접 주소 접속을 지원합니다.

- Instructions는 Drape, Hang, Place를 첫 줄에 두고 Lay를 다음 줄 왼쪽에 둡니다. 화면 폭이 640px 이하면 한 열로 표시합니다. 세로 4:5 사진의 중심은 `index.html`의 `object-position`으로 맞춥니다. 하단에서 Simulation을 열거나 소리를 켜고 끌 수 있습니다.
- About은 `assets/photos/about.jpg` 위에 흰 글자로 소개 세 문단을 표시합니다. 사진 명암은 `style.css`의 `.about-scene::before`에서 조절합니다.
- About, Instructions, Shop, 상품 상세와 Cart의 회색 푸터는 표시 전용입니다. 로고와 메뉴는 연결되지 않으며 뉴스레터 입력과 구독은 비활성 상태입니다.
- Cart: 상품 이미지, 수량 조절, 삭제, 검정 합계 바를 표시합니다. 이 브라우저의 같은 사이트 주소에서 장바구니를 로컬 저장하고 새로고침 후에도 복원합니다. 가격은 기존 임시값이며 결제는 아직 연결하지 않았습니다.
