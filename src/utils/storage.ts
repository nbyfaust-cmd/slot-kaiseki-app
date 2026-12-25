import type { JudgeHistoryRecord, JudgeInputState, MachineData } from '../types/machine';
import { createEmptyJudgeInput } from './settingJudge';

const KEYS = {
  machines: 'slot_kaiseki_machines_v1',
  deletedBuiltIns: 'slot_kaiseki_deleted_builtins_v1',
  favorites: 'slot_kaiseki_favorites_v1',
  judgeInputs: 'slot_kaiseki_judge_inputs_v1',
  judgeHistory: 'slot_kaiseki_judge_history_v1',
} as const;

function loadDeletedBuiltIns(): string[] {
  const raw = safeReadJson<unknown>(KEYS.deletedBuiltIns, []);
  return Array.isArray(raw) ? raw.filter((v): v is string => typeof v === 'string') : [];
}

function saveDeletedBuiltIns(ids: string[]): void {
  safeWriteJson(KEYS.deletedBuiltIns, ids);
}

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson<T>(key: string, value: T): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function isValidMachineData(item: unknown): item is MachineData {
  if (!item || typeof item !== 'object') return false;
  const m = item as Record<string, unknown>;
  return (
    typeof m.id === 'string' &&
    m.id.trim().length > 0 &&
    typeof m.name === 'string' &&
    m.name.trim().length > 0 &&
    Array.isArray(m.availableSettings) &&
    m.availableSettings.length > 0 &&
    Array.isArray(m.specTable) &&
    Array.isArray(m.gameFlow) &&
    Array.isArray(m.playGuide) &&
    Boolean(m.ceiling && typeof m.ceiling === 'object') &&
    Array.isArray(m.effects) &&
    Array.isArray(m.lotteryTables) &&
    Boolean(m.judgeConfig && typeof m.judgeConfig === 'object')
  );
}

export function loadMachines(defaultMachines: MachineData[]): MachineData[] {
  const saved = safeReadJson<unknown>(KEYS.machines, null);
  if (!Array.isArray(saved) || saved.length === 0) {
    return defaultMachines;
  }
  const valid = saved.filter(isValidMachineData);
  if (valid.length === 0) return defaultMachines;

  const defaultMap = new Map<string, MachineData>();
  for (const d of defaultMachines) defaultMap.set(d.id, d);

  let changed = false;
  const merged = valid.map((m) => {
    const def = defaultMap.get(m.id);
    if (def && !m.isCustom && def.updatedAt > m.updatedAt) {
      changed = true;
      return def;
    }
    return m;
  });

  // 新しく追加された内蔵機種（手動削除されていないもの）を自動追記
  const existingIds = new Set(merged.map((m) => m.id));
  const deletedSet = new Set(loadDeletedBuiltIns());
  for (const def of defaultMachines) {
    if (!existingIds.has(def.id) && !deletedSet.has(def.id)) {
      merged.push(def);
      existingIds.add(def.id);
      changed = true;
    }
  }

  if (changed) {
    saveMachines(merged);
  }
  return merged;
}

export function saveMachines(machines: MachineData[]): boolean {
  return safeWriteJson(KEYS.machines, machines);
}

export function upsertMachine(machines: MachineData[], target: MachineData): MachineData[] {
  const idx = machines.findIndex((m) => m.id === target.id);
  const updatedTarget: MachineData = {
    ...target,
    updatedAt: new Date().toISOString().slice(0, 10),
  };
  let next: MachineData[];
  if (idx >= 0) {
    next = machines.map((m, i) => (i === idx ? updatedTarget : m));
  } else {
    next = [updatedTarget, ...machines];
  }
  saveMachines(next);
  return next;
}

export function deleteMachine(machines: MachineData[], id: string): MachineData[] {
  const next = machines.filter((m) => m.id !== id);
  const deleted = loadDeletedBuiltIns();
  if (!deleted.includes(id)) {
    saveDeletedBuiltIns([...deleted, id]);
  }
  saveMachines(next);
  return next;
}

export function resetToDefaultMachines(defaultMachines: MachineData[]): MachineData[] {
  saveDeletedBuiltIns([]);
  saveMachines(defaultMachines);
  return defaultMachines;
}

export function exportMachinesJson(machines: MachineData[]): string {
  return JSON.stringify(
    {
      version: 1,
      exportedAt: new Date().toISOString(),
      machines,
    },
    null,
    2
  );
}

export function importMachinesJson(
  jsonText: string,
  currentMachines: MachineData[],
  mode: 'replace' | 'merge'
): { ok: true; machines: MachineData[]; count: number } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return { ok: false, error: 'JSONの形式が正しくありません。' };
  }

  let list: unknown[];
  if (Array.isArray(parsed)) {
    list = parsed;
  } else if (
    parsed &&
    typeof parsed === 'object' &&
    Array.isArray((parsed as Record<string, unknown>).machines)
  ) {
    list = (parsed as { machines: unknown[] }).machines;
  } else {
    return { ok: false, error: 'machines配列が見つかりません。' };
  }

  const valid = list.filter(isValidMachineData);
  if (valid.length === 0) {
    return { ok: false, error: '有効な機種データが含まれていません。' };
  }

  if (mode === 'replace') {
    saveMachines(valid);
    return { ok: true, machines: valid, count: valid.length };
  }

  const map = new Map<string, MachineData>();
  for (const m of currentMachines) map.set(m.id, m);
  for (const m of valid) map.set(m.id, m);
  const merged = Array.from(map.values());
  saveMachines(merged);
  return { ok: true, machines: merged, count: valid.length };
}

export function loadFavorites(): string[] {
  const raw = safeReadJson<unknown>(KEYS.favorites, []);
  return Array.isArray(raw) ? raw.filter((v): v is string => typeof v === 'string') : [];
}

export function saveFavorites(favs: string[]): void {
  safeWriteJson(KEYS.favorites, favs);
}

export function loadAllJudgeInputs(): Record<string, JudgeInputState> {
  return safeReadJson<Record<string, JudgeInputState>>(KEYS.judgeInputs, {});
}

export function loadJudgeInput(machine: MachineData): JudgeInputState {
  const all = loadAllJudgeInputs();
  const existing = all[machine.id];
  if (!existing) return createEmptyJudgeInput('flat', machine.judgeConfig);
  return {
    totalGames: Number.isFinite(existing.totalGames) ? existing.totalGames : 0,
    normalGames: Number.isFinite(existing.normalGames) ? existing.normalGames : 0,
    factors: existing.factors ?? {},
    confirmChecks: existing.confirmChecks ?? {},
    suggestCounts: existing.suggestCounts ?? {},
    priorMode: existing.priorMode ?? machine.judgeConfig.defaultPrior ?? 'flat',
    includeSuggestions:
      typeof existing.includeSuggestions === 'boolean' ? existing.includeSuggestions : true,
  };
}

export function saveJudgeInput(machineId: string, state: JudgeInputState): void {
  const all = loadAllJudgeInputs();
  all[machineId] = state;
  safeWriteJson(KEYS.judgeInputs, all);
}

export function loadJudgeHistory(): JudgeHistoryRecord[] {
  const raw = safeReadJson<unknown>(KEYS.judgeHistory, []);
  return Array.isArray(raw) ? (raw as JudgeHistoryRecord[]) : [];
}

export function saveJudgeHistory(records: JudgeHistoryRecord[]): void {
  safeWriteJson(KEYS.judgeHistory, records);
}
