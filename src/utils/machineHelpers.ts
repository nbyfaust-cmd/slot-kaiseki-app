import type { LotteryTable, MachineData } from '../types/machine';

const SMALL_ROLE_PATTERN = /小役|レア役|スイカ確率/;
const SETTING_HEADER_PATTERN = /^設定[1-6]$/;
const IGNORED_VALUES = new Set(['', '-', '−', '調査中', '?', '不明']);

export function findSmallRoleTables(machine: MachineData): LotteryTable[] {
  return machine.lotteryTables.filter(
    (t) => SMALL_ROLE_PATTERN.test(t.title) || SMALL_ROLE_PATTERN.test(t.category)
  );
}

export function hasSettingDiffInRow(headers: string[], row: string[]): boolean {
  const settingIndexes: number[] = [];
  headers.forEach((h, idx) => {
    if (SETTING_HEADER_PATTERN.test(h.trim())) {
      settingIndexes.push(idx);
    }
  });
  if (settingIndexes.length < 2) return false;

  const uniqueVals = new Set<string>();
  for (const idx of settingIndexes) {
    const raw = (row[idx] ?? '').trim();
    if (!IGNORED_VALUES.has(raw)) {
      uniqueVals.add(raw);
    }
  }
  return uniqueVals.size >= 2;
}
