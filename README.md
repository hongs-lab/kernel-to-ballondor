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

| 명령           | 하는 일                                                                       |
| -------------- | ----------------------------------------------------------------------------- |
| `pnpm check`   | 엔진 타입체크 + 엔진 셀프체크 (결정론·재계산·규칙·명단) + 결승 중계 대본 검사 |
| `pnpm balance` | 봇이 커리어 N개를 끝까지 돌려 성장·발롱도르 분포를 출력                       |
| `pnpm lint`    | 클라이언트 ESLint                                                             |
| `pnpm format`  | Prettier                                                                      |

Node 22.18 이상이 필요합니다 (셀프체크·밸런스 스크립트가 `engine/*.ts` 를 빌드 없이 그대로 import
합니다 — Node 의 타입 제거 기능).

<h2> 구조 </h2>

```
uou-ballon/
├─ engine/   게임 규칙 전부 (TypeScript, 의존성 0). 클라이언트가 원본 그대로 import
│            셀프체크(selfcheck.mjs)와 밸런스 측정
└─ client/   React 19 + Vite 8 + TypeScript. CSS Modules. 
```
