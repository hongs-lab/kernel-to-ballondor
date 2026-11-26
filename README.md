<h1 align="center">커널에서 발롱까지</h1>

<p align="center">

[킥루 — 벤치에서 발롱까지](https://kickru.com)를 벤치마킹해 **커널 버전으로 새로
만든** 팬 프로젝트입니다. 게임 구조와 화면 흐름은 킥루를 따랐고, 코드·그림·문구·밸런스는
전부 새로 썼습니다.

</p>

<p align="center">
  <img src="
kernel-to-ballondor.gif" width="640">
</p>

<h2> 게임 흐름 </h2>

커널 명단의 선수로 2020년, 만 13세 중학교 1학년부터 시작합니다.

1. **중학교 3년**: K리그 유스(울산현대중·포항제철중·매탄중·오산중·광양제철중)와 학교 축구부(보인중·목동중)
   가운데 고릅니다.
2. **고등학교 3년**: 중학교 활약(능력치·평점·명성·트로피)에 따라 갈 수 있는 곳이 달라집니다. K리그 유스 고교,
   학교 축구 명문, 일반고가 있습니다.
3. **울산대 커널**: 2026년 울산대 ICT융합학부에 입학해 커널에 들어갑니다. 그 뒤 축구부, 프로, 국가대표를
   지나 발롱도르까지 이어집니다.

유소년 단계의 진학 조건, 학교별 특징, 대회 구성, 밸런스는 [docs/youth.md](docs/youth.md)에 있습니다.
중학교 도트 엠블럼과 이미지 생성 프롬프트는 [docs/crest-prompts.md](docs/crest-prompts.md)에 있습니다.

<h2> 사용법 </h2>

```bash
pnpm install
pnpm dev
```

배포할 정적 파일을 미리 보려면:

```bash
pnpm build
pnpm --filter client preview --port 5187
```

| 명령           | 하는 일                                                                         |
| -------------- | ------------------------------------------------------------------------------- |
| `pnpm check`   | 엔진 타입체크 + 엔진 셀프체크 (결정론·재계산·규칙·명단) + 결승 중계 대본 검사   |
| `pnpm balance` | 봇이 커리어 N개를 끝까지 돌려 성장·발롱도르·커널 입학 OVR·고교 진학 분포를 출력 |
| `pnpm lint`    | 클라이언트 ESLint                                                               |
| `pnpm format`  | Prettier                                                                        |

Node 22.18 이상이 필요합니다 (셀프체크·밸런스 스크립트가 `engine/*.ts` 를 빌드 없이 그대로 import
합니다 — Node 의 타입 제거 기능).

<h2> 구조 </h2>

```
uou-ballon/
├─ engine/   게임 규칙 전부 (TypeScript, 의존성 0). 클라이언트가 원본 그대로 import
│            셀프체크(selfcheck.mjs)와 밸런스 측정
├─ client/   React 19 + Vite 8 + TypeScript. CSS Modules.
└─ docs/     유소년 단계 기획, 엠블럼 리소스 가이드
```
