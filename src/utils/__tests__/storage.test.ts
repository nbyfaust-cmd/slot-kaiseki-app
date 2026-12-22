import { beforeEach, describe, expect, it } from 'vitest';
import type { MachineData } from '../../types/machine';
import { loadMachines, saveMachines } from '../storage';

function makeMachine(id: string, name: string, updatedAt: string, isCustom?: boolean): MachineData {
  return {
    id,
    name,
    shortName: name,
    manufacturer: 'テスト',
    releaseDate: '2025年',
    machineType: 'AT機',
    pureIncrease: '2.6枚',
    accentColor: '#ec4899',
    summary: 'テスト概要',
    availableSettings: ['1', '2', '3', '4', '5', '6'],
    specTable: [],
    gameFlow: [],
    playGuide: [],
    ceiling: {
      ceilingCondition: '950pt',
      ceilingReward: 'ボーナス',
      resetInfo: '',
      aimingPoint: '',
      quitTiming: '',
    },
    effects: [],
    lotteryTables: [],
    judgeConfig: { factors: [], confirmRules: [] },
    updatedAt,
    isCustom,
  };
}

class MemoryStorage {
  private store = new Map<string, string>();
  getItem(k: string) {
    return this.store.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    this.store.set(k, v);
  }
  removeItem(k: string) {
    this.store.delete(k);
  }
  clear() {
    this.store.clear();
  }
}

describe('loadMachines auto-update merge', () => {
  const memory = new MemoryStorage();

  beforeEach(() => {
    memory.clear();
    Object.defineProperty(globalThis, 'window', {
      value: { localStorage: memory },
      configurable: true,
    });
  });

  it('未編集の内蔵機種は新しいupdatedAtのデフォルトデータで自動更新される', () => {
    const oldBuiltIn = makeMachine('magia-record', '旧マギレコ', '2026-09-30', false);
    const newBuiltIn = makeMachine('magia-record', '新マギレコ', '2026-12-23', false);
    saveMachines([oldBuiltIn]);

    const loaded = loadMachines([newBuiltIn]);
    expect(loaded).toHaveLength(1);
    expect(loaded[0].name).toBe('新マギレコ');
    expect(loaded[0].updatedAt).toBe('2026-12-23');
  });

  it('ユーザー編集済みの内蔵機種(isCustom=true)は上書きされない', () => {
    const editedBuiltIn = makeMachine('magia-record', '自分の編集版', '2026-10-01', true);
    const newBuiltIn = makeMachine('magia-record', '新マギレコ', '2026-12-23', false);
    saveMachines([editedBuiltIn]);

    const loaded = loadMachines([newBuiltIn]);
    expect(loaded).toHaveLength(1);
    expect(loaded[0].name).toBe('自分の編集版');
  });

  it('新規追加したカスタム機種はそのまま保持される', () => {
    const oldBuiltIn = makeMachine('magia-record', '旧マギレコ', '2026-09-30', false);
    const customMachine = makeMachine('custom-1', '自作機種', '2026-11-01', true);
    const newBuiltIn = makeMachine('magia-record', '新マギレコ', '2026-12-23', false);
    saveMachines([customMachine, oldBuiltIn]);

    const loaded = loadMachines([newBuiltIn]);
    expect(loaded).toHaveLength(2);
    expect(loaded[0].name).toBe('自作機種');
    expect(loaded[1].name).toBe('新マギレコ');
  });
});
