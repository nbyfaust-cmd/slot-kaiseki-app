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
});
