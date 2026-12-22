import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookmarkPlus,
  ChevronDown,
  ChevronUp,
  History,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  JudgeHistoryRecord,
  JudgeInputState,
  MachineData,
  PriorMode,
  SettingKey,
} from '../../types/machine';
import { calculateSettingProbabilities, createEmptyJudgeInput } from '../../utils/settingJudge';

interface SettingJudgeTabProps {
  machine: MachineData;
  input: JudgeInputState;
  onChangeInput: (next: JudgeInputState) => void;
  history: JudgeHistoryRecord[];
  onSaveHistory: (record: JudgeHistoryRecord) => void;
  onDeleteHistory: (id: string) => void;
  onNotify: (msg: string) => void;
}

const BAR_COLORS: Record<SettingKey, string> = {
  '1': 'bg-slate-400',
  '2': 'bg-sky-400',
  '3': 'bg-emerald-400',
  '4': 'bg-amber-400',
  '5': 'bg-rose-400',
  '6': 'bg-fuchsia-400',
};

const TEXT_COLORS: Record<SettingKey, string> = {
  '1': 'text-slate-300',
  '2': 'text-sky-300',
  '3': 'text-emerald-300',
  '4': 'text-amber-300',
  '5': 'text-rose-300',
  '6': 'text-fuchsia-300',
};

export function SettingJudgeTab({
  machine,
  input,
  onChangeInput,
  history,
  onSaveHistory,
  onDeleteHistory,
  onNotify,
}: SettingJudgeTabProps) {
  const [expandResult, setExpandResult] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [memoText, setMemoText] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const result = useMemo(
    () => calculateSettingProbabilities(machine, input),
    [machine, input]
  );

  const factorGroups = useMemo(() => {
    const map = new Map<string, typeof machine.judgeConfig.factors>();
    for (const f of machine.judgeConfig.factors) {
      const list = map.get(f.group) ?? [];
      list.push(f);
      map.set(f.group, list);
    }
    return Array.from(map.entries());
  }, [machine.judgeConfig.factors]);

  const confirmRules = useMemo(
    () => machine.judgeConfig.confirmRules.filter((r) => r.kind === 'confirm'),
    [machine.judgeConfig.confirmRules]
  );

  const suggestRules = useMemo(
    () => machine.judgeConfig.confirmRules.filter((r) => r.kind === 'suggest'),
    [machine.judgeConfig.confirmRules]
  );

  const machineHistory = useMemo(
    () => history.filter((h) => h.machineId === machine.id),
    [history, machine.id]
  );

  const factorDetailMap = useMemo(() => {
    const map = new Map<string, (typeof result.factorDetails)[number]>();
    for (const d of result.factorDetails) map.set(d.id, d);
    return map;
  }, [result.factorDetails]);

  const addGames = (field: 'totalGames' | 'normalGames', delta: number) => {
    const nextVal = Math.max(0, (input[field] || 0) + delta);
    onChangeInput({ ...input, [field]: nextVal });
  };

  const setFactorCount = (id: string, val: number) => {
    const prev = input.factors[id] ?? { count: 0 };
    onChangeInput({
      ...input,
      factors: {
        ...input.factors,
        [id]: { ...prev, count: Math.max(0, Math.floor(val || 0)) },
      },
    });
  };

  const setFactorCustomDenom = (id: string, val: number) => {
    const prev = input.factors[id] ?? { count: 0 };
    onChangeInput({
      ...input,
      factors: {
        ...input.factors,
        [id]: { ...prev, customDenominator: Math.max(0, Math.floor(val || 0)) },
      },
    });
  };

  const toggleConfirm = (id: string) => {
    onChangeInput({
      ...input,
      confirmChecks: {
        ...input.confirmChecks,
        [id]: !input.confirmChecks[id],
      },
    });
  };

  const addSuggestCount = (id: string, delta: number) => {
    const next = Math.max(0, (input.suggestCounts[id] ?? 0) + delta);
    onChangeInput({
      ...input,
      suggestCounts: {
        ...input.suggestCounts,
        [id]: next,
      },
    });
  };

  const handleSave = () => {
    const topProb = result.topSetting ? result.probabilities[result.topSetting] : 0;
    const record: JudgeHistoryRecord = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      machineId: machine.id,
      machineName: machine.shortName || machine.name,
      savedAt: new Date().toLocaleString('ja-JP', {
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      }),
      memo: memoText.trim() || `${input.totalGames}G時点`,
      input: JSON.parse(JSON.stringify(input)) as JudgeInputState,
      topSetting: result.topSetting,
      topProb,
      high4Plus: result.highSettingProb4Plus,
    };
    onSaveHistory(record);
    setMemoText('');
    onNotify('判別結果を履歴に保存しました');
  };

  const handleReset = () => {
    onChangeInput(createEmptyJudgeInput('flat', machine.judgeConfig));
    setConfirmReset(false);
    onNotify('入力値をリセットしました');
  };

  const topProb = result.topSetting ? result.probabilities[result.topSetting] : 0;

  return (
    <div className="space-y-3.5 pb-6">
      {/* スティッキー判別結果サマリー */}
      <div className="sticky top-[60px] z-20 -mx-1 px-1 pt-1">
        <div
          className={`rounded-2xl border shadow-xl shadow-black/50 backdrop-blur-md overflow-hidden ${
            result.hasConflict
              ? 'bg-rose-950/95 border-rose-500/70'
              : result.confirmedSettings && result.confirmedSettings.length > 0
                ? 'bg-[#131a2a]/95 border-amber-400/70'
                : 'bg-[#131a2a]/95 border-indigo-500/40'
          }`}
        >
          <button
            type="button"
            onClick={() => setExpandResult((v) => !v)}
            className="w-full px-3.5 py-2.5 text-left"
          >
            {result.hasConflict ? (
              <div className="flex items-center gap-2 text-rose-200">
                <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold">確定演出に矛盾があります</div>
                  <div className="text-[10px] text-rose-300 truncate">
                    確認対象: {result.conflictLabels.join('、')}
                  </div>
                </div>
                {expandResult ? (
                  <ChevronUp className="w-4 h-4 shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 shrink-0" />
                )}
              </div>
            ) : (
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/25 text-indigo-200 border border-indigo-400/40 shrink-0">
                      最有力
                    </span>
                    <span
                      className={`text-lg font-black tabular-nums leading-none ${
                        result.topSetting ? TEXT_COLORS[result.topSetting] : 'text-slate-300'
                      }`}
                    >
                      {result.topSetting ? `設定${result.topSetting}` : '-'}
                    </span>
                    <span className="text-xs font-bold text-slate-200 tabular-nums">
                      {topProb.toFixed(1)}%
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div className="text-right leading-tight">
                      <div className="text-[10px] text-slate-400">設定4以上</div>
                      <div className="text-xs font-extrabold text-amber-300 tabular-nums">
                        {result.highSettingProb4Plus.toFixed(1)}%
                      </div>
                    </div>
                    {expandResult ? (
                      <ChevronUp className="w-4 h-4 text-slate-400" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-400" />
                    )}
                  </div>
                </div>

                {/* ミニ棒グラフ */}
                <div
                  className="grid gap-1.5"
                  style={{
                    gridTemplateColumns: `repeat(${result.activeSettings.length}, minmax(0, 1fr))`,
                  }}
                >
                  {result.activeSettings.map((s) => {
                    const p = result.probabilities[s] ?? 0;
                    return (
                      <div key={s} className="space-y-0.5">
                        <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${BAR_COLORS[s]}`}
                            style={{ width: `${Math.max(p, 0)}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between text-[9px] tabular-nums">
                          <span className={`font-bold ${TEXT_COLORS[s]}`}>{s}</span>
                          <span className="text-slate-300">{p.toFixed(0)}%</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </button>

          {/* 展開詳細 */}
          {expandResult && !result.hasConflict && (
            <div className="px-3.5 pb-3 pt-2 border-t border-[#232d45]/80 space-y-2.5 bg-[#0e1422]/70">
              {result.confirmedSettings && result.confirmedSettings.length > 0 && (
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-200 bg-amber-500/15 border border-amber-400/40 rounded-lg px-2.5 py-1.5">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>
                    確定絞り込み中: 設定{result.confirmedSettings.join(' / ')}
                  </span>
                </div>
              )}

              <div className="space-y-1.5">
                {result.activeSettings.map((s) => {
                  const p = result.probabilities[s] ?? 0;
                  return (
                    <div key={s} className="flex items-center gap-2 text-xs">
                      <span className={`w-10 font-bold shrink-0 ${TEXT_COLORS[s]}`}>
                        設定{s}
                      </span>
                      <div className="flex-1 h-2.5 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${BAR_COLORS[s]}`}
                          style={{ width: `${p}%` }}
                        />
                      </div>
                      <span className="w-12 text-right font-bold tabular-nums text-slate-100">
                        {p.toFixed(1)}%
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-3 gap-1.5 pt-1">
                <div className="rounded-lg bg-[#131a2a] border border-[#232d45] p-2 text-center">
                  <div className="text-[10px] text-slate-400">設定5・6</div>
                  <div className="text-xs font-bold text-fuchsia-300 tabular-nums">
                    {result.highSettingProb5Plus.toFixed(1)}%
                  </div>
                </div>
                <div className="rounded-lg bg-[#131a2a] border border-[#232d45] p-2 text-center">
                  <div className="text-[10px] text-slate-400">奇数 / 偶数</div>
                  <div className="text-xs font-bold text-slate-200 tabular-nums">
                    {result.oddProb.toFixed(0)} / {result.evenProb.toFixed(0)}%
                  </div>
                </div>
                <div className="rounded-lg bg-[#131a2a] border border-[#232d45] p-2 text-center">
                  <div className="text-[10px] text-slate-400">期待出玉率</div>
                  <div className="text-xs font-bold text-emerald-300 tabular-nums">
                    {result.expectedPayout !== null
                      ? `${result.expectedPayout.toFixed(2)}%`
                      : '-'}
                  </div>
                </div>
              </div>

              <div className="text-[10px] text-slate-400 flex items-center justify-between">
                <span>
                  計算要素: {result.usedFactorCount}件 / 示唆: {result.usedSuggestCount}回
                </span>
                <span>スキップ: {result.skippedFactors.length}件</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 判別設定オプションバー */}
      <div className="rounded-2xl border border-[#232d45] bg-[#131a2a] p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1 rounded-xl bg-[#0e1422] p-0.5 border border-[#232d45]">
            {(
              [
                { id: 'flat', label: '均等' },
                { id: 'low', label: '低設定寄り' },
                { id: 'high', label: '高設定寄り' },
              ] as { id: PriorMode; label: string }[]
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => onChangeInput({ ...input, priorMode: m.id })}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors ${
                  input.priorMode === m.id
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-400'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() =>
              onChangeInput({
                ...input,
                includeSuggestions: !input.includeSuggestions,
              })
            }
            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-colors ${
              input.includeSuggestions
                ? 'bg-fuchsia-500/20 text-fuchsia-200 border-fuchsia-400/40'
                : 'bg-[#0e1422] text-slate-400 border-[#232d45]'
            }`}
          >
            示唆反映: {input.includeSuggestions ? 'ON' : 'OFF'}
          </button>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="text"
            value={memoText}
            onChange={(e) => setMemoText(e.target.value)}
            placeholder="履歴メモ（例：123番台・夕方）"
            className="flex-1 min-w-0 rounded-xl bg-[#0e1422] border border-[#232d45] px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
          />
          <button
            type="button"
            onClick={handleSave}
            className="px-3 py-2 rounded-xl bg-emerald-600/90 active:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1 shrink-0"
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
            保存
          </button>
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="p-2 rounded-xl bg-slate-800 border border-[#2e3a57] text-slate-300 shrink-0"
            aria-label="入力リセット"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        {confirmReset && (
          <div className="rounded-xl bg-rose-950/35 border border-rose-500/40 p-2.5 flex items-center justify-between gap-2">
            <span className="text-xs text-rose-200">入力をすべて0にリセットしますか？</span>
            <div className="flex gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-200 text-xs font-semibold"
              >
                いいえ
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold"
              >
                リセット
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ゲーム数入力 */}
      <section className="rounded-2xl border border-[#232d45] bg-[#131a2a] p-3.5 space-y-3">
        <h2 className="text-xs font-bold text-slate-200">ゲーム数入力</h2>

        <div className="grid grid-cols-1 gap-3">
          {(
            [
              {
                key: 'totalGames' as const,
                label: '総ゲーム数',
                sub: '小役確率などの分母',
              },
              {
                key: 'normalGames' as const,
                label: '通常ゲーム数',
                sub: '初当り・CZ確率の分母',
              },
            ]
          ).map((field) => (
            <div
              key={field.key}
              className="rounded-xl bg-[#0e1422] border border-[#232d45] p-3 space-y-2"
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-slate-100">{field.label}</div>
                  <div className="text-[10px] text-slate-400">{field.sub}</div>
                </div>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    value={input[field.key] || ''}
                    placeholder="0"
                    onChange={(e) =>
                      onChangeInput({
                        ...input,
                        [field.key]: Math.max(0, Math.floor(Number(e.target.value) || 0)),
                      })
                    }
                    className="w-24 rounded-lg bg-[#131a2a] border border-[#2e3a57] px-2.5 py-2 text-right text-base font-bold text-white tabular-nums focus:outline-none focus:border-indigo-500"
                  />
                  <span className="text-xs font-bold text-slate-400">G</span>
                </div>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {[10, 50, 100, 500].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => addGames(field.key, d)}
                    className="py-1.5 rounded-lg bg-slate-800/90 border border-[#2e3a57] active:bg-indigo-600/40 text-xs font-bold text-slate-200 tabular-nums"
                  >
                    +{d}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* カウント要素グループ */}
      {factorGroups.length === 0 ? (
        <div className="rounded-2xl border border-[#232d45] bg-[#131a2a] p-5 text-center text-xs text-slate-400">
          この機種のカウント判別要素はまだ登録されていません。「編集」から追加できます。
        </div>
      ) : (
        factorGroups.map(([groupName, factors]) => (
          <section
            key={groupName}
            className="rounded-2xl border border-[#232d45] bg-[#131a2a] overflow-hidden"
          >
            <div className="px-3.5 py-2.5 border-b border-[#232d45] bg-slate-900/40 flex items-center justify-between">
              <h2 className="text-xs font-bold text-slate-100">{groupName}</h2>
              <span className="text-[10px] text-slate-400">{factors.length}項目</span>
            </div>

            <div className="divide-y divide-[#232d45]/70">
              {factors.map((factor) => {
                const fInput = input.factors[factor.id] ?? { count: 0 };
                const detail = factorDetailMap.get(factor.id);
                const isCustom = factor.denominatorMode === 'custom';
                const hasMissing = machine.availableSettings.some(
                  (s) => factor.probs[s] === null || factor.probs[s] === undefined
                );

                return (
                  <div key={factor.id} className="p-3 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-xs font-bold text-slate-100">
                            {factor.label}
                          </span>
                          {hasMissing && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-700 text-slate-300">
                              一部未判明
                            </span>
                          )}
                        </div>
                        {factor.description && (
                          <p className="text-[10px] text-slate-400 mt-0.5 leading-snug">
                            {factor.description}
                          </p>
                        )}
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-xs font-bold text-indigo-200 tabular-nums">
                          {detail?.observedDisplay ?? '-'}
                        </div>
                        {detail?.closestSetting && (
                          <span
                            className={`inline-block text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-800 ${TEXT_COLORS[detail.closestSetting]}`}
                          >
                            設定{detail.closestSetting}近似
                          </span>
                        )}
                      </div>
                    </div>

                    {/* 参考値ミニ表示 */}
                    {!hasMissing && (
                      <div className="flex flex-wrap gap-1 text-[10px] tabular-nums">
                        {machine.availableSettings.map((s) => {
                          const v = factor.probs[s];
                          if (v === null || v === undefined) return null;
                          return (
                            <span
                              key={s}
                              className="px-1.5 py-0.5 rounded bg-[#0e1422] border border-[#232d45] whitespace-nowrap text-slate-300"
                            >
                              <b className={TEXT_COLORS[s]}>{s}:</b>{' '}
                              {factor.valueType === 'percent' ? `${v}%` : `1/${v}`}
                            </span>
                          );
                        })}
                      </div>
                    )}

                    {/* 入力コントロール */}
                    <div className="flex items-center gap-2">
                      {isCustom && (
                        <div className="flex items-center gap-1 flex-1 min-w-0">
                          <span className="text-[10px] text-slate-400 shrink-0 truncate max-w-[68px]">
                            {factor.customDenominatorLabel || '試行'}
                          </span>
                          <input
                            type="number"
                            inputMode="numeric"
                            min={0}
                            value={fInput.customDenominator || ''}
                            placeholder="分母"
                            onChange={(e) =>
                              setFactorCustomDenom(factor.id, Number(e.target.value))
                            }
                            className="w-full min-w-[54px] rounded-xl bg-[#0e1422] border border-[#2e3a57] px-2 py-2.5 text-center text-sm font-bold text-slate-100 tabular-nums focus:outline-none focus:border-indigo-500"
                          />
                        </div>
                      )}

                      <div className="flex items-center gap-1.5 ml-auto">
                        <button
                          type="button"
                          onClick={() => setFactorCount(factor.id, (fInput.count || 0) - 1)}
                          className="w-11 h-11 rounded-xl bg-slate-800 border border-[#2e3a57] active:bg-slate-700 flex items-center justify-center text-slate-100"
                          aria-label={`${factor.label}を減らす`}
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <input
                          type="number"
                          inputMode="numeric"
                          min={0}
                          value={fInput.count || ''}
                          placeholder="0"
                          onChange={(e) => setFactorCount(factor.id, Number(e.target.value))}
                          className="w-16 h-11 rounded-xl bg-[#0e1422] border border-[#2e3a57] text-center text-base font-extrabold text-white tabular-nums focus:outline-none focus:border-indigo-500"
                        />
                        <button
                          type="button"
                          onClick={() => setFactorCount(factor.id, (fInput.count || 0) + 1)}
                          className="w-11 h-11 rounded-xl bg-indigo-600 active:bg-indigo-500 flex items-center justify-center text-white"
                          aria-label={`${factor.label}を増やす`}
                        >
                          <Plus className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ))
      )}

      {/* 確定演出 */}
      {confirmRules.length > 0 && (
        <section className="rounded-2xl border border-amber-500/35 bg-[#131a2a] overflow-hidden">
          <div className="px-3.5 py-2.5 border-b border-amber-500/25 bg-amber-500/10 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-amber-300" />
            <h2 className="text-xs font-bold text-amber-100">確定演出チェック（トロフィー・画面等）</h2>
          </div>

          <div className="p-3 grid grid-cols-1 gap-2">
            {confirmRules.map((rule) => {
              const checked = Boolean(input.confirmChecks[rule.id]);
              return (
                <button
                  key={rule.id}
                  type="button"
                  onClick={() => toggleConfirm(rule.id)}
                  className={`w-full text-left rounded-xl p-3 border transition-all flex items-center justify-between gap-2 ${
                    checked
                      ? 'rainbow-border bg-amber-500/15'
                      : 'bg-[#0e1422] border-[#232d45] active:bg-slate-800/60'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                        {rule.group}
                      </span>
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-200">
                        {rule.badgeText || `設定${rule.allowedSettings.join('/')}確定`}
                      </span>
                    </div>
                    <div className="text-xs font-bold text-slate-100 mt-1">{rule.label}</div>
                    {rule.description && (
                      <div className="text-[10px] text-slate-400 mt-0.5">{rule.description}</div>
                    )}
                  </div>
                  <div
                    className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 ${
                      checked
                        ? 'bg-amber-400 border-amber-300 text-slate-950'
                        : 'border-slate-600'
                    }`}
                  >
                    {checked && <span className="text-xs font-black">✓</span>}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* 示唆演出カウンター */}
      {suggestRules.length > 0 && (
        <section className="rounded-2xl border border-fuchsia-500/35 bg-[#131a2a] overflow-hidden">
          <div className="px-3.5 py-2.5 border-b border-fuchsia-500/25 bg-fuchsia-500/10 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-fuchsia-300" />
            <h2 className="text-xs font-bold text-fuchsia-100">示唆演出カウンター</h2>
          </div>

          <div className="divide-y divide-[#232d45]/70">
            {suggestRules.map((rule) => {
              const count = input.suggestCounts[rule.id] ?? 0;
              return (
                <div
                  key={rule.id}
                  className="p-3 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                        {rule.group}
                      </span>
                      {rule.badgeText && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-fuchsia-500/20 text-fuchsia-200">
                          {rule.badgeText}
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-bold text-slate-100 mt-1">{rule.label}</div>
                    {rule.description && (
                      <div className="text-[10px] text-slate-400 mt-0.5">{rule.description}</div>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => addSuggestCount(rule.id, -1)}
                      className="w-10 h-10 rounded-xl bg-slate-800 border border-[#2e3a57] flex items-center justify-center text-slate-100"
                      aria-label={`${rule.label}を減らす`}
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="w-8 text-center text-sm font-extrabold text-white tabular-nums">
                      {count}
                    </span>
                    <button
                      type="button"
                      onClick={() => addSuggestCount(rule.id, 1)}
                      className="w-10 h-10 rounded-xl bg-fuchsia-600 active:bg-fuchsia-500 flex items-center justify-center text-white"
                      aria-label={`${rule.label}を増やす`}
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 実戦履歴 */}
      <section className="rounded-2xl border border-[#232d45] bg-[#131a2a] overflow-hidden">
        <button
          type="button"
          onClick={() => setShowHistory((v) => !v)}
          className="w-full px-3.5 py-3 flex items-center justify-between text-xs font-bold text-slate-200"
        >
          <span className="flex items-center gap-2">
            <History className="w-4 h-4 text-cyan-400" />
            保存した実戦履歴 ({machineHistory.length})
          </span>
          {showHistory ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </button>

        {showHistory && (
          <div className="border-t border-[#232d45] divide-y divide-[#232d45]/70">
            {machineHistory.length === 0 ? (
              <p className="px-4 py-5 text-xs text-slate-400 text-center">
                保存された履歴はまだありません
              </p>
            ) : (
              machineHistory.map((h) => (
                <div key={h.id} className="p-3 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onChangeInput(h.input);
                      onNotify(`「${h.memo}」の入力値を復元しました`);
                    }}
                    className="flex-1 min-w-0 text-left"
                  >
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-bold text-slate-100 truncate">{h.memo}</span>
                      <span className="text-[10px] text-slate-400 shrink-0">{h.savedAt}</span>
                    </div>
                    <div className="text-[11px] text-slate-300 mt-0.5 tabular-nums">
                      総{h.input.totalGames}G / 最有力:{' '}
                      <b className={h.topSetting ? TEXT_COLORS[h.topSetting] : ''}>
                        {h.topSetting ? `設定${h.topSetting} (${h.topProb.toFixed(1)}%)` : '-'}
                      </b>{' '}
                      / 4以上 {h.high4Plus.toFixed(1)}%
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteHistory(h.id)}
                    className="p-2 rounded-lg text-slate-400 hover:text-rose-400"
                    aria-label="履歴削除"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        )}
      </section>
    </div>
  );
}
