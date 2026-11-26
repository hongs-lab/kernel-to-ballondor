export type Position =
  'ST' | 'LW' | 'RW' | 'CAM' | 'CM' | 'CDM' | 'LB' | 'CB' | 'RB' | 'GK';

export type PositionGroup = 'attack' | 'midfield' | 'defense' | 'keeper';

export type AttrKey =
  | 'pace'
  | 'shooting'
  | 'passing'
  | 'dribbling'
  | 'defending'
  | 'physical'
  | 'diving'
  | 'handling'
  | 'kicking'
  | 'reflexes'
  | 'positioning';

export type Attrs = Record<AttrKey, number>;

export type ActionKey =
  'chances' | 'dribbles' | 'tackles' | 'interceptions' | 'blocks';
export type Actions = Record<ActionKey, number>;
export type StatKey = 'goals' | 'assists' | ActionKey | 'saves' | 'cleanSheets';

export interface Tilt {
  atk: number;
  def: number;
}
export type Foot = 'right' | 'left';
export type Role = 'key' | 'starter' | 'rotation' | 'backup';
export type Curve = 'early' | 'normal' | 'late';
export type Calendar = 'spring' | 'autumn';
export type Confed = 'AFC' | 'UEFA' | 'CONMEBOL' | 'CONCACAF';
export type Stage = 'middle' | 'high' | 'club' | 'uni' | 'pro' | 'military';
export type Phase = 'preseason' | 'summary' | 'offseason' | 'retired';
export type ContinentalId =
  'ucl' | 'uel' | 'uecl' | 'acle' | 'acl2' | 'ccc' | 'lib' | 'sud';
export type CompKind =
  | 'league'
  | 'cup'
  | 'continental'
  | 'cwc'
  | 'national'
  | 'uni-league'
  | 'uni-cup'
  | 'circle-league'
  | 'circle-cup'
  | 'youth-league'
  | 'youth-cup';

export interface Avatar {
  skin: number;
  hair: number;
  hairColor: number;
}

export interface CreationInput {
  seed: number;
  player: string;
  school: string;
  position?: Position;
  focus?: AttrKey[];
}

export interface Candidate {
  styleId: string;
  attrs: Attrs;
  ovr: number;
  total: number;
}

export interface Hidden {
  potential: number;
  curve: Curve;
  speed: number;
  durability: number;
  declineAge: number;
}

export interface Contract {
  clubId: string;
  role: Role;
  wage: number;
  years: number;
  loan: boolean;
  sangmu: boolean;
}

export type OfferKind =
  'pro' | 'transfer' | 'loan' | 'renewal' | 'counter' | 'sangmu' | 'return';

export interface Offer {
  id: string;
  kind: OfferKind;
  clubId: string;
  role: Role;
  wage: number;
  years: number;
  fee: number;
}

export interface PathOption {
  id: string;
  kind:
    | 'stay'
    | 'offer'
    | 'tryout'
    | 'scout'
    | 'sangmu'
    | 'active'
    | 'retire'
    | 'school'
    | 'enroll';
  title: string;
  subtitle: string;
  offer?: Offer;
  school?: string;
  test?: boolean;
  warn?: boolean;
}

export interface Decision {
  title: string;
  body: string;
  options: PathOption[];
  canTransfer: boolean;
  canLoan: boolean;
  canRaise: boolean;
  counterLeft: number;
  counterTried: string[];
  messages: string[];
  notice: string | null;
  advice: string | null;
}

export interface TpOption {
  id: string;
  label: string;
  desc: string;
  chance?: number;
}

export interface TurningPoint {
  def: string;
  title: string;
  body: string;
  scene: string;
  param: string;
  options: TpOption[];
}

export interface TpResult {
  title: string;
  choice: string;
  text: string;
  good: boolean;
}

export interface CompLine extends Actions {
  edgeSum: number;
  id: string;
  name: string;
  kind: CompKind;
  team: string;
  apps: number;
  starts: number;
  minutes: number;
  goals: number;
  assists: number;
  ratingSum: number;
  cleanSheets: number;
  saves: number;
  result: string;
  won: boolean;
  final: string | null;
  games?: MatchLog[];
}

export interface MatchLog {
  stage: string;
  opp: string;
  gf: number;
  ga: number;
  agg?: boolean;
  pk?: 'won' | 'lost';
  goals: number;
  assists: number;
  minutes: number;
}

export interface TableRow {
  id: string;
  name: string;
  p: number;
  w: number;
  d: number;
  l: number;
  gf: number;
  ga: number;
  pts: number;
  mark: '' | 'champion' | 'continental' | 'promotion' | 'relegation';
}

export interface Trophy {
  year: number;
  id: string;
  name: string;
  team: string;
  kind: CompKind;
}

export interface Award {
  year: number;
  id: string;
  name: string;
  detail: string;
}

export interface Reaction {
  kind: 'article' | 'comment';
  source: string;
  user: string;
  text: string;
  tag: string;
  likes: number;
  ago: string;
  fan?: boolean;
  pic?: string;
}

export interface Moment {
  step: number;
  text: string;
  tone: 'good' | 'bad' | 'info' | 'gold';
}

export interface DerbyGame {
  oppId: string;
  opp: string;
  home: boolean;
  gf: number;
  ga: number;
}

export interface SeasonRecord extends Actions {
  edgeSum: number;
  year: number;
  label: string;
  age: number;
  stage: Stage;
  stageLabel: string;
  team: string;
  clubId: string | null;
  leagueId: string | null;
  leagueName: string;
  role: Role | null;
  apps: number;
  starts: number;
  minutes: number;
  goals: number;
  assists: number;
  avgRating: number;
  cleanSheets: number;
  saves: number;
  ovrStart: number;
  ovrEnd: number;
  attrsStart: Attrs;
  attrsEnd: Attrs;
  comps: CompLine[];
  national: CompLine[];
  caps: number;
  trophies: Trophy[];
  awards: Award[];
  ballonRank: number | null;
  ballonScore: number;
  table: TableRow[] | null;
  tableName: string;
  reactions: Reaction[];
  moments: Moment[];
  derby?: DerbyGame[];
  months: string[];
  injuries: string[];
  wage: number;
  value: number;
  notes: string[];
  gpa?: number;
  c0Ban?: boolean;
}

export interface StoryEvent {
  year: number;
  age: number;
  kind: string;
  text: string;
}

export interface World {
  moved: Record<string, string>;
  form: Record<string, number>;
  tables: Record<string, TableRow[]>;
  champions: { year: number; comp: ContinentalId; clubId: string }[];
}

export interface Mods {
  growth: number;
  injury: number;
  wage: number;
  aging: number;
}

export interface NextBoost {
  growth: number;
  gpa: number;
  role: number;
  offers: number;
  injury: number;
  aging: number;
  rival: boolean;
}

export interface Milestones {
  debut: number | null;
  firstGoal: number | null;
  firstTitle: number | null;
  firstCap: number | null;
}

export interface CareerSummary extends Actions {
  name: string;
  number: number;
  position: Position;
  nationality: string;
  major: string;
  avatar: Avatar;
  seasons: number;
  apps: number;
  goals: number;
  assists: number;
  saves: number;
  cleanSheets: number;
  peak: number;
  avgRating: number;
  titles: number;
  awards: number;
  ballon: number;
  clubs: number;
  club: string;
  clubName: string;
  oneClub: boolean;
  caps: number;
  circle: string;
  circleApps: number;
  circleGoals: number;
  uniApps: number;
  uniGoals: number;
  youthApps: number;
  youthGoals: number;
  school: string;
  earnings: number;
  runnerUps: number;
  topFee: number;
  title: string;
  retiredAge: number;
  engine: number;
}

export interface Retired {
  year: number;
  age: number;
  reason: string;
  title: string;
  legends: { clubId: string; name: string; number: number }[];
  summary: CareerSummary;
}

export type StudyPlan = 'balance' | 'train';

export type Action =
  | { t: 'play' }
  | { t: 'ack' }
  | { t: 'decide'; id: string }
  | { t: 'tp'; id: string }
  | { t: 'track'; id: string }
  | { t: 'study'; plan: StudyPlan }
  | { t: 'buy'; id: string }
  | { t: 'request'; kind: 'transfer' | 'loan' | 'raise' }
  | { t: 'counter'; clubId: string }
  | { t: 'retire' };

export interface CareerState {
  v: number;
  seed: number;
  rng: number;
  input: CreationInput;
  log: Action[];

  name: string;
  number: number;
  position: Position;
  altPosition?: Position;
  foot: Foot;
  nationality: string;
  major: string;
  circle: string;
  avatar: Avatar;
  styleId: string;
  attrs: Attrs;
  focus: AttrKey[];
  focusChanges: number;
  hidden: Hidden;

  year: number;
  age: number;
  morale: number;
  reputation: number;
  weakFoot: number;
  weakFootPlan: number;
  injury: { matches: number; major: boolean } | null;
  majorInjuries: number;
  cash: number;
  earnings: number;
  topFee?: number;
  owned: string[];
  shop: string[];
  shopBought: boolean;
  mods: Mods;
  next: NextBoost;

  stage: Stage;
  uniYear: number;
  school: string;
  track: string | null;
  study: StudyPlan;
  graduated: boolean;
  contract: Contract | null;
  parent: Contract | null;
  military: 'none' | 'pending' | 'sangmu' | 'active' | 'done' | 'exempt';
  adapted: string[];
  captainOf: string | null;

  world: World;
  phase: Phase;
  decision: Decision | null;
  tp: TurningPoint | null;
  tpResult: TpResult | null;
  tpSeen: Record<string, number>;
  lastPress: number;

  history: SeasonRecord[];
  trophies: Trophy[];
  awards: Award[];
  ballon: number[];
  story: StoryEvent[];
  milestones: Milestones;
  caps: number;
  intlGoals: number;
  peak: number;
  clubs: string[];
  loans: number;
  lastDelta: number;
  retired: Retired | null;
}
