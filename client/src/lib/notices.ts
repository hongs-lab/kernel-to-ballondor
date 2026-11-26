export interface Notice {
  id: string;
  date: string;
  title: string;
  items: { icon: string; title: string; body: string }[];
}

// 소식(머리의 확성기). 새 소식은 맨 앞에 넣는다. 맨 앞 id 를 아직 안 읽었으면 확성기에 점이 뜬다.
// icon 은 pixel/icons.ts 의 아이콘 이름.
export const NOTICES: Notice[] = [
  {
    id: '2026-11-25-youth',
    date: '2026.11.25',
    title: '이제 중학교부터 시작해요',
    items: [
      {
        icon: 'school',
        title: '중학교 고르기',
        body: '울산현대중·포항제철중·매탄중·오산중·광양제철중·보인중·목동중 가운데 골라 만 13세 중학교 1학년부터 시작해요. 학교마다 경기 색깔과 잘 자라는 능력치가 달라요.',
      },
      {
        icon: 'grad',
        title: '고등학교 진학',
        body: '중학교 활약에 따라 K리그 유스 고교, 학교 축구 명문, 일반고 가운데 갈 수 있는 곳이 달라져요. 한 단계 높은 학교에는 입단 테스트로 도전해요.',
      },
      {
        icon: 'trophy',
        title: '중·고 대회',
        body: '춘계연맹전, 주말리그와 K리그 주니어, K리그 챔피언십·대통령금배, 왕중왕전을 치러요.',
      },
      {
        icon: 'ball',
        title: '그리고 커널',
        body: '고등학교 3년을 마치면 울산대에 입학해 커널에 들어가요. 규칙이 바뀌어 전에 하던 커리어는 이어 할 수 없어요.',
      },
      {
        icon: 'chart',
        title: '시즌 결산과 집중 육성 고르기',
        body: '시즌이 끝나면 레이더 차트와 게이지로 모든 능력치가 얼마나 올랐는지 보여 줘요. 새 게임에서는 포지션에 중요한 능력 5가지 가운데 집중 육성할 두 개를 직접 골라요.',
      },
      {
        icon: 'briefcase',
        title: '8개 리그 추가, 더 다양한 이적 제안',
        body: '세리에 B·라리가 2·리그 2·쉬페르리그·브라질·아르헨티나·리가 MX·J2가 더해져 27개 리그 493개 구단이 됐어요. 모든 구단이 제안을 보낼 수 있고, 시즌마다 관심을 보이는 구단이 바뀌어요.',
      },
    ],
  },
  {
    id: '2026-11-23-launch',
    date: '2026.11.23',
    title: '커널에서 발롱까지, 문을 열었어요',
    items: [
      {
        icon: 'ball',
        title: '커널 부원으로 시작',
        body: 'ICT융합학부 축구 동아리 커널 명단에서 선수를 골라 1학년 시즌을 시작해요. 교내 동아리 리그와 KUSF 클럽챔피언십, OPTIMA 와의 ICT 더비를 치러요.',
      },
      {
        icon: 'monitor',
        title: '2학년 트랙 고르기',
        body: '1학년이 끝나면 컴퓨터공학·산업ICT공학·인공지능·산업안전공학·데이터응용수학 가운데 트랙을 골라요. 대학에 있는 동안 그 트랙의 능력치가 더 잘 자라요.',
      },
      {
        icon: 'test',
        title: '울산대 축구부와 학점',
        body: '입단 테스트에 붙으면 U리그 무대에 서요. 훈련에만 매달리다 학점이 C0 아래로 떨어지면 다음 시즌 U리그에 못 나가요.',
      },
      {
        icon: 'ballon',
        title: '프로, 그리고 발롱도르',
        body: 'K리그부터 유럽까지 이적하며 대표팀, 결승 중계, 발롱도르 시상식을 거쳐요. 은퇴하면 커리어 요약과 은퇴 뉴스가 나와요.',
      },
    ],
  },
];

const NOTICE_KEY = 'uou-ballon:notice-read';

export function noticeUnread(): boolean {
  const latest = NOTICES[0]?.id;
  if (!latest) return false;
  try {
    return localStorage.getItem(NOTICE_KEY) !== latest;
  } catch {
    return false;
  }
}

export function markNoticeRead(id: string): void {
  try {
    localStorage.setItem(NOTICE_KEY, id);
  } catch {}
}
