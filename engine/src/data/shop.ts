import type { AttrKey } from '../types.ts';

export interface ShopItem {
  id: string;
  name: string;
  icon: string;
  price: number;
  effect: string;
  attr?: AttrKey;
  amount?: number;
  growth?: number;
  injury?: number;
  wage?: number;
  aging?: number;
  morale?: number;
  reputation?: number;
}

// 상점 물건. 아이콘은 client/src/pixel/icons.ts 의 SHOP_ICON. 바꾸면 ENGINE_VERSION 을 올린다.
export const SHOP: ShopItem[] = [
  {
    id: 'running-shoes',
    name: '태화강 러닝화',
    icon: '👟',
    price: 3e5,
    effect: '스피드 +1',
    attr: 'pace',
    amount: 1,
  },
  {
    id: 'varsity-jacket',
    name: '축구부 과잠',
    icon: '🧥',
    price: 5e5,
    effect: '사기 +6',
    morale: 6,
  },
  {
    id: 'mini-goal',
    name: '개인 슈팅 네트',
    icon: '🥅',
    price: 1.2e6,
    effect: '슈팅 +1',
    attr: 'shooting',
    amount: 1,
  },
  {
    id: 'cones',
    name: '드리블 콘 세트',
    icon: '🔶',
    price: 1.5e6,
    effect: '드리블 +1',
    attr: 'dribbling',
    amount: 1,
  },
  {
    id: 'tactics-board',
    name: '자석 전술판',
    icon: '📋',
    price: 2e6,
    effect: '패스 +1',
    attr: 'passing',
    amount: 1,
  },
  {
    id: 'bands',
    name: '저항 밴드 세트',
    icon: '🟢',
    price: 1e6,
    effect: '피지컬 +1',
    attr: 'physical',
    amount: 1,
  },
  {
    id: 'gps-vest',
    name: '스마트 GPS 조끼',
    icon: '📡',
    price: 8e6,
    effect: '수비 +1',
    attr: 'defending',
    amount: 1,
  },
  {
    id: 'massage-gun',
    name: '마사지 건',
    icon: '💆',
    price: 1e7,
    effect: '부상 위험 −6%',
    injury: 0.06,
  },
  {
    id: 'video-tablet',
    name: '경기 분석 태블릿',
    icon: '📱',
    price: 1.5e7,
    effect: '패스 +2',
    attr: 'passing',
    amount: 2,
  },
  {
    id: 'nutritionist',
    name: '개인 영양사',
    icon: '🥗',
    price: 6e7,
    effect: '성장 +4%',
    growth: 0.04,
  },
  {
    id: 'skill-coach',
    name: '개인 스킬 코치',
    icon: '🎯',
    price: 1.2e8,
    effect: '드리블 +2',
    attr: 'dribbling',
    amount: 2,
  },
  {
    id: 'finishing-coach',
    name: '슈팅 전담 코치',
    icon: '⚽',
    price: 2e8,
    effect: '슈팅 +2',
    attr: 'shooting',
    amount: 2,
  },
  {
    id: 'oxygen',
    name: '고압 산소 캡슐',
    icon: '🫧',
    price: 5e8,
    effect: '부상 위험 −10%',
    injury: 0.1,
  },
  {
    id: 'home-gym',
    name: '홈 트레이닝 짐',
    icon: '🏋️',
    price: 8e8,
    effect: '피지컬 +2',
    attr: 'physical',
    amount: 2,
  },
  {
    id: 'sports-car',
    name: '오픈카',
    icon: '🏎️',
    price: 1.2e9,
    effect: '스피드 +2',
    attr: 'pace',
    amount: 2,
  },
  {
    id: 'cryo',
    name: '크라이오 회복실',
    icon: '🧊',
    price: 1.5e9,
    effect: '노화 속도 −8%',
    aging: 0.08,
  },
  {
    id: 'analyst',
    name: '전담 분석관',
    icon: '🧑‍💻',
    price: 2e9,
    effect: '수비 +2',
    attr: 'defending',
    amount: 2,
  },
  {
    id: 'agent',
    name: '거물 에이전트',
    icon: '🤝',
    price: 3e9,
    effect: '연봉 제안 +10%',
    wage: 0.1,
  },
  {
    id: 'penthouse',
    name: '바다 보이는 펜트하우스',
    icon: '🏙️',
    price: 6e9,
    effect: '사기 +10 · 명성 +3',
    morale: 10,
    reputation: 3,
  },
  {
    id: 'recovery-pod',
    name: '재생 회복 포드',
    icon: '🛌',
    price: 8e9,
    effect: '노화 속도 −12%',
    aging: 0.12,
  },
  {
    id: 'private-jet',
    name: '전용기',
    icon: '✈️',
    price: 3e10,
    effect: '명성 +6 · 부상 위험 −5%',
    reputation: 6,
    injury: 0.05,
  },
  {
    id: 'genome',
    name: '맞춤 유전체 분석',
    icon: '🧬',
    price: 4e10,
    effect: '노화 속도 −15%',
    aging: 0.15,
  },
  {
    id: 'training-ground',
    name: '개인 훈련 구장',
    icon: '🏟️',
    price: 1e11,
    effect: '성장 +6%',
    growth: 0.06,
  },
  {
    id: 'longevity',
    name: '평생 전담 의료팀',
    icon: '🩺',
    price: 2e11,
    effect: '노화 속도 −20%',
    aging: 0.2,
  },
];

export const SHOP_BY_ID: Record<string, ShopItem> = Object.fromEntries(
  SHOP.map((i) => [i.id, i]),
);

export const AGING_CAP = 0.5;
