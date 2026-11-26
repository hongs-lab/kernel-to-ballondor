import type { AttrKey, Tilt } from '../types.ts';

export type SchoolLevel = 'middle' | 'high';
export type SchoolKind = 'youth' | 'elite' | 'normal';

export interface SchoolStyle extends Tilt {
  name: string;
  desc: string;
}

export interface SchoolDef {
  id: string;
  name: string;
  level: SchoolLevel;
  kind: SchoolKind;
  region: string;
  club?: string;
  next?: string;
  s: number;
  c: string;
  c2?: string;
  style: SchoolStyle;
  train: Partial<Record<AttrKey, number>>;
  desc: string;
}

export interface SchoolOpp {
  name: string;
  s: number;
}

// 중·고교 축구부. 근거와 출처는 docs/youth.md.
// kind: youth = K리그 산하 유스, elite = 학교 축구부 명문, normal = 축구부 없는 일반고.
// s 는 팀 전력(13세 시작 OVR ≈ 명단 OVR − YOUTH_GAP 기준), c·c2 는 팀 색, style 은 경기 색깔(atk·def),
// train 은 능력치별 성장 몫(0.15 = +15%), club 은 K리그 구단 id, next 는 산하 유스 고교.
// id 는 저장 파일에 남으니 바꾸지 않는다. 바꾸면 ENGINE_VERSION 을 올린다. 중학교 엠블럼은 client/src/pixel/crestArt.ts.
export const SCHOOLS: SchoolDef[] = [
  {
    id: 'ms-ulsan',
    name: '울산현대중',
    level: 'middle',
    kind: 'youth',
    region: '울산',
    club: 'kr-ulsan',
    next: 'hs-ulsan',
    s: 45,
    c: '#1D4FA3',
    c2: '#F2B705',
    style: {
      name: '점유 축구',
      desc: '짧은 패스로 공을 오래 지켜요',
      atk: 2,
      def: 1,
    },
    train: { passing: 0.15, dribbling: 0.1 },
    desc: '울산 HD FC U-15. 2024 중등리그 왕중왕전 우승 팀',
  },
  {
    id: 'ms-pohang',
    name: '포항제철중',
    level: 'middle',
    kind: 'youth',
    region: '포항',
    club: 'kr-pohang',
    next: 'hs-pohang',
    s: 44,
    c: '#D7141A',
    c2: '#111827',
    style: {
      name: '압박 축구',
      desc: '앞에서부터 강하게 눌러 공을 뺏어요',
      atk: 1,
      def: 2,
    },
    train: { physical: 0.15, defending: 0.1 },
    desc: '포항 스틸러스 U-15. 화수분 유스로 이름났어요',
  },
  {
    id: 'ms-maetan',
    name: '매탄중',
    level: 'middle',
    kind: 'youth',
    region: '수원',
    club: 'kr-suwon',
    next: 'hs-maetan',
    s: 44,
    c: '#1D4F91',
    c2: '#C8102E',
    style: {
      name: '측면 축구',
      desc: '빠른 측면 돌파로 수비를 흔들어요',
      atk: 3,
      def: -1,
    },
    train: { pace: 0.15, dribbling: 0.1 },
    desc: '수원 삼성 U-15. 중등리그 왕중왕전 단골 우승 팀',
  },
  {
    id: 'ms-osan',
    name: '오산중',
    level: 'middle',
    kind: 'youth',
    region: '서울',
    club: 'kr-seoul',
    next: 'hs-osan',
    s: 44,
    c: '#B5121B',
    c2: '#111827',
    style: {
      name: '기술 축구',
      desc: '좁은 공간도 발밑으로 풀어 나가요',
      atk: 2,
      def: 0,
    },
    train: { dribbling: 0.15, passing: 0.1 },
    desc: 'FC 서울 U-15. 추계연맹전 우승 경험이 있어요',
  },
  {
    id: 'ms-gwangyang',
    name: '광양제철중',
    level: 'middle',
    kind: 'youth',
    region: '광양',
    club: 'kr-jeonnam',
    next: 'hs-gwangyang',
    s: 43,
    c: '#F2B705',
    c2: '#111827',
    style: {
      name: '역습 축구',
      desc: '뺏자마자 빠르게 골문으로 찔러요',
      atk: 1,
      def: 1,
    },
    train: { shooting: 0.15, pace: 0.1 },
    desc: '전남 드래곤즈 U-15. 무학기 우승 경험이 있어요',
  },
  {
    id: 'ms-boin',
    name: '보인중',
    level: 'middle',
    kind: 'elite',
    region: '서울',
    s: 42,
    c: '#1B2A4A',
    c2: '#D4A72C',
    style: {
      name: '피지컬 축구',
      desc: '몸싸움과 공중볼에서 밀리지 않아요',
      atk: 0,
      def: 3,
    },
    train: { physical: 0.15, shooting: 0.1 },
    desc: '서울 학교 축구부. 전국 중등대회 단골이에요',
  },
  {
    id: 'ms-mokdong',
    name: '목동중',
    level: 'middle',
    kind: 'elite',
    region: '서울',
    s: 41,
    c: '#3B82C4',
    c2: '#FFFFFF',
    style: {
      name: '공격 축구',
      desc: '많이 넣고 많이 뛰어요',
      atk: 3,
      def: -2,
    },
    train: { shooting: 0.15, dribbling: 0.1 },
    desc: '금강대기 우승 경험이 있는 서울 학교 축구부예요',
  },

  {
    id: 'hs-ulsan',
    name: '울산현대고',
    level: 'high',
    kind: 'youth',
    region: '울산',
    club: 'kr-ulsan',
    s: 51,
    c: '#1D4FA3',
    c2: '#F2B705',
    style: {
      name: '점유 축구',
      desc: '짧은 패스로 공을 오래 지켜요',
      atk: 2,
      def: 1,
    },
    train: { passing: 0.15, dribbling: 0.1 },
    desc: '울산 HD FC U-18',
  },
  {
    id: 'hs-pohang',
    name: '포항제철고',
    level: 'high',
    kind: 'youth',
    region: '포항',
    club: 'kr-pohang',
    s: 50,
    c: '#D7141A',
    c2: '#111827',
    style: {
      name: '압박 축구',
      desc: '앞에서부터 강하게 눌러 공을 뺏어요',
      atk: 1,
      def: 2,
    },
    train: { physical: 0.15, defending: 0.1 },
    desc: '포항 스틸러스 U-18',
  },
  {
    id: 'hs-maetan',
    name: '매탄고',
    level: 'high',
    kind: 'youth',
    region: '수원',
    club: 'kr-suwon',
    s: 50,
    c: '#1D4F91',
    c2: '#C8102E',
    style: {
      name: '측면 축구',
      desc: '빠른 측면 돌파로 수비를 흔들어요',
      atk: 3,
      def: -1,
    },
    train: { pace: 0.15, dribbling: 0.1 },
    desc: '수원 삼성 U-18',
  },
  {
    id: 'hs-osan',
    name: '오산고',
    level: 'high',
    kind: 'youth',
    region: '서울',
    club: 'kr-seoul',
    s: 50,
    c: '#B5121B',
    c2: '#111827',
    style: {
      name: '기술 축구',
      desc: '좁은 공간도 발밑으로 풀어 나가요',
      atk: 2,
      def: 0,
    },
    train: { dribbling: 0.15, passing: 0.1 },
    desc: 'FC 서울 U-18',
  },
  {
    id: 'hs-gwangyang',
    name: '광양제철고',
    level: 'high',
    kind: 'youth',
    region: '광양',
    club: 'kr-jeonnam',
    s: 49,
    c: '#F2B705',
    c2: '#111827',
    style: {
      name: '역습 축구',
      desc: '뺏자마자 빠르게 골문으로 찔러요',
      atk: 1,
      def: 1,
    },
    train: { shooting: 0.15, pace: 0.1 },
    desc: '전남 드래곤즈 U-18',
  },
  {
    id: 'hs-yeongsaeng',
    name: '전주영생고',
    level: 'high',
    kind: 'youth',
    region: '전주',
    club: 'kr-jeonbuk',
    s: 50,
    c: '#0B6E4F',
    c2: '#E2B93B',
    style: {
      name: '힘의 축구',
      desc: '강한 몸싸움으로 상대를 밀어붙여요',
      atk: 2,
      def: 1,
    },
    train: { physical: 0.15, shooting: 0.1 },
    desc: '전북 현대 U-18',
  },
  {
    id: 'hs-daegun',
    name: '대건고',
    level: 'high',
    kind: 'youth',
    region: '인천',
    club: 'kr-incheon',
    s: 49,
    c: '#0E4C92',
    c2: '#111827',
    style: {
      name: '수비 축구',
      desc: '끈끈하게 막고 한 번에 역습해요',
      atk: -1,
      def: 3,
    },
    train: { defending: 0.15, physical: 0.1 },
    desc: '인천 유나이티드 U-18',
  },
  {
    id: 'hs-yeongdeungpo',
    name: '영등포공고',
    level: 'high',
    kind: 'elite',
    region: '서울',
    s: 50,
    c: '#7A1F3D',
    c2: '#FFFFFF',
    style: {
      name: '토너먼트 축구',
      desc: '큰 경기일수록 강해져요',
      atk: 1,
      def: 2,
    },
    train: { physical: 0.15, shooting: 0.1 },
    desc: '대통령금배 2연패를 이룬 학교 축구 강호',
  },
  {
    id: 'hs-boin',
    name: '보인고',
    level: 'high',
    kind: 'elite',
    region: '서울',
    s: 49,
    c: '#1B2A4A',
    c2: '#D4A72C',
    style: {
      name: '피지컬 축구',
      desc: '몸싸움과 공중볼에서 밀리지 않아요',
      atk: 0,
      def: 3,
    },
    train: { physical: 0.15, defending: 0.1 },
    desc: '대통령금배 정상에 여러 번 오른 서울 명문',
  },
  {
    id: 'hs-sinpyeong',
    name: '신평고',
    level: 'high',
    kind: 'elite',
    region: '충남',
    s: 49,
    c: '#0E7C86',
    c2: '#FFFFFF',
    style: {
      name: '속도 축구',
      desc: '빠른 발로 쉬지 않고 몰아쳐요',
      atk: 3,
      def: 0,
    },
    train: { pace: 0.15, shooting: 0.1 },
    desc: '해마다 전국대회 트로피를 드는 충남의 신흥 강호',
  },
  {
    id: 'hs-bupyeong',
    name: '부평고',
    level: 'high',
    kind: 'elite',
    region: '인천',
    s: 48,
    c: '#5A2D82',
    c2: '#FFFFFF',
    style: {
      name: '정석 축구',
      desc: '기본기와 조직력에 충실해요',
      atk: 1,
      def: 1,
    },
    train: { passing: 0.15, defending: 0.1 },
    desc: '대통령금배 2연패 기록을 가진 전통 명문',
  },
  {
    id: 'hs-cheonggu',
    name: '청구고',
    level: 'high',
    kind: 'elite',
    region: '대구',
    s: 47,
    c: '#3B82C4',
    c2: '#111827',
    style: {
      name: '골잡이 축구',
      desc: '공격수에게 공을 모아 줘요',
      atk: 2,
      def: -1,
    },
    train: { shooting: 0.15, dribbling: 0.1 },
    desc: '박주영을 길러 낸 대구의 학교 축구부',
  },
  {
    id: 'hs-normal',
    name: '울산 일반고',
    level: 'high',
    kind: 'normal',
    region: '울산',
    s: 42,
    c: '#5B6770',
    c2: '#FFFFFF',
    style: {
      name: '스포츠클럽',
      desc: '수업 끝나고 친구들과 공을 차요',
      atk: 0,
      def: 0,
    },
    train: {},
    desc: '축구부가 없는 학교. 공부하며 학교스포츠클럽에서 뛰어요',
  },
];

export const SCHOOL_BY_ID: Record<string, SchoolDef> = Object.fromEntries(
  SCHOOLS.map((x) => [x.id, x]),
);

export const MIDDLE_SCHOOLS = SCHOOLS.filter((x) => x.level === 'middle');
export const HIGH_SCHOOLS = SCHOOLS.filter((x) => x.level === 'high');

export function schoolOf(id: string | null | undefined): SchoolDef {
  return SCHOOL_BY_ID[id ?? ''] ?? MIDDLE_SCHOOLS[0];
}

// 학교 종류별 훈련 환경 (0.06 = 성장 +6%).
export const SCHOOL_CARE: Record<SchoolKind, number> = {
  youth: 0.1,
  elite: 0.04,
  normal: -0.2,
};

export const SCHOOL_KIND_LABEL: Record<SchoolKind, string> = {
  youth: 'K리그 유스',
  elite: '학교 축구부',
  normal: '일반고',
};

export function circuitOf(x: SchoolDef): {
  spring: string | null;
  league: string;
  mid: string;
  kings: string;
} {
  const middle = x.level === 'middle';
  const u = middle ? 'U15' : 'U18';
  if (x.kind === 'normal')
    return {
      spring: null,
      league: '학교스포츠클럽 리그',
      mid: '교육감배 학교스포츠클럽 대회',
      kings: '전국학교스포츠클럽축전',
    };
  return {
    spring: middle ? '춘계 중등축구연맹전' : '춘계 고등축구연맹전',
    league:
      x.kind === 'youth'
        ? `K리그 주니어 ${u}`
        : middle
          ? '전국 중등축구리그'
          : '전국 고등축구리그',
    mid:
      x.kind === 'youth'
        ? `K리그 ${u} 챔피언십`
        : middle
          ? '추계 중등축구연맹전'
          : '대통령금배 전국고교축구대회',
    kings: middle ? '중등리그 왕중왕전' : '고등리그 왕중왕전',
  };
}

// 고를 수 없는 상대 팀. 리그는 같은 kind 끼리, 연맹전·왕중왕전은 섞어서 만난다.
export const SCHOOL_OPPS: Record<
  SchoolLevel,
  Record<SchoolKind, SchoolOpp[]>
> = {
  middle: {
    youth: [
      { name: '금산중', s: 43 },
      { name: '광성중', s: 43 },
      { name: '율원중', s: 41 },
      { name: '낙동중', s: 41 },
    ],
    elite: [
      { name: '석관중', s: 41 },
      { name: 'FC현우', s: 42 },
      { name: '동북중', s: 40 },
      { name: 'FC모현', s: 40 },
      { name: '풍기중', s: 39 },
    ],
    normal: [],
  },
  high: {
    youth: [
      { name: '개성고', s: 49 },
      { name: '금호고', s: 49 },
      { name: '풍생고', s: 48 },
      { name: '강릉제일고', s: 48 },
      { name: '현풍고', s: 47 },
      { name: '충남기계공고', s: 47 },
      { name: '진주고', s: 46 },
      { name: '운호고', s: 45 },
    ],
    elite: [
      { name: '중경고', s: 47 },
      { name: '영덕고', s: 47 },
      { name: '경신고', s: 46 },
      { name: '의정부광동 U18', s: 46 },
      { name: '화성시 U18', s: 45 },
    ],
    normal: [
      { name: '중구 스포츠클럽', s: 41 },
      { name: '남구 스포츠클럽', s: 41 },
      { name: '동구 스포츠클럽', s: 40 },
      { name: '북구 스포츠클럽', s: 40 },
      { name: '울주 스포츠클럽', s: 39 },
    ],
  },
};
