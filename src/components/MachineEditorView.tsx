import { useState } from 'react';
import { ArrowLeft, Plus, Save, Trash2 } from 'lucide-react';
import {
  ALL_SETTINGS,
  type DenominatorMode,
  type EffectImportance,
  type GameFlowPhase,
  type MachineData,
  type PlayGuideSection,
  type ProbValueType,
  type SettingKey,
  type StrategyDetail,
} from '../types/machine';

function createEmptyStrategy(): StrategyDetail {
  return {
    reset: { summary: '', benefits: [], judgeMethod: [], caution: '' },
    aiming: { summary: '', targets: [], caution: '' },
    quit: { basicRule: '', followConditions: [], stopOkConditions: [], caution: '' },
  };
}

interface MachineEditorViewProps {
  initial: MachineData | null;
  onSave: (machine: MachineData) => void;
  onCancel: () => void;
}

type EditorTab = 'basic' | 'flow' | 'effects' | 'judge';

const ACCENT_PRESETS = [
  '#ec4899',
  '#f59e0b',
  '#ef4444',
  '#f97316',
  '#06b6d4',
  '#8b5cf6',
  '#f43f5e',
  '#3b82f6',
  '#14b8a6',
  '#10b981',
];

function createBlankMachine(): MachineData {
  const id = `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  return {
    id,
    name: '',
    shortName: '',
    manufacturer: '',
    releaseDate: '',
    machineType: 'AT機（スマスロ）',
    pureIncrease: '',
    accentColor: '#6366f1',
    summary: '',
    availableSettings: ['1', '2', '3', '4', '5', '6'],
    specTable: [
      {
        label: 'AT初当り',
        values: { '1': '', '2': '', '3': '', '4': '', '5': '', '6': '' },
        highlight: 'high',
      },
      {
        label: '出玉率',
        values: { '1': '', '2': '', '3': '', '4': '', '5': '', '6': '' },
        highlight: 'high',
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
      zoneInfo: [],
      notes: [],
    },
    effects: [],
    lotteryTables: [],
    judgeConfig: {
      factors: [],
      confirmRules: [],
      defaultPrior: 'flat',
    },
    updatedAt: new Date().toISOString().slice(0, 10),
    isCustom: true,
  };
}

export function MachineEditorView({ initial, onSave, onCancel }: MachineEditorViewProps) {
  const [draft, setDraft] = useState<MachineData>(() =>
    initial ? (JSON.parse(JSON.stringify(initial)) as MachineData) : createBlankMachine()
  );
  const [tab, setTab] = useState<EditorTab>('basic');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);

  const update = (patch: Partial<MachineData>) => {
    setDirty(true);
    setDraft((prev) => ({ ...prev, ...patch }));
  };

  const toggleSetting = (s: SettingKey) => {
    const exists = draft.availableSettings.includes(s);
    if (exists && draft.availableSettings.length <= 1) return;
    const next = exists
      ? draft.availableSettings.filter((x) => x !== s)
      : [...draft.availableSettings, s].sort((a, b) => Number(a) - Number(b));
    update({ availableSettings: next });
  };

  const handleSave = () => {
    if (!draft.name.trim()) {
      setTab('basic');
      setErrorMsg('機種名を入力してください。');
      return;
    }
    if (draft.availableSettings.length === 0) {
      setTab('basic');
      setErrorMsg('利用可能な設定を1つ以上選択してください。');
      return;
    }
    setErrorMsg(null);
    onSave({
      ...draft,
      name: draft.name.trim(),
      shortName: draft.shortName.trim() || draft.name.trim(),
      manufacturer: draft.manufacturer.trim() || '不明',
      updatedAt: new Date().toISOString().slice(0, 10),
      isCustom: true,
    });
  };

  const handleBack = () => {
    if (dirty && !window.confirm('編集中の内容は破棄されます。戻りますか？')) {
      return;
    }
    onCancel();
  };

  const inputCls =
    'w-full rounded-xl bg-[#0e1422] border border-[#232d45] px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-indigo-500';
  const labelCls = 'block text-[11px] font-bold text-slate-300 mb-1';

  return (
    <div className="min-h-screen flex flex-col bg-[#0b0f1a] pb-20">
      {/* ヘッダー */}
      <header className="sticky top-0 z-30 bg-[#0b0f1a]/95 backdrop-blur-md border-b border-[#232d45] safe-pt">
        <div className="max-w-lg mx-auto px-3 h-13 flex items-center gap-2">
          <button
            type="button"
            onClick={handleBack}
            className="p-2 -ml-1 rounded-xl text-slate-300 hover:bg-slate-800"
            aria-label="キャンセル"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-sm font-bold text-slate-100 flex-1 truncate">
            {initial ? `機種を編集：${initial.shortName || initial.name}` : '新しい機種を追加'}
          </h1>
          <button
            type="button"
            onClick={handleSave}
            className="px-3.5 py-2 rounded-xl bg-indigo-600 active:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1"
          >
            <Save className="w-4 h-4" />
            保存
          </button>
        </div>

        {/* タブ */}
        <div className="max-w-lg mx-auto px-3 pb-2 grid grid-cols-4 gap-1">
          {(
            [
              { id: 'basic', label: '基本' },
              { id: 'flow', label: 'フロー・天井' },
              { id: 'effects', label: '演出・抽選' },
              { id: 'judge', label: '設定判別' },
            ] as { id: EditorTab; label: string }[]
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-1 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap border text-center ${
                tab === t.id
                  ? 'bg-indigo-600 border-indigo-500 text-white'
                  : 'bg-[#131a2a] border-[#232d45] text-slate-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </header>

      <main className="flex-1 max-w-lg w-full mx-auto px-3 pt-3.5 space-y-4">
        {errorMsg && (
          <div className="rounded-xl bg-rose-500/15 border border-rose-500/40 px-3 py-2 text-xs text-rose-200 font-semibold">
            {errorMsg}
          </div>
        )}

        {/* 基本・スペック */}
        {tab === 'basic' && (
          <div className="space-y-4">
            <section className="rounded-2xl border border-[#232d45] bg-[#131a2a] p-3.5 space-y-3">
              <div>
                <label className={labelCls}>機種名（必須）</label>
                <input
                  type="text"
                  value={draft.name}
                  onChange={(e) => update({ name: e.target.value })}
                  placeholder="例：スマスロ 〇〇"
                  className={inputCls}
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className={labelCls}>略称</label>
                  <input
                    type="text"
                    value={draft.shortName}
                    onChange={(e) => update({ shortName: e.target.value })}
                    placeholder="空欄なら機種名"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>メーカー</label>
                  <input
                    type="text"
                    value={draft.manufacturer}
                    onChange={(e) => update({ manufacturer: e.target.value })}
                    placeholder="例：山佐"
                    className={inputCls}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className={labelCls}>導入時期</label>
                  <input
                    type="text"
                    value={draft.releaseDate}
                    onChange={(e) => update({ releaseDate: e.target.value })}
                    placeholder="2026年1月"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>純増</label>
                  <input
                    type="text"
                    value={draft.pureIncrease}
                    onChange={(e) => update({ pureIncrease: e.target.value })}
                    placeholder="約2.6枚"
                    className={inputCls}
                  />
                </div>
              </div>
              <div>
                <label className={labelCls}>仕様</label>
                <input
                  type="text"
                  value={draft.machineType}
                  onChange={(e) => update({ machineType: e.target.value })}
                  placeholder="AT機（スマスロ）"
                  className={inputCls}
                />
              </div>

              <div>
                <label className={labelCls}>概要メモ</label>
                <textarea
                  rows={2}
                  value={draft.summary}
                  onChange={(e) => update({ summary: e.target.value })}
                  placeholder="機種の特徴を簡潔に..."
                  className={inputCls}
                />
              </div>

              <div>
                <label className={labelCls}>テーマカラー</label>
                <div className="flex items-center gap-2 flex-wrap">
                  {ACCENT_PRESETS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => update({ accentColor: c })}
                      className={`w-7 h-7 rounded-full border-2 ${
                        draft.accentColor === c ? 'border-white scale-110' : 'border-transparent'
                      }`}
                      style={{ backgroundColor: c }}
                      aria-label={c}
                    />
                  ))}
                </div>
              </div>

              <div>
                <label className={labelCls}>設定段階（該当しない設定はOFFにできます）</label>
                <div className="grid grid-cols-6 gap-1.5">
                  {ALL_SETTINGS.map((s) => {
                    const active = draft.availableSettings.includes(s);
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => toggleSetting(s)}
                        className={`py-2 rounded-xl text-xs font-bold border ${
                          active
                            ? 'bg-indigo-600 border-indigo-400 text-white'
                            : 'bg-[#0e1422] border-[#232d45] text-slate-500'
                        }`}
                      >
                        {s}
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* スペック行 */}
            <section className="rounded-2xl border border-[#232d45] bg-[#131a2a] p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold text-slate-100">スペック表</h2>
                <button
                  type="button"
                  onClick={() =>
                    update({
                      specTable: [
                        ...draft.specTable,
                        { label: '', values: {}, highlight: 'none' },
                      ],
                    })
                  }
                  className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-[11px] font-bold flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />行を追加
                </button>
              </div>

              {draft.specTable.map((row, idx) => (
                <div
                  key={idx}
                  className="rounded-xl bg-[#0e1422] border border-[#232d45] p-2.5 space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={row.label}
                      onChange={(e) => {
                        const next = [...draft.specTable];
                        next[idx] = { ...row, label: e.target.value };
                        update({ specTable: next });
                      }}
                      placeholder="項目名（例：出玉率）"
                      className={inputCls}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        update({ specTable: draft.specTable.filter((_, i) => i !== idx) })
                      }
                      className="p-2 rounded-lg text-rose-400 bg-rose-500/10 shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {draft.availableSettings.map((s) => (
                      <div key={s} className="flex items-center gap-1">
                        <span className="text-[10px] font-bold text-slate-400 w-5">{s}:</span>
                        <input
                          type="text"
                          value={row.values[s] ?? ''}
                          onChange={(e) => {
                            const next = [...draft.specTable];
                            next[idx] = {
                              ...row,
                              values: { ...row.values, [s]: e.target.value },
                            };
                            update({ specTable: next });
                          }}
                          placeholder="-"
                          className="w-full rounded-lg bg-[#131a2a] border border-[#232d45] px-2 py-1 text-[11px] text-slate-100"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </section>
          </div>
        )}

        {/* フロー・打ち方・天井 */}
        {tab === 'flow' && (
          <div className="space-y-4">
            <section className="rounded-2xl border border-[#232d45] bg-[#131a2a] p-3.5 space-y-2.5">
              <h2 className="text-xs font-bold text-slate-100">天井・リセット・狙い目・やめどき</h2>
              {(
                [
                  ['ceilingCondition', '天井条件'],
                  ['ceilingReward', '天井恩恵'],
                  ['resetInfo', '朝イチ・リセット恩恵'],
                  ['aimingPoint', '狙い目'],
                  ['quitTiming', 'やめどき'],
                ] as const
              ).map(([field, label]) => (
                <div key={field}>
                  <label className={labelCls}>{label}</label>
                  <textarea
                    rows={2}
                    value={draft.ceiling[field]}
                    onChange={(e) =>
                      update({ ceiling: { ...draft.ceiling, [field]: e.target.value } })
                    }
                    className={inputCls}
                  />
                </div>
              ))}
            </section>

            {/* 詳細立ち回り（朝一・狙い目・やめどき） */}
            <section className="rounded-2xl border border-cyan-500/30 bg-[#131a2a] p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-bold text-cyan-200">
                  詳細解析：朝一・設定変更 / 狙い目 / やめどき
                </h2>
                {!draft.strategy ? (
                  <button
                    type="button"
                    onClick={() => update({ strategy: createEmptyStrategy() })}
                    className="px-2.5 py-1 rounded-lg bg-cyan-600 text-white text-[11px] font-bold flex items-center gap-1 shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />追加
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => update({ strategy: undefined })}
                    className="px-2 py-1 rounded-lg bg-rose-500/15 text-rose-300 text-[10px] font-bold shrink-0"
                  >
                    詳細を解除
                  </button>
                )}
              </div>

              {!draft.strategy ? (
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  追加すると「朝一・設定変更時」「狙い目」「やめどき」の独立カードとして詳細に表示できます。
                </p>
              ) : (
                <div className="space-y-3">
                  {/* 朝一・設定変更時 */}
                  <div className="rounded-xl bg-[#0e1422] border border-cyan-500/25 p-2.5 space-y-2">
                    <div className="text-[11px] font-bold text-cyan-300">朝一・設定変更時</div>
                    <textarea
                      rows={2}
                      value={draft.strategy.reset.summary}
                      onChange={(e) =>
                        update({
                          strategy: {
                            ...draft.strategy!,
                            reset: { ...draft.strategy!.reset, summary: e.target.value },
                          },
                        })
                      }
                      placeholder="要点まとめ"
                      className={inputCls}
                    />
                    <textarea
                      rows={3}
                      value={draft.strategy.reset.benefits.join('\n')}
                      onChange={(e) =>
                        update({
                          strategy: {
                            ...draft.strategy!,
                            reset: {
                              ...draft.strategy!.reset,
                              benefits: e.target.value.split('\n'),
                            },
                          },
                        })
                      }
                      placeholder="リセット恩恵（1行1項目）"
                      className={inputCls}
                    />
                    <textarea
                      rows={3}
                      value={draft.strategy.reset.judgeMethod.join('\n')}
                      onChange={(e) =>
                        update({
                          strategy: {
                            ...draft.strategy!,
                            reset: {
                              ...draft.strategy!.reset,
                              judgeMethod: e.target.value.split('\n'),
                            },
                          },
                        })
                      }
                      placeholder="リセ/据え判別ポイント（1行1項目）"
                      className={inputCls}
                    />
                    <textarea
                      rows={2}
                      value={draft.strategy.reset.caution ?? ''}
                      onChange={(e) =>
                        update({
                          strategy: {
                            ...draft.strategy!,
                            reset: { ...draft.strategy!.reset, caution: e.target.value },
                          },
                        })
                      }
                      placeholder="注意点・電源OFF→ON時挙動"
                      className={inputCls}
                    />
                  </div>

                  {/* 狙い目 */}
                  <div className="rounded-xl bg-[#0e1422] border border-emerald-500/25 p-2.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-emerald-300">狙い目</span>
                      <button
                        type="button"
                        onClick={() =>
                          update({
                            strategy: {
                              ...draft.strategy!,
                              aiming: {
                                ...draft.strategy!.aiming,
                                targets: [
                                  ...draft.strategy!.aiming.targets,
                                  { category: '天井狙い', line: '', detail: '' },
                                ],
                              },
                            },
                          })
                        }
                        className="px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-bold"
                      >
                        +項目
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      value={draft.strategy.aiming.summary}
                      onChange={(e) =>
                        update({
                          strategy: {
                            ...draft.strategy!,
                            aiming: { ...draft.strategy!.aiming, summary: e.target.value },
                          },
                        })
                      }
                      placeholder="狙い目の総評"
                      className={inputCls}
                    />
                    {draft.strategy.aiming.targets.map((tg, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg bg-[#131a2a] border border-[#232d45] p-2 space-y-1.5"
                      >
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={tg.category}
                            onChange={(e) => {
                              const next = [...draft.strategy!.aiming.targets];
                              next[idx] = { ...tg, category: e.target.value };
                              update({
                                strategy: {
                                  ...draft.strategy!,
                                  aiming: { ...draft.strategy!.aiming, targets: next },
                                },
                              });
                            }}
                            placeholder="種別"
                            className="w-28 rounded-lg bg-[#0e1422] border border-[#232d45] px-2 py-1 text-[11px] text-slate-100"
                          />
                          <input
                            type="text"
                            value={tg.line}
                            onChange={(e) => {
                              const next = [...draft.strategy!.aiming.targets];
                              next[idx] = { ...tg, line: e.target.value };
                              update({
                                strategy: {
                                  ...draft.strategy!,
                                  aiming: { ...draft.strategy!.aiming, targets: next },
                                },
                              });
                            }}
                            placeholder="ボーダー（例：等価600G〜）"
                            className="flex-1 min-w-0 rounded-lg bg-[#0e1422] border border-[#232d45] px-2 py-1 text-[11px] text-slate-100"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              update({
                                strategy: {
                                  ...draft.strategy!,
                                  aiming: {
                                    ...draft.strategy!.aiming,
                                    targets: draft.strategy!.aiming.targets.filter(
                                      (_, i) => i !== idx
                                    ),
                                  },
                                },
                              })
                            }
                            className="p-1.5 rounded text-rose-400 bg-rose-500/10 shrink-0"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                        <textarea
                          rows={2}
                          value={tg.detail ?? ''}
                          onChange={(e) => {
                            const next = [...draft.strategy!.aiming.targets];
                            next[idx] = { ...tg, detail: e.target.value };
                            update({
                              strategy: {
                                ...draft.strategy!,
                                aiming: { ...draft.strategy!.aiming, targets: next },
                              },
                            });
                          }}
                          placeholder="詳細・交換率別目安・補足"
                          className={inputCls}
                        />
                      </div>
                    ))}
                    <textarea
                      rows={2}
                      value={draft.strategy.aiming.caution ?? ''}
                      onChange={(e) =>
                        update({
                          strategy: {
                            ...draft.strategy!,
                            aiming: { ...draft.strategy!.aiming, caution: e.target.value },
                          },
                        })
                      }
                      placeholder="狙い目の注意点"
                      className={inputCls}
                    />
                  </div>

                  {/* やめどき */}
                  <div className="rounded-xl bg-[#0e1422] border border-indigo-500/25 p-2.5 space-y-2">
                    <div className="text-[11px] font-bold text-indigo-300">やめどき</div>
                    <textarea
                      rows={2}
                      value={draft.strategy.quit.basicRule}
                      onChange={(e) =>
                        update({
                          strategy: {
                            ...draft.strategy!,
                            quit: { ...draft.strategy!.quit, basicRule: e.target.value },
                          },
                        })
                      }
                      placeholder="基本のやめどき"
                      className={inputCls}
                    />
                    <textarea
                      rows={3}
                      value={draft.strategy.quit.followConditions.join('\n')}
                      onChange={(e) =>
                        update({
                          strategy: {
                            ...draft.strategy!,
                            quit: {
                              ...draft.strategy!.quit,
                              followConditions: e.target.value.split('\n'),
                            },
                          },
                        })
                      }
                      placeholder="ヤメ厳禁・続行すべき条件（1行1項目）"
                      className={inputCls}
                    />
                    <textarea
                      rows={2}
                      value={(draft.strategy.quit.stopOkConditions ?? []).join('\n')}
                      onChange={(e) =>
                        update({
                          strategy: {
                            ...draft.strategy!,
                            quit: {
                              ...draft.strategy!.quit,
                              stopOkConditions: e.target.value
                                .split('\n')
                                .filter((s) => s.trim().length > 0),
                            },
                          },
                        })
                      }
                      placeholder="ヤメ判断OKの目安（1行1項目）"
                      className={inputCls}
                    />
                    <textarea
                      rows={2}
                      value={draft.strategy.quit.caution ?? ''}
                      onChange={(e) =>
                        update({
                          strategy: {
                            ...draft.strategy!,
                            quit: { ...draft.strategy!.quit, caution: e.target.value },
                          },
                        })
                      }
                      placeholder="やめどきの注意点"
                      className={inputCls}
                    />
                  </div>
                </div>
              )}
            </section>

            {/* ゲームフロー */}
            <section className="rounded-2xl border border-[#232d45] bg-[#131a2a] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold text-slate-100">ゲームフロー</h2>
                <button
                  type="button"
                  onClick={() =>
                    update({
                      gameFlow: [
                        ...draft.gameFlow,
                        { phase: 'normal', title: '', description: '' },
                      ],
                    })
                  }
                  className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-[11px] font-bold flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />追加
                </button>
              </div>
              {draft.gameFlow.map((step, idx) => (
                <div
                  key={idx}
                  className="rounded-xl bg-[#0e1422] border border-[#232d45] p-2.5 space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <select
                      value={step.phase}
                      onChange={(e) => {
                        const next = [...draft.gameFlow];
                        next[idx] = { ...step, phase: e.target.value as GameFlowPhase };
                        update({ gameFlow: next });
                      }}
                      className="rounded-lg bg-[#131a2a] border border-[#232d45] px-2 py-1.5 text-[11px] text-slate-100"
                    >
                      <option value="normal">通常時</option>
                      <option value="cz">CZ</option>
                      <option value="bonus">ボーナス</option>
                      <option value="at">AT</option>
                      <option value="upper_at">上位AT</option>
                      <option value="special">特化・特殊</option>
                    </select>
                    <input
                      type="text"
                      value={step.title}
                      onChange={(e) => {
                        const next = [...draft.gameFlow];
                        next[idx] = { ...step, title: e.target.value };
                        update({ gameFlow: next });
                      }}
                      placeholder="タイトル"
                      className={inputCls}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        update({ gameFlow: draft.gameFlow.filter((_, i) => i !== idx) })
                      }
                      className="p-2 rounded-lg text-rose-400 bg-rose-500/10"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    value={step.description}
                    onChange={(e) => {
                      const next = [...draft.gameFlow];
                      next[idx] = { ...step, description: e.target.value };
                      update({ gameFlow: next });
                    }}
                    placeholder="説明"
                    className={inputCls}
                  />
                </div>
              ))}
            </section>

            {/* 打ち方 */}
            <section className="rounded-2xl border border-[#232d45] bg-[#131a2a] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold text-slate-100">打ち方セクション</h2>
                <button
                  type="button"
                  onClick={() =>
                    update({
                      playGuide: [
                        ...draft.playGuide,
                        { title: '', category: 'normal', steps: [''] },
                      ],
                    })
                  }
                  className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-[11px] font-bold flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />追加
                </button>
              </div>
              {draft.playGuide.map((pg, idx) => (
                <div
                  key={idx}
                  className="rounded-xl bg-[#0e1422] border border-[#232d45] p-2.5 space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <select
                      value={pg.category}
                      onChange={(e) => {
                        const next = [...draft.playGuide];
                        next[idx] = {
                          ...pg,
                          category: e.target.value as PlayGuideSection['category'],
                        };
                        update({ playGuide: next });
                      }}
                      className="rounded-lg bg-[#131a2a] border border-[#232d45] px-2 py-1.5 text-[11px] text-slate-100"
                    >
                      <option value="normal">通常時</option>
                      <option value="rare">レア役</option>
                      <option value="bonus">ボーナス</option>
                      <option value="at">AT</option>
                      <option value="caution">注意点</option>
                    </select>
                    <input
                      type="text"
                      value={pg.title}
                      onChange={(e) => {
                        const next = [...draft.playGuide];
                        next[idx] = { ...pg, title: e.target.value };
                        update({ playGuide: next });
                      }}
                      placeholder="見出し"
                      className={inputCls}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        update({ playGuide: draft.playGuide.filter((_, i) => i !== idx) })
                      }
                      className="p-2 rounded-lg text-rose-400 bg-rose-500/10"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <textarea
                    rows={3}
                    value={pg.steps.join('\n')}
                    onChange={(e) => {
                      const next = [...draft.playGuide];
                      next[idx] = { ...pg, steps: e.target.value.split('\n') };
                      update({ playGuide: next });
                    }}
                    placeholder="手順を1行ずつ入力"
                    className={inputCls}
                  />
                </div>
              ))}
            </section>
          </div>
        )}

        {/* 演出・抽選値 */}
        {tab === 'effects' && (
          <div className="space-y-4">
            <section className="rounded-2xl border border-[#232d45] bg-[#131a2a] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold text-slate-100">主要演出・示唆</h2>
                <button
                  type="button"
                  onClick={() =>
                    update({
                      effects: [
                        ...draft.effects,
                        {
                          id: `ef-${Date.now()}`,
                          category: '終了画面',
                          title: '',
                          description: '',
                          importance: 'medium',
                        },
                      ],
                    })
                  }
                  className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-[11px] font-bold flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />追加
                </button>
              </div>
              {draft.effects.map((ef, idx) => (
                <div
                  key={ef.id}
                  className="rounded-xl bg-[#0e1422] border border-[#232d45] p-2.5 space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={ef.category}
                      onChange={(e) => {
                        const next = [...draft.effects];
                        next[idx] = { ...ef, category: e.target.value };
                        update({ effects: next });
                      }}
                      placeholder="カテゴリ"
                      className="w-24 rounded-lg bg-[#131a2a] border border-[#232d45] px-2 py-1.5 text-[11px] text-slate-100"
                    />
                    <select
                      value={ef.importance}
                      onChange={(e) => {
                        const next = [...draft.effects];
                        next[idx] = { ...ef, importance: e.target.value as EffectImportance };
                        update({ effects: next });
                      }}
                      className="rounded-lg bg-[#131a2a] border border-[#232d45] px-2 py-1.5 text-[11px] text-slate-100"
                    >
                      <option value="high">重要・確定</option>
                      <option value="medium">注目・示唆</option>
                      <option value="low">基本</option>
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        update({ effects: draft.effects.filter((_, i) => i !== idx) })
                      }
                      className="ml-auto p-2 rounded-lg text-rose-400 bg-rose-500/10"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <input
                    type="text"
                    value={ef.title}
                    onChange={(e) => {
                      const next = [...draft.effects];
                      next[idx] = { ...ef, title: e.target.value };
                      update({ effects: next });
                    }}
                    placeholder="演出タイトル"
                    className={inputCls}
                  />
                  <textarea
                    rows={2}
                    value={ef.description}
                    onChange={(e) => {
                      const next = [...draft.effects];
                      next[idx] = { ...ef, description: e.target.value };
                      update({ effects: next });
                    }}
                    placeholder="内容・示唆詳細"
                    className={inputCls}
                  />
                </div>
              ))}
            </section>

            {/* 抽選値テーブル（カンマ区切り簡易編集） */}
            <section className="rounded-2xl border border-[#232d45] bg-[#131a2a] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold text-slate-100">抽選値テーブル</h2>
                <button
                  type="button"
                  onClick={() =>
                    update({
                      lotteryTables: [
                        ...draft.lotteryTables,
                        {
                          id: `lt-${Date.now()}`,
                          category: '小役・抽選',
                          title: '',
                          headers: ['項目', '設定1', '設定6'],
                          rows: [['', '', '']],
                        },
                      ],
                    })
                  }
                  className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-[11px] font-bold flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />追加
                </button>
              </div>
              {draft.lotteryTables.map((lt, idx) => (
                <div
                  key={lt.id}
                  className="rounded-xl bg-[#0e1422] border border-[#232d45] p-2.5 space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={lt.category}
                      onChange={(e) => {
                        const next = [...draft.lotteryTables];
                        next[idx] = { ...lt, category: e.target.value };
                        update({ lotteryTables: next });
                      }}
                      placeholder="カテゴリ"
                      className="w-24 rounded-lg bg-[#131a2a] border border-[#232d45] px-2 py-1.5 text-[11px] text-slate-100"
                    />
                    <input
                      type="text"
                      value={lt.title}
                      onChange={(e) => {
                        const next = [...draft.lotteryTables];
                        next[idx] = { ...lt, title: e.target.value };
                        update({ lotteryTables: next });
                      }}
                      placeholder="テーブル名"
                      className={inputCls}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        update({
                          lotteryTables: draft.lotteryTables.filter((_, i) => i !== idx),
                        })
                      }
                      className="p-2 rounded-lg text-rose-400 bg-rose-500/10"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400">ヘッダー（カンマ区切り）</label>
                    <input
                      type="text"
                      value={lt.headers.join(', ')}
                      onChange={(e) => {
                        const next = [...draft.lotteryTables];
                        next[idx] = {
                          ...lt,
                          headers: e.target.value.split(',').map((s) => s.trim()),
                        };
                        update({ lotteryTables: next });
                      }}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400">行データ（1行1レコード、カンマ区切り）</label>
                    <textarea
                      rows={3}
                      value={lt.rows.map((r) => r.join(', ')).join('\n')}
                      onChange={(e) => {
                        const next = [...draft.lotteryTables];
                        next[idx] = {
                          ...lt,
                          rows: e.target.value
                            .split('\n')
                            .map((line) => line.split(',').map((s) => s.trim())),
                        };
                        update({ lotteryTables: next });
                      }}
                      className={inputCls}
                    />
                  </div>
                </div>
              ))}
            </section>
          </div>
        )}

        {/* 設定判別項目 */}
        {tab === 'judge' && (
          <div className="space-y-4">
            {/* カウント要素 */}
            <section className="rounded-2xl border border-[#232d45] bg-[#131a2a] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold text-slate-100">カウント判別要素</h2>
                <button
                  type="button"
                  onClick={() =>
                    update({
                      judgeConfig: {
                        ...draft.judgeConfig,
                        factors: [
                          ...draft.judgeConfig.factors,
                          {
                            id: `f-${Date.now()}`,
                            group: '初当り・確率',
                            label: '',
                            denominatorMode: 'normal_games',
                            valueType: 'denominator',
                            probs: {
                              '1': null,
                              '2': null,
                              '3': null,
                              '4': null,
                              '5': null,
                              '6': null,
                            },
                          },
                        ],
                      },
                    })
                  }
                  className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-[11px] font-bold flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />追加
                </button>
              </div>
              <p className="text-[10px] text-slate-400">
                分母形式は `1/240.6` なら `240.6`、%形式は `12.5%` なら `12.5` を入力します。空欄は未判明扱いになり計算から自動スキップされます。
              </p>

              {draft.judgeConfig.factors.map((f, idx) => (
                <div
                  key={f.id}
                  className="rounded-xl bg-[#0e1422] border border-[#232d45] p-2.5 space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={f.group}
                      onChange={(e) => {
                        const next = [...draft.judgeConfig.factors];
                        next[idx] = { ...f, group: e.target.value };
                        update({ judgeConfig: { ...draft.judgeConfig, factors: next } });
                      }}
                      placeholder="グループ"
                      className="w-24 rounded-lg bg-[#131a2a] border border-[#232d45] px-2 py-1.5 text-[11px] text-slate-100"
                    />
                    <input
                      type="text"
                      value={f.label}
                      onChange={(e) => {
                        const next = [...draft.judgeConfig.factors];
                        next[idx] = { ...f, label: e.target.value };
                        update({ judgeConfig: { ...draft.judgeConfig, factors: next } });
                      }}
                      placeholder="要素名（例：弱チェリー）"
                      className={inputCls}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        update({
                          judgeConfig: {
                            ...draft.judgeConfig,
                            factors: draft.judgeConfig.factors.filter((_, i) => i !== idx),
                          },
                        })
                      }
                      className="p-2 rounded-lg text-rose-400 bg-rose-500/10"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={f.denominatorMode}
                      onChange={(e) => {
                        const next = [...draft.judgeConfig.factors];
                        next[idx] = {
                          ...f,
                          denominatorMode: e.target.value as DenominatorMode,
                        };
                        update({ judgeConfig: { ...draft.judgeConfig, factors: next } });
                      }}
                      className="rounded-lg bg-[#131a2a] border border-[#232d45] px-2 py-1.5 text-[11px] text-slate-100"
                    >
                      <option value="total_games">分母：総ゲーム数</option>
                      <option value="normal_games">分母：通常ゲーム数</option>
                      <option value="custom">分母：個別入力</option>
                    </select>
                    <select
                      value={f.valueType}
                      onChange={(e) => {
                        const next = [...draft.judgeConfig.factors];
                        next[idx] = { ...f, valueType: e.target.value as ProbValueType };
                        update({ judgeConfig: { ...draft.judgeConfig, factors: next } });
                      }}
                      className="rounded-lg bg-[#131a2a] border border-[#232d45] px-2 py-1.5 text-[11px] text-slate-100"
                    >
                      <option value="denominator">形式：1/〇〇（分母）</option>
                      <option value="percent">形式：〇〇%</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5">
                    {draft.availableSettings.map((s) => (
                      <div key={s} className="flex items-center gap-1">
                        <span className="text-[10px] font-bold text-slate-400 w-4">{s}:</span>
                        <input
                          type="number"
                          step="any"
                          inputMode="decimal"
                          value={f.probs[s] ?? ''}
                          placeholder="未判明"
                          onChange={(e) => {
                            const raw = e.target.value.trim();
                            const num = raw === '' ? null : Number(raw);
                            const next = [...draft.judgeConfig.factors];
                            next[idx] = {
                              ...f,
                              probs: {
                                ...f.probs,
                                [s]: num !== null && Number.isFinite(num) ? num : null,
                              },
                            };
                            update({ judgeConfig: { ...draft.judgeConfig, factors: next } });
                          }}
                          className="w-full rounded-lg bg-[#131a2a] border border-[#232d45] px-2 py-1 text-[11px] text-slate-100 tabular-nums"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </section>

            {/* 確定・示唆ルール */}
            <section className="rounded-2xl border border-[#232d45] bg-[#131a2a] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold text-slate-100">確定・示唆演出ルール</h2>
                <button
                  type="button"
                  onClick={() =>
                    update({
                      judgeConfig: {
                        ...draft.judgeConfig,
                        confirmRules: [
                          ...draft.judgeConfig.confirmRules,
                          {
                            id: `r-${Date.now()}`,
                            group: '終了画面・トロフィー',
                            label: '',
                            kind: 'confirm',
                            allowedSettings: ['4', '5', '6'],
                          },
                        ],
                      },
                    })
                  }
                  className="px-2.5 py-1 rounded-lg bg-amber-600 text-white text-[11px] font-bold flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />追加
                </button>
              </div>

              {draft.judgeConfig.confirmRules.map((rule, idx) => (
                <div
                  key={rule.id}
                  className="rounded-xl bg-[#0e1422] border border-[#232d45] p-2.5 space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <select
                      value={rule.kind}
                      onChange={(e) => {
                        const next = [...draft.judgeConfig.confirmRules];
                        next[idx] = {
                          ...rule,
                          kind: e.target.value as 'confirm' | 'suggest',
                        };
                        update({ judgeConfig: { ...draft.judgeConfig, confirmRules: next } });
                      }}
                      className="rounded-lg bg-[#131a2a] border border-[#232d45] px-2 py-1.5 text-[11px] text-slate-100"
                    >
                      <option value="confirm">確定</option>
                      <option value="suggest">示唆</option>
                    </select>
                    <input
                      type="text"
                      value={rule.label}
                      onChange={(e) => {
                        const next = [...draft.judgeConfig.confirmRules];
                        next[idx] = { ...rule, label: e.target.value };
                        update({ judgeConfig: { ...draft.judgeConfig, confirmRules: next } });
                      }}
                      placeholder="演出名（例：金トロフィー）"
                      className={inputCls}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        update({
                          judgeConfig: {
                            ...draft.judgeConfig,
                            confirmRules: draft.judgeConfig.confirmRules.filter(
                              (_, i) => i !== idx
                            ),
                          },
                        })
                      }
                      className="p-2 rounded-lg text-rose-400 bg-rose-500/10"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] text-slate-400">対象設定:</span>
                    {draft.availableSettings.map((s) => {
                      const on = rule.allowedSettings.includes(s);
                      return (
                        <button
                          key={s}
                          type="button"
                          onClick={() => {
                            const nextAllowed = on
                              ? rule.allowedSettings.filter((x) => x !== s)
                              : [...rule.allowedSettings, s].sort(
                                  (a, b) => Number(a) - Number(b)
                                );
                            const next = [...draft.judgeConfig.confirmRules];
                            next[idx] = { ...rule, allowedSettings: nextAllowed };
                            update({
                              judgeConfig: { ...draft.judgeConfig, confirmRules: next },
                            });
                          }}
                          className={`w-7 h-7 rounded-lg text-[11px] font-bold border ${
                            on
                              ? 'bg-amber-500/30 border-amber-400 text-amber-200'
                              : 'bg-[#131a2a] border-[#232d45] text-slate-500'
                          }`}
                        >
                          {s}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
