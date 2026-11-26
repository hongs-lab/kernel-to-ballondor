# 중학교 엠블럼 리소스 가이드

중학교 7곳의 엠블럼은 코드로 그린 16×16 도트예요. 실제 학교·구단 로고는 따라 하지 않았어요.
학교(모구단) 상징색에 지역 상징이나 경기 색깔을 더해 새로 디자인했어요.

## 1. 지금 들어간 도트

- 파일: `client/src/pixel/crestArt.ts`. 키는 학교 id(`ms-ulsan` …)예요. `rows` 의 글자 하나가 한 칸이고, `.` 은 빈칸이에요. 색은 `pal` 에 적어요.
- `ClubBadge` 가 학교 id 로 찾아서 그려요. 중학교 고르기, 진로 선택지, 순위표, 시즌 결과, 프로필에 나와요.
- 그림이 없는 학교(고등학교, 상대 팀)는 팀 색 방패를 자동으로 그려요.

| 학교       | 모양 | 색                              | 상징                     | 뜻                                    |
| ---------- | ---- | ------------------------------- | ------------------------ | ------------------------------------- |
| 울산현대중 | 방패 | 파랑 · 노랑 테두리              | 물결 위로 솟은 고래 꼬리 | 고래의 도시 울산, 여유 있는 점유 축구 |
| 포항제철중 | 방패 | 검정 · 빨강 테두리              | 모루와 불꽃              | 제철 도시, 단단한 압박 축구           |
| 매탄중     | 방패 | 파랑 · 흰 테두리 · 빨간 양옆 띠 | 성문과 성가퀴            | 수원 화성, 측면 돌파                  |
| 오산중     | 방패 | 빨강·검정 반반 · 흰 테두리      | 전망대가 있는 타워       | 서울 도심, 기술 축구                  |
| 광양제철중 | 방패 | 검정 · 노랑 · 강철 회색 테두리  | 빛나는 해                | 광양(光陽, 빛과 해), 빠른 역습        |
| 보인중     | 방패 | 남색 · 금색 테두리              | 횃불                     | 학교 축구부의 전통                    |
| 목동중     | 원형 | 하늘색 · 흰색                   | 큰 별                    | 반짝이는 공격 축구                    |

그리는 규칙 (K리그 엠블럼과 톤을 맞추려고 지킨 것):

1. 바깥 1칸은 가장 어두운 색(`k`), 그 안 1칸은 테두리 색이에요.
2. 상징은 가운데 10×9칸 안에 2칸 두께 이상으로 그려요. 22px로 줄어도 보여야 해요.
3. 색은 3~6개예요. 상징색, 밝은 색 하나, 어두운 외곽선으로 구성해요.
4. 글자, 숫자, 실제 로고의 모양이나 마스코트는 넣지 않아요.

새 학교를 더하는 방법:

1. `engine/src/data/schools.ts` 에 학교를 넣어요.
2. 같은 id 로 `crestArt.ts` 에 `rows`·`pal` 을 넣어요.
3. `pnpm dev` 를 켜고 새 게임의 중학교 고르기 화면에서 확인해요.

## 2. 이미지 생성 도구로 만들 때

### 공통 프롬프트

대부분의 도구는 영어 프롬프트를 더 잘 따라요. `{ }` 를 아래 학교별 값으로 채워요.

```
16x16 pixel art football crest, front view, flat colors, no gradients, no anti-aliasing,
hard 1-pixel dark outline, chunky readable silhouette, centered on a transparent background,
limited palette of {N} colors: {HEX LIST},
shape: {heater shield | round badge}, inner border in {TRIM HEX},
central symbol: {SYMBOL}, drawn at least 2 pixels thick,
retro 16-bit sports game style, fits a dark black-and-red UI
```

빼야 할 것 (negative prompt):

```
text, letters, numbers, real club logo, real school logo, mascot, photo, 3D,
gradient, glow, drop shadow, blur, noisy dithering, thin lines, tiny details
```

한국어로 쓸 때:

```
16×16 도트 축구부 엠블럼. 정면, 단색 면, 그라데이션·안티에일리어싱 없음, 1픽셀 어두운 외곽선,
굵고 단순한 실루엣, 투명 배경 가운데. 색은 {N}개만: {HEX}. 모양: {방패/원형}, 안쪽 테두리 {색}.
가운데 상징: {상징}, 2픽셀 이상 두께. 글자·숫자·실제 학교와 구단 로고·마스코트는 넣지 않기.
```

### 학교별 값

| 학교       | 모양                          | 색 (외곽선 → 테두리 → 바탕 → 상징)                   | 상징 (SYMBOL)                                                                             |
| ---------- | ----------------------------- | ---------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| 울산현대중 | heater shield                 | #0B2350, #F2B705, #1D4FA3, #FFFFFF, #6FA8E8          | a white whale tail rising out of light-blue waves                                         |
| 포항제철중 | heater shield                 | #0A0A0A, #D7141A, #1E1E24, #E9EEF2, #F7A21B          | a steel anvil with a small orange spark above it                                          |
| 매탄중     | heater shield                 | #0D2A5C, #FFFFFF, #1D4F91, #F4F6FA, #C8102E          | a white fortress gate with battlements and an arched door, thin red stripes on both sides |
| 오산중     | heater shield split red/black | #050505, #F2F2F2, #B5121B / #1C1C22, #FFFFFF         | a slim white tower with an observation deck, on the center split                          |
| 광양제철중 | heater shield                 | #0A0A0A, #8A8F98, #1B1B1F, #F2B705, #E07B00          | a bright yellow sun with eight short rays                                                 |
| 보인중     | heater shield                 | #0B1222, #D4A72C, #1B2A4A, #E8772E, #F2C94C, #F3E3B5 | a torch with an orange and gold flame                                                     |
| 목동중     | round badge                   | #0E3A66, (테두리 없음), #3B82C4, #FFFFFF             | a big white five-pointed star                                                             |

도구가 16×16을 바로 못 그리면 "64x64 pixel art, each pixel a clean square, upscaled to 1024x1024" 로 만든 뒤
줄여요.

### 게임에 넣기

1. 이미지 편집기에서 최근접 이웃(Nearest Neighbor)으로 16×16까지 줄여요.
2. 색을 위 팔레트로 맞추고 반투명 픽셀을 없애요.
3. 둘 중 하나로 넣어요.
   - **코드 도트 (추천)**: 한 칸씩 읽어 `crestArt.ts` 의 `rows`·`pal` 로 옮겨요. 어떤 크기, 어떤 테마에서도 선명해요.
   - **이미지 파일**: 16×16 SVG(칸마다 `rect`)로 저장해 `client/public/circles/` 에 넣어요. 그다음
     `client/src/lib/circleLogos.ts` 의 `FILES` 에 `'학교 id': '파일 이름.svg'` 를 더해요.
     `.svg` 가 아닌 이미지는 동그랗게 잘려 사진처럼 보여요.
4. `pnpm dev` 로 중학교 고르기(56px), 진로 선택지(40px), 순위표(18px)에서 확인해요.

### 고등학교·새 리그 엠블럼

고등학교 13곳과 새 리그 구단 166곳도 같은 규칙으로 그렸어요. 한 장씩 손으로 그리기엔 수가 많아서,
모양(방패·원형·사각·긴 방패·왕관·타원), 무늬(줄무늬·가로 줄·반반·띠·어깨띠·셰브런·십자 …), 상징(별·공·닻·성·산·배 …),
팀 색을 구단마다 골라 조합했어요. 예를 들어 보카 주니어스는 남색 타원에 노란 가로 띠, 리버 플레이트는 흰 방패에
빨간 어깨띠, 바스쿠 다 가마는 검은 어깨띠와 빨간 십자예요.

K리그 유스 고교는 같은 구단 중학교의 상징을 원형 엠블럼에 옮겼어요 (울산현대고는 고래 꼬리, 매탄고는 성문).
실제 로고와 똑같이 그리지는 않았어요. 실제 엠블럼·교표는 저작권이 있는 그림이라, 쓰려면 권리자의 허락을 받은
이미지를 위 "이미지 파일" 방법으로 넣어야 해요.
