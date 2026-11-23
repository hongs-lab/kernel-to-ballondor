export type RecordField = 'goals' | 'assists' | 'apps' | 'cleanSheets';

export interface RecordDef {
  scope: 'season' | 'career';
  field: RecordField;
  value: number;
  holder: string;
}

export interface RecordLeague {
  id: string;
  name: string;
  leagues: string[];
  records: RecordDef[];
}

// 리그 실제 역대 기록 (2026-11 기준). 기록이 바뀌면 value·holder 만 고친다.
export const RECORD_LEAGUES: RecordLeague[] = [
  {
    id: 'kleague',
    name: 'K리그',
    leagues: ['kr1', 'kr2'],
    records: [
      { scope: 'season', field: 'goals', value: 31, holder: '데얀' },
      { scope: 'career', field: 'goals', value: 228, holder: '이동국' },
      { scope: 'career', field: 'assists', value: 110, holder: '염기훈' },
      { scope: 'career', field: 'apps', value: 706, holder: '김병지' },
    ],
  },
  {
    id: 'j1',
    name: 'J1리그',
    leagues: ['jp1'],
    records: [
      { scope: 'season', field: 'goals', value: 36, holder: '나카야마 마사시' },
      { scope: 'career', field: 'goals', value: 191, holder: '오쿠보 요시토' },
      { scope: 'career', field: 'apps', value: 672, holder: '엔도 야스히토' },
    ],
  },
  {
    id: 'epl',
    name: '프리미어리그',
    leagues: ['en1'],
    records: [
      { scope: 'season', field: 'goals', value: 36, holder: '엘링 홀란' },
      {
        scope: 'season',
        field: 'assists',
        value: 21,
        holder: '브루노 페르난데스',
      },
      { scope: 'career', field: 'goals', value: 260, holder: '앨런 시어러' },
      { scope: 'career', field: 'assists', value: 162, holder: '라이언 긱스' },
      { scope: 'career', field: 'apps', value: 658, holder: '제임스 밀너' },
      {
        scope: 'career',
        field: 'cleanSheets',
        value: 202,
        holder: '페트르 체흐',
      },
    ],
  },
  {
    id: 'laliga',
    name: '라리가',
    leagues: ['es1'],
    records: [
      { scope: 'season', field: 'goals', value: 50, holder: '리오넬 메시' },
      { scope: 'season', field: 'assists', value: 21, holder: '리오넬 메시' },
      { scope: 'career', field: 'goals', value: 474, holder: '리오넬 메시' },
      {
        scope: 'career',
        field: 'apps',
        value: 622,
        holder: '수비사레타·호아킨',
      },
    ],
  },
  {
    id: 'bundesliga',
    name: '분데스리가',
    leagues: ['de1'],
    records: [
      {
        scope: 'season',
        field: 'goals',
        value: 41,
        holder: '로베르트 레반도프스키',
      },
      { scope: 'season', field: 'assists', value: 21, holder: '토마스 뮐러' },
      { scope: 'career', field: 'goals', value: 365, holder: '게르트 뮐러' },
      {
        scope: 'career',
        field: 'apps',
        value: 602,
        holder: '카를하인츠 쾨르벨',
      },
    ],
  },
  {
    id: 'seriea',
    name: '세리에 A',
    leagues: ['it1'],
    records: [
      { scope: 'season', field: 'goals', value: 36, holder: '이과인·임모빌레' },
      {
        scope: 'season',
        field: 'assists',
        value: 18,
        holder: '페데리코 디마르코',
      },
      { scope: 'career', field: 'goals', value: 274, holder: '실비오 피올라' },
      { scope: 'career', field: 'apps', value: 657, holder: '잔루이지 부폰' },
    ],
  },
  {
    id: 'ligue1',
    name: '리그 1',
    leagues: ['fr1'],
    records: [
      {
        scope: 'season',
        field: 'goals',
        value: 44,
        holder: '요시프 스코블라르',
      },
      { scope: 'career', field: 'goals', value: 299, holder: '델리오 오니스' },
      { scope: 'career', field: 'apps', value: 618, holder: '미카엘 랑드로' },
    ],
  },
];
