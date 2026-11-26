import { VARSITY_NAME, grantScout } from './circle.ts';
import { circleOf } from './data/circles.ts';
import { rivalsOf } from './data/leagues.ts';
import { majorOf } from './data/majors.ts';
import {
  ATTR_LABEL,
  POSITION_BY_ID,
  SWITCHES,
  WEIGHTS,
  keysFor,
} from './data/positions.ts';
import { bestAttr, bump, weakestAttr } from './player.ts';
import type { Rng } from './rng.ts';
import type {
  AttrKey,
  CareerState,
  Position,
  SeasonRecord,
  TpOption,
  TurningPoint,
} from './types.ts';
import { clamp } from './util.ts';
import { clubName } from './world.ts';

interface Built {
  title: string;
  body: string;
  param: string;
  options: TpOption[];
}

interface TpDef {
  id: string;
  scene: string;
  weight: number;
  cooldown: number;
  when: (s: CareerState, last: SeasonRecord) => boolean;
  build: (s: CareerState, last: SeasonRecord) => Built;
  apply: (
    s: CareerState,
    rng: Rng,
    option: string,
    param: string,
  ) => { text: string; good: boolean };
}

export function addMorale(s: CareerState, n: number): void {
  const guard = majorOf(s.major).moraleGuard ?? 0;
  s.morale = clamp(s.morale + (n < 0 ? n * (1 - guard) : n), 5, 99);
}

export function addRep(s: CareerState, n: number): void {
  const boost = majorOf(s.major).reputation ?? 0;
  s.reputation = clamp(s.reputation + (n > 0 ? n * (1 + boost) : n), 0, 100);
}

function up(s: CareerState, key: AttrKey, n: number): string {
  const k = bump(s, key, n);
  return `${ATTR_LABEL[k]} +${n}`;
}

const isPro = (s: CareerState) => s.stage === 'pro';
const isUni = (s: CareerState) => s.stage === 'uni';
const isClub = (s: CareerState) => s.stage === 'club';
const isStudent = (s: CareerState) => isUni(s) || isClub(s);
const isYouth = (s: CareerState) => s.stage === 'middle' || s.stage === 'high';
const teamWord = (s: CareerState) =>
  isClub(s) ? circleOf(s.circle).name : '축구부';

const DEFS: TpDef[] = [
  {
    id: 'youth-exam',
    scene: 'classroom',
    weight: 3,
    cooldown: 3,
    when: isYouth,
    build: () => ({
      title: '기말고사와 주말리그',
      body: '기말고사 전날이 주말리그 경기예요. 부모님은 학원에 가라고 하시고, 감독님은 꼭 나오라고 해요.',
      param: '',
      options: [
        {
          id: 'study',
          label: '학원에 간다',
          desc: '사기 +6 · 다음 시즌 성장 조금 감소',
        },
        {
          id: 'train',
          label: '경기장으로 간다',
          desc: '집중 육성 능력치 +1 · 사기 −4',
        },
      ],
    }),
    apply: (s, _rng, option) => {
      if (option === 'study') {
        addMorale(s, 6);
        s.next.growth -= 0.03;
        return {
          text: '시험을 잘 봤어요. 부모님 얼굴이 밝아졌어요. 사기 +6',
          good: true,
        };
      }
      const parts = s.focus.map((k) => up(s, k, 1));
      addMorale(s, -4);
      return {
        text: `경기는 뛰었지만 시험은 망쳤어요. ${parts.join(' · ')}`,
        good: true,
      };
    },
  },
  {
    id: 'youth-callup',
    scene: 'stadium',
    weight: 3,
    cooldown: 2,
    when: (s, last) => isYouth(s) && last.apps >= 10 && last.avgRating >= 6.8,
    build: (s) => ({
      title: '연령별 대표 상비군 소집',
      body: `대한축구협회가 ${s.stage === 'middle' ? 'U-15' : 'U-17'} 상비군 훈련에 불렀어요. 학교 대회 일정과 겹쳐요.`,
      param: '',
      options: [
        {
          id: 'go',
          label: '상비군 훈련에 간다',
          desc: '명성 +5 · 집중 육성 능력치 +1',
        },
        {
          id: 'stay',
          label: '학교 대회에 집중한다',
          desc: '사기 +4 · 다음 시즌 역할 한 단계 위',
        },
      ],
    }),
    apply: (s, _rng, option) => {
      if (option === 'go') {
        addRep(s, 5);
        const parts = s.focus.map((k) => up(s, k, 1));
        return {
          text: `대표팀 형들과 공을 차며 눈이 높아졌어요. 명성 +5 · ${parts.join(' · ')}`,
          good: true,
        };
      }
      addMorale(s, 4);
      s.next.role += 1;
      return {
        text: '팀에 남아 대회를 준비했어요. 감독님의 믿음이 커졌어요. 사기 +4',
        good: true,
      };
    },
  },
  {
    id: 'growth-spurt',
    scene: 'home',
    weight: 2.5,
    cooldown: 99,
    when: (s) => isYouth(s) && s.age >= 14 && s.age <= 16,
    build: () => ({
      title: '성장통',
      body: '한 해에 키가 10cm 넘게 컸어요. 무릎이 시큰거리고 몸이 내 몸 같지 않아요.',
      param: '',
      options: [
        {
          id: 'rest',
          label: '쉬어 가며 몸을 만든다',
          desc: '피지컬 +2 · 다음 시즌 부상 위험 감소',
        },
        {
          id: 'push',
          label: '참고 계속 뛴다',
          desc: '다음 시즌 성장 +5% · 사기 −3',
        },
      ],
    }),
    apply: (s, _rng, option) => {
      if (option === 'rest') {
        s.next.injury += 0.2;
        return {
          text: `커진 키에 몸이 맞춰졌어요. ${up(s, 'physical', 2)}`,
          good: true,
        };
      }
      s.next.growth += 0.05;
      addMorale(s, -3);
      return { text: '이를 악물고 뛰었어요. 사기 −3', good: true };
    },
  },
  {
    id: 'youth-camp',
    scene: 'airport',
    weight: 2,
    cooldown: 99,
    when: (s, last) =>
      isYouth(s) && (s.reputation >= 12 || last.trophies.length > 0),
    build: () => ({
      title: '해외 유스 연수',
      body: '유럽 구단 유스팀에서 2주 동안 함께 훈련할 기회가 생겼어요. 방학 동안 다녀올 수 있어요.',
      param: '',
      options: [
        {
          id: 'go',
          label: '연수를 다녀온다',
          desc: '드리블 +1 · 패스 +1 · 사기 +3',
        },
        {
          id: 'stay',
          label: '팀 동계 훈련에 남는다',
          desc: '다음 시즌 역할 한 단계 위',
        },
      ],
    }),
    apply: (s, _rng, option) => {
      if (option === 'go') {
        addMorale(s, 3);
        return {
          text: `또래 유럽 선수들의 템포에 놀랐어요. ${up(s, 'dribbling', 1)} · ${up(s, 'passing', 1)}`,
          good: true,
        };
      }
      s.next.role += 1;
      return { text: '동계 훈련에서 주전 경쟁에 앞서 나갔어요.', good: true };
    },
  },
  {
    id: 'youth-highlight',
    scene: 'home',
    weight: 2,
    cooldown: 3,
    when: (s, last) =>
      isYouth(s) && (last.goals + last.assists >= 6 || last.avgRating >= 7),
    build: (s) => ({
      title: '하이라이트 영상',
      body: `유소년 축구 채널에 ${s.name}의 골 장면 모음이 올라왔어요. 조회 수가 빠르게 오르고 있어요.`,
      param: '',
      options: [
        { id: 'read', label: '댓글을 다 읽어 본다', desc: '명성 +4 · 사기 +3' },
        {
          id: 'train',
          label: '폰을 끄고 훈련한다',
          desc: '집중 육성 능력치 +1',
        },
      ],
    }),
    apply: (s, _rng, option) => {
      if (option === 'read') {
        addRep(s, 4);
        addMorale(s, 3);
        return {
          text: '칭찬 댓글에 힘이 났어요. 명성 +4 · 사기 +3',
          good: true,
        };
      }
      const parts = s.focus.map((k) => up(s, k, 1));
      return {
        text: `들뜨지 않고 훈련했어요. ${parts.join(' · ')}`,
        good: true,
      };
    },
  },
  {
    id: 'exam-week',
    scene: 'campus',
    weight: 3,
    cooldown: 3,
    when: isStudent,
    build: (s) => ({
      title: '시험 기간의 새벽',
      body: isClub(s)
        ? `중간고사가 코앞인데 ${teamWord(s)} 주장은 새벽 훈련을 잡았어요. 도서관 불빛과 운동장 조명 사이에서 마음이 흔들려요.`
        : '중간고사가 코앞인데 감독님은 새벽 훈련을 늘렸어요. 도서관 불빛과 운동장 조명 사이에서 마음이 흔들려요.',
      param: '',
      options: [
        {
          id: 'study',
          label: '도서관으로 간다',
          desc: isUni(s)
            ? '사기 +6 · 다음 시즌 학점 +0.3 · 성장 조금 감소'
            : '사기 +6 · 다음 시즌 성장 조금 감소',
        },
        {
          id: 'train',
          label: '새벽 운동장으로 간다',
          desc: isUni(s)
            ? '집중 육성 능력치 +1 · 사기 −4 · 다음 시즌 학점 −0.3'
            : '집중 육성 능력치 +1 · 사기 −4',
        },
      ],
    }),
    apply: (s, _rng, option) => {
      if (option === 'study') {
        addMorale(s, 6);
        s.next.growth -= 0.03;
        s.next.gpa += 0.3;
        return { text: '학점은 지켰어요. 마음이 한결 가벼워요.', good: true };
      }
      const parts = s.focus.map((k) => up(s, k, 1));
      addMorale(s, -4);
      s.next.gpa -= 0.3;
      return {
        text: `새벽 공기를 마시며 땀을 흘렸어요. ${parts.join(' · ')}`,
        good: true,
      };
    },
  },
  {
    id: 'taehwa-run',
    scene: 'river',
    weight: 3,
    cooldown: 4,
    when: (s) => s.age <= 30 && !isYouth(s),
    build: () => ({
      title: '태화강 러닝 크루',
      body: '태화강 국가정원을 달리는 러닝 크루가 비시즌에 같이 뛰자고 해요. 새벽 6시, 십리대숲 코스예요.',
      param: '',
      options: [
        {
          id: 'join',
          label: '매일 아침 함께 달린다',
          desc: '스피드 +2 · 피지컬 +1',
        },
        {
          id: 'rest',
          label: '회복에 집중한다',
          desc: '사기 +5 · 다음 시즌 부상 위험 감소',
        },
      ],
    }),
    apply: (s, _rng, option) => {
      if (option === 'join') {
        return {
          text: `${up(s, 'pace', 2)} · ${up(s, 'physical', 1)}`,
          good: true,
        };
      }
      addMorale(s, 5);
      s.next.injury += 0.2;
      return { text: '푹 쉬었더니 몸이 가벼워요. 사기 +5', good: true };
    },
  },
  {
    id: 'senior-advice',
    scene: 'locker',
    weight: 3,
    cooldown: 99,
    when: isUni,
    build: () => ({
      title: '프로에 간 선배의 조언',
      body: 'K리그에 입단한 축구부 선배가 학교에 들렀어요. "하나만 제대로 배워 가"라고 하네요.',
      param: '',
      options: [
        { id: 'weights', label: '웨이트 루틴을 배운다', desc: '피지컬 +2' },
        {
          id: 'video',
          label: '영상 분석법을 배운다',
          desc: '패스 +1 · 수비 +1',
        },
      ],
    }),
    apply: (s, _rng, option) =>
      option === 'weights'
        ? { text: up(s, 'physical', 2), good: true }
        : {
            text: `${up(s, 'passing', 1)} · ${up(s, 'defending', 1)}`,
            good: true,
          },
  },
  {
    id: 'festival',
    scene: 'festival',
    weight: 2,
    cooldown: 99,
    when: isStudent,
    build: (s) => ({
      title: '대동제 무대 섭외',
      body: `축제 무대에 ${teamWord(s)} 대표로 올라 달라는 부탁을 받았어요. 다음 날 아침엔 연습 경기가 있어요.`,
      param: '',
      options: [
        { id: 'stage', label: '무대에 오른다', desc: '명성 +5 · 사기 +5' },
        { id: 'pitch', label: '훈련장에 남는다', desc: '드리블 +2' },
      ],
    }),
    apply: (s, _rng, option) => {
      if (option === 'stage') {
        addRep(s, 5);
        addMorale(s, 5);
        return {
          text: '학교 커뮤니티가 들썩였어요. 명성 +5 · 사기 +5',
          good: true,
        };
      }
      return { text: up(s, 'dribbling', 2), good: true };
    },
  },
  {
    id: 'scout-visit',
    scene: 'stadium',
    weight: 3,
    cooldown: 2,
    when: (s) => isUni(s) && s.uniYear >= 2,
    build: () => ({
      title: '스카우트가 보러 온 날',
      body: '다음 경기에 K리그 구단 스카우트가 온다는 소문이 돌아요. 관중석 맨 윗줄에 낯선 얼굴이 보여요.',
      param: '',
      options: [
        {
          id: 'show',
          label: '개인기로 눈도장을 찍는다',
          desc: '성공하면 명성 +6 · 다음 비시즌 제안 증가',
          chance: 0.6,
        },
        {
          id: 'team',
          label: '팀 플레이에 집중한다',
          desc: '패스 +1 · 다음 시즌 역할 한 단계 위',
        },
      ],
    }),
    apply: (s, rng, option) => {
      if (option === 'show') {
        if (rng.chance(0.6)) {
          addRep(s, 6);
          s.next.offers += 1;
          return {
            text: '관중석에서 박수가 터졌어요. 스카우트 수첩에 이름이 적혔어요.',
            good: true,
          };
        }
        addMorale(s, -5);
        return { text: '무리한 개인기로 공을 뺏겼어요. 사기 −5', good: false };
      }
      s.next.role += 1;
      return {
        text: `감독님이 믿기 시작했어요. ${up(s, 'passing', 1)}`,
        good: true,
      };
    },
  },
  {
    id: 'team-project',
    scene: 'campus',
    weight: 2,
    cooldown: 99,
    when: isStudent,
    build: () => ({
      title: '교양 수업 조별 과제',
      body: '조원 셋이 전부 연락이 안 돼요. 발표는 다음 주인데 경기 날짜가 겹쳤어요.',
      param: '',
      options: [
        {
          id: 'lead',
          label: '조장을 맡아 끝까지 끌고 간다',
          desc: '사기 +3 · 명성 +2',
        },
        {
          id: 'solo',
          label: '밤새 혼자 다 해 버린다',
          desc: '사기 −4 · 패스 +1',
        },
      ],
    }),
    apply: (s, _rng, option) => {
      if (option === 'lead') {
        addMorale(s, 3);
        addRep(s, 2);
        return {
          text: '발표는 대성공. 리더십이 생겼다는 소리를 들었어요.',
          good: true,
        };
      }
      addMorale(s, -4);
      return {
        text: `밤샘의 대가로 시야가 넓어졌다…? ${up(s, 'passing', 1)}`,
        good: true,
      };
    },
  },
  {
    id: 'varsity-scout',
    scene: 'stadium',
    weight: 5,
    cooldown: 2,
    when: (s) => isClub(s) && s.uniYear < 4,
    build: (s) => ({
      title: '철망 너머의 축구부 감독',
      body: `${teamWord(s)} 경기에 ${VARSITY_NAME} 감독이 왔다는 소문이 돌아요. 벤치 뒤 철망 너머로 팔짱 낀 사람이 보여요.`,
      param: '',
      options: [
        {
          id: 'show',
          label: '감독 앞에서 실력을 보여 준다',
          desc: '성공하면 축구부 입단 제안 · 실패하면 사기 −4',
          chance: 0.55,
        },
        {
          id: 'team',
          label: '동아리 친구들과 즐겁게 뛴다',
          desc: '사기 +5 · 다음 시즌 역할 한 단계 위',
        },
      ],
    }),
    apply: (s, rng, option) => {
      if (option === 'show') {
        if (rng.chance(0.55)) {
          addRep(s, 3);
          return grantScout(s)
            ? {
                text: '경기가 끝나자 감독이 다가와 연락처를 물었어요. 진로에 축구부 입단 제안이 생겼어요.',
                good: true,
              }
            : {
                text: '감독이 고개를 끄덕이고 돌아갔어요. 명성 +3',
                good: true,
              };
        }
        addMorale(s, -4);
        return {
          text: '힘이 잔뜩 들어가 슈팅이 철망을 넘어갔어요. 사기 −4',
          good: false,
        };
      }
      addMorale(s, 5);
      s.next.role += 1;
      return { text: '웃으면서 뛰었더니 몸이 가벼워요. 사기 +5', good: true };
    },
  },
  {
    id: 'circle-captain',
    scene: 'campus',
    weight: 2,
    cooldown: 99,
    when: (s) => isClub(s) && s.uniYear >= 2,
    build: (s) => ({
      title: '동아리 회장 선거',
      body: `${teamWord(s)} 선배들이 다음 회장을 맡아 달래요. 회비 정산, 운동장 대관, 신입 모집까지 전부 회장 몫이에요.`,
      param: '',
      options: [
        {
          id: 'accept',
          label: '회장을 맡는다',
          desc: '명성 +4 · 사기 +3 · 다음 시즌 성장 조금 감소',
        },
        {
          id: 'decline',
          label: '공 차는 데만 집중한다',
          desc: '집중 육성 능력치 +1',
        },
      ],
    }),
    apply: (s, _rng, option) => {
      if (option === 'accept') {
        addRep(s, 4);
        addMorale(s, 3);
        s.next.growth -= 0.03;
        return {
          text: '회장이 됐어요. 단톡방 알림이 끊이지 않아요. 명성 +4 · 사기 +3',
          good: true,
        };
      }
      const parts =
        s.focus.length > 0
          ? s.focus.map((k) => up(s, k, 1))
          : [up(s, 'physical', 1)];
      return {
        text: `운동장에 남는 시간이 늘었어요. ${parts.join(' · ')}`,
        good: true,
      };
    },
  },
  {
    id: 'morning-league',
    scene: 'river',
    weight: 2,
    cooldown: 3,
    when: isClub,
    build: () => ({
      title: '일요일 아침 조기축구',
      body: '동네 조기축구회 형님들이 주말마다 같이 뛰자고 해요. 몸싸움이 생각보다 거칠다는 소문이에요.',
      param: '',
      options: [
        {
          id: 'join',
          label: '형님들과 부딪쳐 본다',
          desc: '피지컬 +2 · 명성 +1',
        },
        {
          id: 'rest',
          label: '주말엔 푹 쉰다',
          desc: '사기 +4 · 다음 시즌 부상 위험 감소',
        },
      ],
    }),
    apply: (s, _rng, option) => {
      if (option === 'join') {
        addRep(s, 1);
        return {
          text: `형님들 어깨는 단단했어요. ${up(s, 'physical', 2)}`,
          good: true,
        };
      }
      addMorale(s, 4);
      s.next.injury += 0.15;
      return { text: '주말 늦잠의 행복. 사기 +4', good: true };
    },
  },
  {
    id: 'weak-foot',
    scene: 'night-training',
    weight: 3,
    cooldown: 4,
    when: (s) => s.weakFoot < 55 && s.weakFootPlan === 0 && s.position !== 'GK',
    build: (s) => ({
      title: '약발 훈련 제안',
      body: `코치가 ${s.foot === 'right' ? '왼발' : '오른발'}을 두 시즌 동안 집중적으로 다듬어 보자고 해요. 양발을 쓰면 상대가 막기 어려워져요.`,
      param: '',
      options: [
        {
          id: 'start',
          label: '두 시즌 동안 약발을 훈련한다',
          desc: '약발 숙련도 크게 상승 · 그동안 성장 조금 감소',
        },
        {
          id: 'decline',
          label: '주발을 더 날카롭게 다듬는다',
          desc: '슈팅 또는 패스 +2',
        },
      ],
    }),
    apply: (s, _rng, option) => {
      if (option === 'start') {
        s.weakFootPlan = 2;
        return {
          text: '약발 훈련을 시작했어요. 두 시즌 뒤를 기대해요.',
          good: true,
        };
      }
      const k: AttrKey =
        (WEIGHTS[s.position].shooting ?? 0) >=
        (WEIGHTS[s.position].passing ?? 0)
          ? 'shooting'
          : 'passing';
      return { text: up(s, k, 2), good: true };
    },
  },
  {
    id: 'focus-change',
    scene: 'office',
    weight: 2,
    cooldown: 3,
    when: (s) => s.focusChanges < 3 && s.age <= 29,
    build: (s) => {
      const keys = keysFor(s.position);
      const w = WEIGHTS[s.position];
      const suggest = keys
        .filter((k) => !s.focus.includes(k))
        .sort(
          (a, b) =>
            (w[b] ?? 0) - (w[a] ?? 0) || keys.indexOf(a) - keys.indexOf(b),
        )
        .slice(0, 2);
      const label = suggest.map((k) => ATTR_LABEL[k]).join(', ');
      const pair = (ks: readonly AttrKey[]) =>
        keys.filter((k) => ks.includes(k)).join(',');
      const skip = new Set([pair(suggest), pair(s.focus)]);
      const picks: TpOption[] = [];
      keys.forEach((a, i) =>
        keys.slice(i + 1).forEach((b) => {
          const id = `${a},${b}`;
          if (skip.has(id)) return;
          picks.push({
            id: `pick:${id}`,
            label: `${ATTR_LABEL[a]}, ${ATTR_LABEL[b]}(으)로 바꾼다`,
            desc: '집중 육성 능력치 변경',
          });
        }),
      );
      return {
        title: '육성 방향을 바꿔 보자는 코치',
        body: `코치가 지금 포지션에서는 ${label} 쪽을 키우는 게 낫다고 해요. 키우고 싶은 능력치 두 가지를 직접 골라도 돼요. 지금 집중 육성은 ${s.focus.map((k) => ATTR_LABEL[k]).join(', ') || '없음'}이에요.`,
        param: suggest.join(','),
        options: [
          {
            id: 'accept',
            label: `${label}(으)로 바꾼다`,
            desc: '코치 추천 · 집중 육성 능력치 변경',
          },
          ...picks,
          { id: 'keep', label: '지금 방향을 지킨다', desc: '사기 +2' },
        ],
      };
    },
    apply: (s, _rng, option, param) => {
      if (option === 'accept' || option.startsWith('pick:')) {
        const chosen = option === 'accept' ? param : option.slice(5);
        s.focus = chosen.split(',').filter(Boolean) as AttrKey[];
        s.focusChanges += 1;
        return {
          text: `집중 육성: ${s.focus.map((k) => ATTR_LABEL[k]).join(', ')}`,
          good: true,
        };
      }
      addMorale(s, 2);
      return { text: '내 길을 믿기로 했어요. 사기 +2', good: true };
    },
  },
  {
    id: 'position-switch',
    scene: 'office',
    weight: 1.5,
    cooldown: 99,
    when: (s) => (!!SWITCHES[s.position] || !!s.altPosition) && s.age <= 26,
    build: (s) => {
      const options = s.altPosition
        ? [s.altPosition]
        : (SWITCHES[s.position] ?? []);
      const target = options[(s.year + s.seed) % options.length] as Position;
      const name = POSITION_BY_ID[target].name;
      return {
        title: '포지션 변경 제안',
        body: `감독이 훈련에서 당신을 ${name}로 세워 보더니, 그 자리가 더 잘 맞을 것 같다고 해요.`,
        param: target,
        options: [
          {
            id: 'accept',
            label: `${name}로 뛴다`,
            desc: '포지션 변경 · 종합 능력치 다시 계산',
          },
          { id: 'decline', label: '원래 포지션을 지킨다', desc: '사기 +3' },
        ],
      };
    },
    apply: (s, _rng, option, param) => {
      if (option === 'accept') {
        const from = POSITION_BY_ID[s.position].name;
        if (s.altPosition === param) s.altPosition = s.position;
        s.position = param as Position;
        return {
          text: `${from}에서 ${POSITION_BY_ID[s.position].name}로 자리를 옮겼어요.`,
          good: true,
        };
      }
      addMorale(s, 3);
      return { text: '내 자리는 내가 지킨다. 사기 +3', good: true };
    },
  },
  {
    id: 'captain',
    scene: 'locker',
    weight: 3,
    cooldown: 99,
    when: (s, last) =>
      isPro(s) &&
      !!s.contract &&
      !s.contract.loan &&
      !s.contract.sangmu &&
      s.captainOf !== s.contract.clubId &&
      s.age >= 24 &&
      (last.role === 'key' || last.role === 'starter') &&
      last.avgRating >= 6.8,
    build: (s) => ({
      title: '주장 완장',
      body: `${clubName(s.contract?.clubId ?? '')} 감독이 다음 시즌 주장을 맡아 달라고 해요.`,
      param: s.contract?.clubId ?? '',
      options: [
        {
          id: 'accept',
          label: '완장을 찬다',
          desc: '명성 +4 · 사기 +4 · 재계약에 유리',
        },
        { id: 'decline', label: '플레이에만 집중한다', desc: '사기 +2' },
      ],
    }),
    apply: (s, _rng, option, param) => {
      if (option === 'accept') {
        s.captainOf = param;
        addRep(s, 4);
        addMorale(s, 4);
        return { text: `${clubName(param)}의 주장이 됐어요.`, good: true };
      }
      addMorale(s, 2);
      return { text: '주장은 사양했어요. 사기 +2', good: true };
    },
  },
  {
    id: 'rival-call',
    scene: 'office',
    weight: 2,
    cooldown: 4,
    when: (s) =>
      isPro(s) && !!s.contract && rivalsOf(s.contract.clubId).length > 0,
    build: (s) => {
      const rival = rivalsOf(s.contract?.clubId ?? '')[0];
      return {
        title: '라이벌 구단의 러브콜',
        body: `${clubName(rival)}에서 조용히 연락이 왔어요. 팬들이 알면 난리가 날 거예요.`,
        param: rival,
        options: [
          {
            id: 'listen',
            label: '이야기를 들어 본다',
            desc: '다음 제안에 라이벌 구단이 올 수 있음 · 명성 −2',
          },
          { id: 'refuse', label: '단칼에 거절한다', desc: '명성 +3 · 사기 +2' },
        ],
      };
    },
    apply: (s, _rng, option, param) => {
      if (option === 'listen') {
        s.next.rival = true;
        addRep(s, -2);
        return {
          text: `${clubName(param)}와(과) 연락이 닿았어요. 소문이 새어 나가기 시작했어요.`,
          good: false,
        };
      }
      addRep(s, 3);
      addMorale(s, 2);
      return { text: '팬들이 의리를 알아봤어요. 명성 +3', good: true };
    },
  },
  {
    id: 'sns',
    scene: 'home',
    weight: 1.5,
    cooldown: 5,
    when: (s) => s.reputation >= 35,
    build: () => ({
      title: 'SNS 논란',
      body: '예전에 장난으로 올린 글이 캡처돼 다시 퍼지고 있어요.',
      param: '',
      options: [
        {
          id: 'apologize',
          label: '진심으로 사과한다',
          desc: '명성 −2 · 사기 −2',
        },
        {
          id: 'ignore',
          label: '무시한다',
          desc: '조용히 지나가면 그만이지만…',
          chance: 0.5,
        },
      ],
    }),
    apply: (s, rng, option) => {
      if (option === 'apologize') {
        addRep(s, -2);
        addMorale(s, -2);
        return { text: '사과문 뒤로 논란은 금방 잦아들었어요.', good: true };
      }
      if (rng.chance(0.5))
        return { text: '다행히 아무도 신경 쓰지 않았어요.', good: true };
      addRep(s, -8);
      return { text: '불이 더 커졌어요. 명성 −8', good: false };
    },
  },
  {
    id: 'youth-clinic',
    scene: 'stadium',
    weight: 2,
    cooldown: 4,
    when: isPro,
    build: () => ({
      title: '울산 유소년 축구교실',
      body: '울산의 초등학생들이 비시즌 축구교실에 와 달라고 손편지를 보냈어요.',
      param: '',
      options: [
        { id: 'go', label: '휴가를 반납하고 간다', desc: '명성 +4 · 사기 +4' },
        {
          id: 'rest',
          label: '가족과 휴가를 보낸다',
          desc: '사기 +6 · 다음 시즌 부상 위험 감소',
        },
      ],
    }),
    apply: (s, _rng, option) => {
      if (option === 'go') {
        addRep(s, 4);
        addMorale(s, 4);
        return {
          text: '아이들 사인 공세에 손목이 아팠어요. 명성 +4',
          good: true,
        };
      }
      addMorale(s, 6);
      s.next.injury += 0.15;
      return { text: '오랜만에 가족과 푹 쉬었어요. 사기 +6', good: true };
    },
  },
  {
    id: 'alma-mater',
    scene: 'campus',
    weight: 2.5,
    cooldown: 5,
    when: (s) =>
      isPro(s) && s.history.filter((h) => h.stage === 'pro').length >= 2,
    build: (s) => ({
      title: '모교 울산대의 초대',
      body: '울산대 축구부 후배들이 모교에 한 번 와 달라고 해요. 문수 근처 맛집도 그대로래요.',
      param: String(Math.max(3e7, Math.round((s.cash * 0.05) / 1e6) * 1e6)),
      options: [
        {
          id: 'train',
          label: '후배들과 하루 훈련한다',
          desc: '사기 +6 · 명성 +2',
        },
        {
          id: 'donate',
          label: '축구부에 장학금을 기부한다',
          desc: '보유 자금 일부 기부 · 명성 +6',
        },
      ],
    }),
    apply: (s, _rng, option, param) => {
      if (option === 'train') {
        addMorale(s, 6);
        addRep(s, 2);
        return { text: '후배들의 눈빛에서 예전의 나를 봤어요.', good: true };
      }
      const amount = Math.min(s.cash, Number(param));
      s.cash -= amount;
      addRep(s, 6);
      return {
        text: `울산대 축구부에 장학금을 기부했어요. 명성 +6`,
        good: true,
      };
    },
  },
  {
    id: 'agent',
    scene: 'office',
    weight: 2,
    cooldown: 4,
    when: (s) => isPro(s) && s.age <= 31,
    build: () => ({
      title: '새 에이전트의 제안',
      body: '유럽 쪽 인맥이 넓다는 에이전트가 더 큰 무대로 데려가 주겠다고 해요.',
      param: '',
      options: [
        {
          id: 'sign',
          label: '에이전트와 손잡는다',
          desc: '다음 비시즌 이적 제안 증가',
        },
        { id: 'stay', label: '지금 사람들과 간다', desc: '사기 +3' },
      ],
    }),
    apply: (s, _rng, option) => {
      if (option === 'sign') {
        s.next.offers += 2;
        return { text: '휴대폰이 바빠지기 시작했어요.', good: true };
      }
      addMorale(s, 3);
      return {
        text: '익숙한 사람들과 함께 가기로 했어요. 사기 +3',
        good: true,
      };
    },
  },
  {
    id: 'tactics',
    scene: 'office',
    weight: 2,
    cooldown: 3,
    when: isPro,
    build: () => ({
      title: '새 감독, 새 전술',
      body: '새로 온 감독이 첫 미팅부터 전술을 통째로 갈아엎었어요.',
      param: '',
      options: [
        { id: 'adapt', label: '새 역할을 익힌다', desc: '패스 +1 · 수비 +1' },
        {
          id: 'own',
          label: '내 스타일로 증명한다',
          desc: '성공하면 주 능력치 +2 · 다음 시즌 역할 한 단계 위',
          chance: 0.55,
        },
      ],
    }),
    apply: (s, rng, option) => {
      if (option === 'adapt') {
        return {
          text: `${up(s, 'passing', 1)} · ${up(s, 'defending', 1)}`,
          good: true,
        };
      }
      if (rng.chance(0.55)) {
        s.next.role += 1;
        return {
          text: `감독이 생각을 바꿨어요. ${up(s, bestAttr(s), 2)}`,
          good: true,
        };
      }
      s.next.role -= 1;
      return {
        text: '감독 눈 밖에 났어요. 다음 시즌 역할이 줄어들 수 있어요.',
        good: false,
      };
    },
  },
  {
    id: 'veteran-body',
    scene: 'clinic',
    weight: 3,
    cooldown: 3,
    when: (s) => s.age >= 30,
    build: () => ({
      title: '서른의 몸',
      body: '회복이 예전 같지 않아요. 트레이너가 생활 습관을 통째로 바꾸자고 해요.',
      param: '',
      options: [
        {
          id: 'reset',
          label: '식단과 수면을 바꾼다',
          desc: '다음 시즌 노화 −30% · 사기 −3',
        },
        { id: 'enjoy', label: '즐기면서 뛴다', desc: '사기 +6' },
      ],
    }),
    apply: (s, _rng, option) => {
      if (option === 'reset') {
        s.next.aging += 0.3;
        addMorale(s, -3);
        return {
          text: '야식을 끊었어요. 몸이 조금 덜 무거워졌어요.',
          good: true,
        };
      }
      addMorale(s, 6);
      return { text: '축구가 다시 즐거워졌어요. 사기 +6', good: true };
    },
  },
  {
    id: 'weak-side',
    scene: 'night-training',
    weight: 2.5,
    cooldown: 3,
    when: () => true,
    build: (s) => {
      const weak = weakestAttr(s);
      const best = bestAttr(s);
      return {
        title: '약점 보완 특훈',
        body: `분석관이 ${ATTR_LABEL[weak]}이(가) 가장 큰 약점이라고 짚었어요.`,
        param: `${weak},${best}`,
        options: [
          {
            id: 'weak',
            label: '약점을 메운다',
            desc: `${ATTR_LABEL[weak]} +3`,
          },
          {
            id: 'strong',
            label: '장점을 더 키운다',
            desc: `${ATTR_LABEL[best]} +2`,
          },
        ],
      };
    },
    apply: (s, _rng, option, param) => {
      const [weak, best] = param.split(',') as AttrKey[];
      return option === 'weak'
        ? { text: up(s, weak, 3), good: true }
        : { text: up(s, best, 2), good: true };
    },
  },
  {
    id: 'abroad',
    scene: 'airport',
    weight: 4,
    cooldown: 99,
    when: (s, last) => isPro(s) && last.notes.includes('adapting'),
    build: () => ({
      title: '낯선 나라의 라커룸',
      body: '말이 잘 안 통해서 라커룸에서 겉도는 기분이에요. 동료들은 친절하지만 농담을 못 알아듣겠어요.',
      param: '',
      options: [
        {
          id: 'lesson',
          label: '매일 언어 수업을 듣는다',
          desc: '다음 시즌 성장 +5% · 사기 +2',
        },
        { id: 'food', label: '한인 식당을 찾아다닌다', desc: '사기 +7' },
      ],
    }),
    apply: (s, _rng, option) => {
      if (option === 'lesson') {
        s.next.growth += 0.05;
        addMorale(s, 2);
        return { text: '이제 라커룸 농담에 웃을 수 있어요.', good: true };
      }
      addMorale(s, 7);
      return { text: '김치찌개 한 그릇에 힘이 났어요. 사기 +7', good: true };
    },
  },
  {
    id: 'first-salary',
    scene: 'home',
    weight: 5,
    cooldown: 99,
    when: (s) =>
      isPro(s) && s.history.filter((h) => h.stage === 'pro').length === 1,
    build: () => ({
      title: '첫 연봉',
      body: '프로 첫 시즌 연봉이 통장에 찍혔어요. 부모님 얼굴이 먼저 떠올라요.',
      param: '',
      options: [
        {
          id: 'gift',
          label: '부모님께 선물을 드린다',
          desc: '사기 +8 · 보유 자금 10% 사용',
        },
        { id: 'save', label: '모아 둔다', desc: '보유 자금 유지' },
      ],
    }),
    apply: (s, _rng, option) => {
      if (option === 'gift') {
        s.cash = Math.round(s.cash * 0.9);
        addMorale(s, 8);
        return { text: '부모님이 우셨어요. 사기 +8', good: true };
      }
      return { text: '통장이 든든해요.', good: true };
    },
  },
  {
    id: 'injury-scare',
    scene: 'clinic',
    weight: 2,
    cooldown: 3,
    when: (s) => s.age >= 21,
    build: () => ({
      title: '허벅지가 묵직해요',
      body: '시즌 막판부터 허벅지 뒤쪽이 당겨요. 의무팀은 쉬라고 하지만 프리시즌 경쟁이 치열해요.',
      param: '',
      options: [
        {
          id: 'rest',
          label: '충분히 쉰다',
          desc: '다음 시즌 부상 위험 −30% · 사기 −2',
        },
        {
          id: 'push',
          label: '참고 프리시즌을 소화한다',
          desc: '성공하면 다음 시즌 역할 한 단계 위',
          chance: 0.65,
        },
      ],
    }),
    apply: (s, rng, option) => {
      if (option === 'rest') {
        s.next.injury += 0.3;
        addMorale(s, -2);
        return { text: '몸을 먼저 챙겼어요.', good: true };
      }
      if (rng.chance(0.65)) {
        s.next.role += 1;
        return { text: '프리시즌에서 감독 눈도장을 찍었어요.', good: true };
      }
      s.injury = { matches: rng.int(3, 6), major: false };
      return {
        text: '결국 햄스트링이 올라왔어요. 시즌 초반 몇 경기를 쉬어야 해요.',
        good: false,
      };
    },
  },
];

const PRESS: TpDef = {
  id: 'press',
  scene: 'press',
  weight: 0,
  cooldown: 3,
  when: isPro,
  build: (s, last) => {
    const topic = pressTopic(s, last);
    const bonus = majorOf(s.major).press ?? 0;
    const p = (x: number) => clamp(x + bonus, 0.05, 0.95);
    return {
      title: '기자회견',
      body: `시즌을 마무리하는 기자회견. 질문은 온통 "${topic}"에 쏠려 있어요.`,
      param: topic,
      options: [
        {
          id: 'humble',
          label: '겸손하게 팀을 앞세운다',
          desc: '얻는 것도 잃는 것도 작아요',
          chance: p(0.85),
        },
        {
          id: 'joke',
          label: '농담으로 분위기를 푼다',
          desc: '터지면 호감, 아니면 썰렁',
          chance: p(0.65),
        },
        {
          id: 'bold',
          label: '자신감을 숨기지 않는다',
          desc: '성공하면 명성이 크게 올라요',
          chance: p(0.5),
        },
        {
          id: 'complain',
          label: '쌓인 불만을 털어놓는다',
          desc: '판이 크게 흔들려요',
          chance: p(0.35),
        },
      ],
    };
  },
  apply: (s, rng, option, topic) => {
    const bonus = majorOf(s.major).press ?? 0;
    const table: Record<string, [number, number, number]> = {
      humble: [0.85, 2, -1],
      joke: [0.65, 4, -3],
      bold: [0.5, 7, -6],
      complain: [0.35, 5, -8],
    };
    const [chance, win, lose] = table[option] ?? table.humble;
    if (rng.chance(clamp(chance + bonus, 0.05, 0.95))) {
      addRep(s, win);
      if (option === 'complain') s.next.role += 1;
      if (option === 'joke') addMorale(s, 2);
      return {
        text: `"${topic}" 질문을 멋지게 받아넘겼어요. 명성 +${win}`,
        good: true,
      };
    }
    addRep(s, lose);
    if (option === 'complain') addMorale(s, -6);
    return { text: `발언이 기사 제목이 됐어요. 명성 ${lose}`, good: false };
  },
};

function pressTopic(s: CareerState, last: SeasonRecord): string {
  if (last.trophies.length > 0) return `${last.trophies[0].name} 우승`;
  if (last.notes.includes('relegated')) return '강등';
  if (last.ballonRank !== null && last.ballonRank <= 10) return '발롱도르 후보';
  if (last.role === 'backup' || last.apps < 10) return '줄어든 출전 시간';
  if (last.goals >= 15) return '득점왕 경쟁';
  if (s.reputation >= 70) return '이적설';
  return '다음 시즌 목표';
}

const ALL: Record<string, TpDef> = Object.fromEntries(
  [...DEFS, PRESS].map((d) => [d.id, d]),
);

export function rollTurningPoint(
  s: CareerState,
  rng: Rng,
  last: SeasonRecord,
): TurningPoint | null {
  if (isPro(s) && s.year - s.lastPress >= 3 && rng.chance(0.45)) {
    s.lastPress = s.year;
    return instantiate(PRESS, s, last);
  }
  if (!rng.chance(0.78)) return null;
  const eligible = DEFS.filter((d) => {
    const seen = s.tpSeen[d.id];
    if (seen !== undefined && (d.cooldown >= 99 || s.year - seen < d.cooldown))
      return false;
    return d.when(s, last);
  });
  if (eligible.length === 0) return null;
  const def = rng.weighted(eligible, (d) => d.weight);
  return instantiate(def, s, last);
}

function instantiate(
  def: TpDef,
  s: CareerState,
  last: SeasonRecord,
): TurningPoint {
  const built = def.build(s, last);
  return {
    def: def.id,
    title: built.title,
    body: built.body,
    scene: def.scene,
    param: built.param,
    options: built.options,
  };
}

export function applyTurningPoint(
  s: CareerState,
  rng: Rng,
  tp: TurningPoint,
  optionId: string,
): { text: string; good: boolean; label: string } {
  const def = ALL[tp.def];
  const option = tp.options.find((o) => o.id === optionId);
  if (!def || !option) throw new Error('없는 선택지예요.');
  s.tpSeen[tp.def] = s.year;
  const res = def.apply(s, rng, optionId, tp.param);
  return { ...res, label: option.label };
}
