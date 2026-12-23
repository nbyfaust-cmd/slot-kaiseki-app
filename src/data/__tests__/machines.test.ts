import { describe, expect, it } from 'vitest';
import { DEFAULT_MACHINES } from '../machines';

describe('DEFAULT_MACHINES data integrity', () => {
  it('10機種が登録され、IDが重複していない', () => {
    expect(DEFAULT_MACHINES.length).toBe(10);
    const ids = new Set(DEFAULT_MACHINES.map((m) => m.id));
    expect(ids.size).toBe(10);
  });

  it('全機種が必須セクション・設定判別要素を保持している', () => {
    for (const m of DEFAULT_MACHINES) {
      expect(m.name.length).toBeGreaterThan(0);
      expect(m.availableSettings.length).toBeGreaterThanOrEqual(4);
      expect(m.specTable.length).toBeGreaterThan(0);
      expect(m.gameFlow.length).toBeGreaterThan(0);
      expect(m.playGuide.length).toBeGreaterThan(0);
      expect(m.ceiling.ceilingCondition.length).toBeGreaterThan(0);
      expect(m.effects.length).toBeGreaterThan(0);
      expect(m.lotteryTables.length).toBeGreaterThan(0);
      expect(m.judgeConfig.factors.length).toBeGreaterThan(0);

      for (const t of m.lotteryTables) {
        expect(t.headers.length).toBeGreaterThan(1);
        for (const row of t.rows) {
          expect(row.length).toBe(t.headers.length);
        }
      }
    }
  });

  it('全機種が詳細な朝一・狙い目・やめどき(strategy)と最新更新日を保持している', () => {
    for (const m of DEFAULT_MACHINES) {
      expect(m.updatedAt >= '2026-12-24').toBe(true);
      expect(m.strategy).toBeDefined();
      expect(m.strategy!.reset.summary.length).toBeGreaterThan(0);
      expect(m.strategy!.reset.benefits.length).toBeGreaterThan(0);
      expect(m.strategy!.reset.judgeMethod.length).toBeGreaterThan(0);
      expect(m.strategy!.aiming.summary.length).toBeGreaterThan(0);
      expect(m.strategy!.aiming.targets.length).toBeGreaterThan(0);
      expect(m.strategy!.quit.basicRule.length).toBeGreaterThan(0);
      expect(m.strategy!.quit.followConditions.length).toBeGreaterThan(0);
    }
  });
});
