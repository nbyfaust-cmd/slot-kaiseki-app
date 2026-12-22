import { describe, expect, it } from 'vitest';
import { calculateSettingProbabilities, createEmptyJudgeInput } from '../settingJudge';
import type { MachineData } from '../../types/machine';

const mockMachine: MachineData = {
  id: 'mock',
  name: 'テスト機種',
  shortName: 'テスト',
  manufacturer: 'テストメーカー',
  releaseDate: '2026年',
  machineType: 'AT機',
  pureIncrease: '3.0枚',
  accentColor: '#6366f1',
  summary: 'テスト',
  availableSettings: ['1', '2', '3', '4', '5', '6'],
  specTable: [
    {
      label: '出玉率',
      values: {
        '1': '97.5%',
        '2': '98.5%',
        '3': '100.5%',
        '4': '105.0%',
        '5': '109.0%',
        '6': '114.0%',
      },
    },
  ],
  gameFlow: [],
  playGuide: [],
  ceiling: {
    ceilingCondition: '',
    ceilingReward: '',
    resetInfo: '',
    aimingPoint: '',
    quitTiming: '',
  },
  effects: [],
  lotteryTables: [],
  judgeConfig: {
    factors: [
      {
        id: 'at_hit',
        group: '初当り',
        label: 'AT初当り',
        denominatorMode: 'normal_games',
        valueType: 'denominator',
        probs: { '1': 400, '2': 380, '3': 350, '4': 300, '5': 260, '6': 220 },
      },
      {
        id: 'weak_cherry',
        group: '小役',
        label: '弱チェリー',
        denominatorMode: 'total_games',
        valueType: 'denominator',
        probs: { '1': 100, '2': 95, '3': 90, '4': 85, '5': 80, '6': 75 },
      },
      {
        id: 'unknown_factor',
        group: '未判明',
        label: '調査中項目',
        denominatorMode: 'total_games',
        valueType: 'percent',
        probs: { '1': 10, '2': null, '3': null, '4': null, '5': null, '6': 20 },
      },
    ],
    confirmRules: [
      {
        id: 'gold',
        group: 'トロフィー',
        label: '金トロフィー',
        kind: 'confirm',
        allowedSettings: ['4', '5', '6'],
      },
      {
        id: 'even_confirm',
        group: '終了画面',
        label: '偶数確定画面',
        kind: 'confirm',
        allowedSettings: ['2', '4', '6'],
      },
      {
        id: 'odd_confirm',
        group: '終了画面',
        label: '奇数確定画面',
        kind: 'confirm',
        allowedSettings: ['1', '3', '5'],
      },
      {
        id: 'high_sug',
        group: 'ボイス',
        label: '高設定示唆強',
        kind: 'suggest',
        allowedSettings: ['4', '5', '6'],
        weights: { '1': 1, '2': 1, '3': 1.5, '4': 3, '5': 4, '6': 5 },
      },
    ],
  },
  updatedAt: '2026-12-22',
};

describe('calculateSettingProbabilities', () => {
  it('初期状態では均等確率になり未判明項目はスキップされる', () => {
    const input = createEmptyJudgeInput('flat');
    const res = calculateSettingProbabilities(mockMachine, input);
    expect(res.hasConflict).toBe(false);
    expect(res.probabilities['1']).toBeCloseTo(100 / 6, 3);
    expect(res.probabilities['6']).toBeCloseTo(100 / 6, 3);
    expect(res.usedFactorCount).toBe(0);
    expect(res.skippedFactors.some((s) => s.id === 'unknown_factor')).toBe(true);
  });

  it('高設定寄りの実戦データで設定6の期待度が最も高くなる', () => {
    const input = createEmptyJudgeInput('flat');
    input.totalGames = 5000;
    input.normalGames = 4000;
    input.factors = {
      at_hit: { count: 19 }, // 1/210.5
      weak_cherry: { count: 68 }, // 1/73.5
    };
    const res = calculateSettingProbabilities(mockMachine, input);
    expect(res.topSetting).toBe('6');
    expect(res.highSettingProb4Plus).toBeGreaterThan(70);
    expect(res.expectedPayout).not.toBeNull();
    expect(res.expectedPayout!).toBeGreaterThan(108);
  });

  it('確定演出の積集合で絞り込みができる', () => {
    const input = createEmptyJudgeInput('flat');
    input.confirmChecks = { gold: true, even_confirm: true };
    const res = calculateSettingProbabilities(mockMachine, input);
    expect(res.hasConflict).toBe(false);
    expect(res.confirmedSettings).toEqual(['4', '6']);
    expect(res.probabilities['1']).toBe(0);
    expect(res.probabilities['2']).toBe(0);
    expect(res.probabilities['3']).toBe(0);
    expect(res.probabilities['5']).toBe(0);
    expect(res.probabilities['4'] + res.probabilities['6']).toBeCloseTo(100, 3);
  });

  it('矛盾する確定演出の組み合わせを検出できる', () => {
    const input = createEmptyJudgeInput('flat');
    input.confirmChecks = { even_confirm: true, odd_confirm: true };
    const res = calculateSettingProbabilities(mockMachine, input);
    expect(res.hasConflict).toBe(true);
    expect(res.topSetting).toBeNull();
  });

  it('示唆演出のON/OFFで結果が変化する', () => {
    const input = createEmptyJudgeInput('flat');
    input.suggestCounts = { high_sug: 3 };
    input.includeSuggestions = true;
    const withSug = calculateSettingProbabilities(mockMachine, input);
    const withoutSug = calculateSettingProbabilities(mockMachine, {
      ...input,
      includeSuggestions: false,
    });
    expect(withSug.highSettingProb4Plus).toBeGreaterThan(withoutSug.highSettingProb4Plus);
  });

  it('5段階設定でも合計100%になる', () => {
    const fiveSettingMachine: MachineData = {
      ...mockMachine,
      availableSettings: ['1', '2', '4', '5', '6'],
    };
    const input = createEmptyJudgeInput('flat');
    const res = calculateSettingProbabilities(fiveSettingMachine, input);
    expect(res.probabilities['3']).toBe(0);
    const sum = Object.values(res.probabilities).reduce((a, b) => a + b, 0);
    expect(sum).toBeCloseTo(100, 4);
  });

  it('大試行回数でもNaNやアンダーフローを起こさない', () => {
    const input = createEmptyJudgeInput('flat');
    input.totalGames = 100000;
    input.normalGames = 80000;
    input.factors = {
      at_hit: { count: 360 },
      weak_cherry: { count: 1330 },
    };
    const res = calculateSettingProbabilities(mockMachine, input);
    const sum = Object.values(res.probabilities).reduce((a, b) => a + b, 0);
    expect(Number.isFinite(sum)).toBe(true);
    expect(sum).toBeCloseTo(100, 3);
    expect(res.topSetting).toBe('6');
  });
});
