import type {
  FactorResultDetail,
  JudgeConfig,
  JudgeCountFactor,
  JudgeInputState,
  JudgeResult,
  MachineData,
  PriorMode,
  SettingKey,
} from '../types/machine';

export function createEmptyJudgeInput(
  priorMode: PriorMode = 'flat',
  defaultConfig?: JudgeConfig
): JudgeInputState {
  const resolvedPrior = defaultConfig?.defaultPrior ?? priorMode;
  return {
    totalGames: 0,
    normalGames: 0,
    factors: {},
    confirmChecks: {},
    suggestCounts: {},
    priorMode: resolvedPrior,
    includeSuggestions: true,
  };
}

function getPriorWeights(settings: SettingKey[], mode: PriorMode): Record<SettingKey, number> {
  const lowTable: Record<SettingKey, number> = {
    '1': 3.5,
    '2': 2.8,
    '3': 1.5,
    '4': 1.2,
    '5': 0.65,
    '6': 0.35,
  };
  const highTable: Record<SettingKey, number> = {
    '1': 0.5,
    '2': 0.8,
    '3': 1.0,
    '4': 1.5,
    '5': 1.8,
    '6': 2.0,
  };
  const weights: Record<SettingKey, number> = {
    '1': 0,
    '2': 0,
    '3': 0,
    '4': 0,
    '5': 0,
    '6': 0,
  };
  let sum = 0;
  for (const s of settings) {
    const w = mode === 'flat' ? 1 : mode === 'low' ? lowTable[s] : highTable[s];
    weights[s] = w;
    sum += w;
  }
  if (sum > 0) {
    for (const s of settings) {
      weights[s] /= sum;
    }
  }
  return weights;
}

function factorValueToProbability(factor: JudgeCountFactor, raw: number): number | null {
  if (!Number.isFinite(raw) || raw <= 0) return null;
  if (factor.valueType === 'denominator') {
    if (raw < 1) return null;
    const p = 1 / raw;
    return p >= 1 ? 0.999999 : p;
  }
  // percent
  const p = raw / 100;
  if (p <= 0) return null;
  return p >= 1 ? 0.999999 : p;
}

function formatObserved(factor: JudgeCountFactor, count: number, trials: number): string {
  if (trials <= 0) return '-';
  if (count <= 0) {
    return factor.valueType === 'percent' ? '0.0%' : '0回';
  }
  if (factor.valueType === 'percent') {
    return `${((count / trials) * 100).toFixed(1)}%`;
  }
  return `1/${(trials / count).toFixed(1)}`;
}

function parsePayoutFromSpec(machine: MachineData): Partial<Record<SettingKey, number>> {
  const row = machine.specTable.find(
    (r) =>
      r.label.includes('出玉率') ||
      r.label.includes('機械割') ||
      r.label.includes('PAYOUT')
  );
  if (!row) return {};
  const map: Partial<Record<SettingKey, number>> = {};
  for (const s of machine.availableSettings) {
    const raw = row.values[s];
    if (!raw) continue;
    const match = raw.match(/(\d{2,3}(?:\.\d+)?)/);
    if (match) {
      const val = parseFloat(match[1]);
      if (Number.isFinite(val) && val > 50 && val < 200) {
        map[s] = val;
      }
    }
  }
  return map;
}

function clampProb(p: number): number {
  if (p < 1e-9) return 1e-9;
  if (p > 1 - 1e-9) return 1 - 1e-9;
  return p;
}

export function calculateSettingProbabilities(
  machine: MachineData,
  input: JudgeInputState
): JudgeResult {
  const activeSettings: SettingKey[] =
    machine.availableSettings.length > 0 ? machine.availableSettings : ['1', '2', '3', '4', '5', '6'];

  const zeroProbs: Record<SettingKey, number> = {
    '1': 0,
    '2': 0,
    '3': 0,
    '4': 0,
    '5': 0,
    '6': 0,
  };

  // 1. 確定演出による絞り込み
  const confirmChecks = input.confirmChecks ?? {};
  const activeConfirmRules = machine.judgeConfig.confirmRules.filter(
    (r) => r.kind === 'confirm' && Boolean(confirmChecks[r.id])
  );

  let allowedSet = new Set<SettingKey>(activeSettings);
  const conflictLabels: string[] = [];

  for (const rule of activeConfirmRules) {
    const ruleSet = new Set(rule.allowedSettings.filter((s) => activeSettings.includes(s)));
    const nextAllowed = new Set<SettingKey>();
    for (const s of allowedSet) {
      if (ruleSet.has(s)) nextAllowed.add(s);
    }
    if (nextAllowed.size === 0) {
      conflictLabels.push(rule.label);
    }
    allowedSet = nextAllowed;
  }

  const hasConflict = activeConfirmRules.length > 0 && allowedSet.size === 0;
  const confirmedSettings =
    activeConfirmRules.length > 0 && !hasConflict ? Array.from(allowedSet) : null;

  // 2. 対数尤度計算（事前確率で初期化）
  const priors = getPriorWeights(activeSettings, input.priorMode);
  const logLikes: Record<SettingKey, number> = {
    '1': 0,
    '2': 0,
    '3': 0,
    '4': 0,
    '5': 0,
    '6': 0,
  };
  for (const s of activeSettings) {
    logLikes[s] = Math.log(Math.max(priors[s], 1e-12));
  }

  const factorDetails: FactorResultDetail[] = [];
  const skippedFactors: { id: string; label: string; reason: string }[] = [];
  let usedFactorCount = 0;

  for (const factor of machine.judgeConfig.factors) {
    const fInput = input.factors[factor.id];
    const count = Math.max(0, Math.floor(fInput?.count ?? 0));
    let trials = 0;
    if (factor.denominatorMode === 'total_games') {
      trials = Math.max(0, Math.floor(input.totalGames));
    } else if (factor.denominatorMode === 'normal_games') {
      trials = Math.max(0, Math.floor(input.normalGames));
    } else {
      trials = Math.max(0, Math.floor(fInput?.customDenominator ?? 0));
    }

    // 設定値の妥当性チェック
    const parsedProbs: Partial<Record<SettingKey, number>> = {};
    let missingProb = false;
    for (const s of activeSettings) {
      const raw = factor.probs[s];
      if (raw === null || raw === undefined) {
        missingProb = true;
        break;
      }
      const p = factorValueToProbability(factor, raw);
      if (p === null) {
        missingProb = true;
        break;
      }
      parsedProbs[s] = p;
    }

    if (missingProb) {
      const reason = '未判明・設定値なし';
      skippedFactors.push({ id: factor.id, label: factor.label, reason });
      factorDetails.push({
        id: factor.id,
        label: factor.label,
        group: factor.group,
        count,
        trials,
        observedDisplay: formatObserved(factor, count, trials),
        observedProb: trials > 0 ? count / trials : null,
        closestSetting: null,
        used: false,
        skipReason: reason,
      });
      continue;
    }

    if (trials <= 0) {
      const reason = '試行回数が0';
      skippedFactors.push({ id: factor.id, label: factor.label, reason });
      factorDetails.push({
        id: factor.id,
        label: factor.label,
        group: factor.group,
        count,
        trials,
        observedDisplay: '-',
        observedProb: null,
        closestSetting: null,
        used: false,
        skipReason: reason,
      });
      continue;
    }

    const safeCount = Math.min(count, trials);
    const observedProb = safeCount / trials;

    // 最も近い設定を算出
    let closestSetting: SettingKey | null = null;
    let minDiff = Infinity;
    for (const s of activeSettings) {
      const p = parsedProbs[s]!;
      const diff = Math.abs(p - observedProb);
      if (diff < minDiff) {
        minDiff = diff;
        closestSetting = s;
      }
    }

    // 二項分布の対数尤度を加算
    for (const s of activeSettings) {
      const p = clampProb(parsedProbs[s]!);
      logLikes[s] += safeCount * Math.log(p) + (trials - safeCount) * Math.log(1 - p);
    }

    usedFactorCount++;
    factorDetails.push({
      id: factor.id,
      label: factor.label,
      group: factor.group,
      count: safeCount,
      trials,
      observedDisplay: formatObserved(factor, safeCount, trials),
      observedProb,
      closestSetting,
      used: true,
    });
  }

  // 3. 示唆演出の重み加算
  let usedSuggestCount = 0;
  if (input.includeSuggestions) {
    const suggestCounts = input.suggestCounts ?? {};
    for (const rule of machine.judgeConfig.confirmRules) {
      if (rule.kind !== 'suggest') continue;
      const times = Math.max(0, Math.floor(suggestCounts[rule.id] ?? 0));
      if (times <= 0) continue;

      usedSuggestCount += times;
      for (const s of activeSettings) {
        const w = rule.weights?.[s];
        const effectiveWeight =
          w !== undefined && Number.isFinite(w) && w > 0
            ? w
            : rule.allowedSettings.includes(s)
              ? 1.5
              : 0.7;
        logLikes[s] += times * Math.log(clampProb(effectiveWeight / 100) * 100);
      }
    }
  }

  // 4. 矛盾時は均等ゼロ返却
  if (hasConflict) {
    return {
      probabilities: zeroProbs,
      activeSettings,
      topSetting: null,
      highSettingProb4Plus: 0,
      highSettingProb5Plus: 0,
      oddProb: 0,
      evenProb: 0,
      expectedPayout: null,
      hasConflict: true,
      conflictLabels,
      confirmedSettings: [],
      usedFactorCount,
      usedSuggestCount,
      factorDetails,
      skippedFactors,
    };
  }

  // 5. Log-Sum-Exp で正規化
  const candidateSettings = activeSettings.filter((s) => allowedSet.has(s));
  let maxLog = -Infinity;
  for (const s of candidateSettings) {
    if (logLikes[s] > maxLog) maxLog = logLikes[s];
  }

  const expVals: Partial<Record<SettingKey, number>> = {};
  let sumExp = 0;
  for (const s of candidateSettings) {
    const v = Math.exp(logLikes[s] - maxLog);
    expVals[s] = v;
    sumExp += v;
  }

  const probabilities: Record<SettingKey, number> = { ...zeroProbs };
  if (sumExp > 0) {
    for (const s of candidateSettings) {
      probabilities[s] = ((expVals[s] ?? 0) / sumExp) * 100;
    }
  } else {
    const even = 100 / candidateSettings.length;
    for (const s of candidateSettings) {
      probabilities[s] = even;
    }
  }

  // 6. サマリー集計
  let topSetting: SettingKey | null = candidateSettings[0] ?? null;
  let topProb = -1;
  let highSettingProb4Plus = 0;
  let highSettingProb5Plus = 0;
  let oddProb = 0;
  let evenProb = 0;

  for (const s of activeSettings) {
    const prob = probabilities[s];
    if (prob > topProb) {
      topProb = prob;
      topSetting = s;
    }
    const num = Number(s);
    if (num >= 4) highSettingProb4Plus += prob;
    if (num >= 5) highSettingProb5Plus += prob;
    if (num % 2 === 1) oddProb += prob;
    else evenProb += prob;
  }

  const payoutMap = parsePayoutFromSpec(machine);
  const hasAllPayouts = activeSettings.every((s) => payoutMap[s] !== undefined);
  let expectedPayout: number | null = null;
  if (hasAllPayouts) {
    expectedPayout = activeSettings.reduce(
      (acc, s) => acc + (probabilities[s] / 100) * (payoutMap[s] ?? 0),
      0
    );
  }

  return {
    probabilities,
    activeSettings,
    topSetting,
    highSettingProb4Plus,
    highSettingProb5Plus,
    oddProb,
    evenProb,
    expectedPayout,
    hasConflict: false,
    conflictLabels: [],
    confirmedSettings,
    usedFactorCount,
    usedSuggestCount,
    factorDetails,
    skippedFactors,
  };
}
