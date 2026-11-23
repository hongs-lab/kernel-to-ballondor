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
