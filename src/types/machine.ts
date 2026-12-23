export type SettingKey = '1' | '2' | '3' | '4' | '5' | '6';

export const ALL_SETTINGS: SettingKey[] = ['1', '2', '3', '4', '5', '6'];

export interface SpecTableRow {
  label: string;
  values: Partial<Record<SettingKey, string>>;
  highlight?: 'high' | 'mid' | 'none';
  note?: string;
}

export type GameFlowPhase = 'normal' | 'cz' | 'bonus' | 'at' | 'upper_at' | 'special';

export interface GameFlowStep {
  phase: GameFlowPhase;
  title: string;
  description: string;
  nextLabel?: string;
}

export interface PlayGuideSection {
  title: string;
  category: 'normal' | 'rare' | 'at' | 'bonus' | 'caution';
  steps: string[];
  note?: string;
}

export interface CeilingInfo {
  ceilingCondition: string;
  ceilingReward: string;
  resetInfo: string;
  aimingPoint: string;
  quitTiming: string;
  zoneInfo?: string[];
  notes?: string[];
}

export interface StrategyTargetItem {
  category: string;
  line: string;
  detail?: string;
}

export interface StrategyDetail {
  reset: {
    summary: string;
    benefits: string[];
    judgeMethod: string[];
    caution?: string;
  };
  aiming: {
    summary: string;
    targets: StrategyTargetItem[];
    caution?: string;
  };
  quit: {
    basicRule: string;
    followConditions: string[];
    stopOkConditions?: string[];
    caution?: string;
  };
}

export type EffectImportance = 'high' | 'medium' | 'low';

export interface EffectHintItem {
  id: string;
  category: string;
  title: string;
  description: string;
  importance: EffectImportance;
  hintTag?: string;
}

export interface LotteryTable {
  id: string;
  category: string;
  title: string;
  headers: string[];
  rows: string[][];
  note?: string;
}

export type DenominatorMode = 'total_games' | 'normal_games' | 'custom';
export type ProbValueType = 'denominator' | 'percent';

export interface JudgeCountFactor {
  id: string;
  group: string;
  label: string;
  description?: string;
  denominatorMode: DenominatorMode;
  customDenominatorLabel?: string;
  valueType: ProbValueType;
  probs: Record<SettingKey, number | null>;
}

export interface JudgeConfirmRule {
  id: string;
  group: string;
  label: string;
  description?: string;
  kind: 'confirm' | 'suggest';
  allowedSettings: SettingKey[];
  weights?: Partial<Record<SettingKey, number>>;
  badgeText?: string;
}

export interface JudgeConfig {
  factors: JudgeCountFactor[];
  confirmRules: JudgeConfirmRule[];
  defaultPrior?: 'flat' | 'low' | 'high';
}

export interface MachineData {
  id: string;
  name: string;
  shortName: string;
  manufacturer: string;
  releaseDate: string;
  machineType: string;
  pureIncrease: string;
  accentColor: string;
  summary: string;
  availableSettings: SettingKey[];
  specTable: SpecTableRow[];
  gameFlow: GameFlowStep[];
  playGuide: PlayGuideSection[];
  ceiling: CeilingInfo;
  strategy?: StrategyDetail;
  effects: EffectHintItem[];
  lotteryTables: LotteryTable[];
  judgeConfig: JudgeConfig;
  updatedAt: string;
  isCustom?: boolean;
}

export interface JudgeFactorInput {
  count: number;
  customDenominator?: number;
}

export type PriorMode = 'flat' | 'low' | 'high';

export interface JudgeInputState {
  totalGames: number;
  normalGames: number;
  factors: Record<string, JudgeFactorInput>;
  confirmChecks: Record<string, boolean>;
  suggestCounts: Record<string, number>;
  priorMode: PriorMode;
  includeSuggestions: boolean;
}

export interface FactorResultDetail {
  id: string;
  label: string;
  group: string;
  count: number;
  trials: number;
  observedDisplay: string;
  observedProb: number | null;
  closestSetting: SettingKey | null;
  used: boolean;
  skipReason?: string;
}

export interface JudgeResult {
  probabilities: Record<SettingKey, number>;
  activeSettings: SettingKey[];
  topSetting: SettingKey | null;
  highSettingProb4Plus: number;
  highSettingProb5Plus: number;
  oddProb: number;
  evenProb: number;
  expectedPayout: number | null;
  hasConflict: boolean;
  conflictLabels: string[];
  confirmedSettings: SettingKey[] | null;
  usedFactorCount: number;
  usedSuggestCount: number;
  factorDetails: FactorResultDetail[];
  skippedFactors: { id: string; label: string; reason: string }[];
}

export interface JudgeHistoryRecord {
  id: string;
  machineId: string;
  machineName: string;
  savedAt: string;
  memo: string;
  input: JudgeInputState;
  topSetting: SettingKey | null;
  topProb: number;
  high4Plus: number;
}
