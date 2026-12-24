import { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  BookOpen,
  Calculator,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Crosshair,
  Eye,
  Gift,
  Layers,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Sunrise,
  Target,
  TrendingUp,
} from 'lucide-react';
import type {
  GameFlowPhase,
  JudgeConfirmRule,
  MachineData,
  PlayGuideSection,
  SettingKey,
} from '../../types/machine';
import { findSmallRoleTables, hasSettingDiffInRow } from '../../utils/machineHelpers';

type SwitchableTab = 'overview' | 'play' | 'lottery' | 'judge';

interface OverviewTabProps {
  machine: MachineData;
  onSwitchTab?: (tab: SwitchableTab) => void;
}

const PHASE_STYLES: Record<GameFlowPhase, { label: string; badge: string; border: string }> = {
  normal: {
    label: '通常時',
    badge: 'bg-slate-700/80 text-slate-200 border-slate-600',
    border: 'border-slate-700',
  },
  cz: {
    label: 'CZ',
    badge: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
    border: 'border-cyan-500/35',
  },
  bonus: {
    label: 'ボーナス',
    badge: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    border: 'border-amber-500/35',
  },
  at: {
    label: 'AT',
    badge: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
    border: 'border-rose-500/35',
  },
  upper_at: {
    label: '上位AT',
    badge: 'bg-fuchsia-500/25 text-fuchsia-200 border-fuchsia-400/50',
    border: 'border-fuchsia-400/45',
  },
  special: {
    label: '特化・特殊',
    badge: 'bg-violet-500/20 text-violet-200 border-violet-400/40',
    border: 'border-violet-400/35',
  },
};

const GUIDE_CATEGORY_META: Record<
  PlayGuideSection['category'],
  { label: string; cls: string; dot: string }
> = {
  normal: {
    label: '通常時',
    cls: 'bg-sky-500/15 text-sky-300 border-sky-500/35',
    dot: 'bg-sky-400',
  },
  rare: {
    label: 'レア役',
    cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
    dot: 'bg-emerald-400',
  },
  at: {
    label: 'AT・ART',
    cls: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
    dot: 'bg-rose-400',
  },
  bonus: {
    label: 'ボーナス',
    cls: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
    dot: 'bg-amber-400',
  },
  caution: {
    label: '注意点',
    cls: 'bg-red-500/20 text-red-300 border-red-500/45',
    dot: 'bg-red-400',
  },
};

const SETTING_HEADER_STYLE: Record<SettingKey, string> = {
  '1': 'text-slate-300',
  '2': 'text-sky-300',
  '3': 'text-emerald-300',
  '4': 'text-amber-300',
  '5': 'text-rose-300',
  '6': 'text-fuchsia-300',
};

const QUICK_LINKS = [
  { id: 'sec-spec', label: 'スペック' },
  { id: 'sec-ceiling', label: '天井' },
  { id: 'sec-reset', label: '朝一・設定変更' },
  { id: 'sec-aiming', label: '狙い目' },
  { id: 'sec-quit', label: 'やめどき' },
  { id: 'sec-play', label: '打ち方' },
  { id: 'sec-koyaku', label: '小役確率' },
  { id: 'sec-judge-elements', label: '設定判別要素' },
  { id: 'sec-flow', label: 'ゲームフロー' },
] as const;

function getTargetBadgeStyle(category: string): string {
  if (category.includes('リセット') || category.includes('朝一') || category.includes('朝イチ')) {
    return 'bg-cyan-500/20 text-cyan-300 border-cyan-500/35';
  }
  if (category.includes('スルー')) {
    return 'bg-fuchsia-500/20 text-fuchsia-200 border-fuchsia-500/35';
  }
  if (category.includes('ゾーン') || category.includes('周期') || category.includes('G数')) {
    return 'bg-amber-500/20 text-amber-200 border-amber-500/35';
  }
  if (category.includes('上位') || category.includes('差枚') || category.includes('有利')) {
    return 'bg-rose-500/20 text-rose-200 border-rose-500/35';
  }
  return 'bg-emerald-500/20 text-emerald-200 border-emerald-500/35';
}

function groupRules(rules: JudgeConfirmRule[]): [string, JudgeConfirmRule[]][] {
  const map = new Map<string, JudgeConfirmRule[]>();
  for (const r of rules) {
    const key = r.group || 'その他';
    const list = map.get(key) ?? [];
    list.push(r);
    map.set(key, list);
  }
  return Array.from(map.entries());
}

export function OverviewTab({ machine, onSwitchTab }: OverviewTabProps) {
  const [expandZones, setExpandZones] = useState(true);
  const [expandConfirmRules, setExpandConfirmRules] = useState(true);
  const [expandSuggestRules, setExpandSuggestRules] = useState(true);

  const settings = machine.availableSettings;
  const strategy = machine.strategy;

  const hasSpecNotes = useMemo(
    () => machine.specTable.some((r) => Boolean(r.note)),
    [machine.specTable]
  );

  const smallRoleTables = useMemo(() => findSmallRoleTables(machine), [machine]);

  const confirmGroups = useMemo(
    () => groupRules(machine.judgeConfig.confirmRules.filter((r) => r.kind === 'confirm')),
    [machine.judgeConfig.confirmRules]
  );

  const suggestRules = useMemo(
    () => machine.judgeConfig.confirmRules.filter((r) => r.kind === 'suggest'),
    [machine.judgeConfig.confirmRules]
  );

  const totalConfirmCount = useMemo(
    () => confirmGroups.reduce((sum, [, items]) => sum + items.length, 0),
    [confirmGroups]
  );

  const jumpTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="space-y-4 pb-6">
      {/* クイックジャンプバー */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        {QUICK_LINKS.map((link) => {
          const targetId =
            !strategy &&
            (link.id === 'sec-reset' || link.id === 'sec-aiming' || link.id === 'sec-quit')
              ? 'sec-ceiling'
              : link.id;
          return (
            <button
              key={link.id}
              type="button"
              onClick={() => jumpTo(targetId)}
              className="px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap bg-[#131a2a] text-slate-200 border border-[#232d45] active:bg-indigo-600/30 active:border-indigo-400/50 transition-colors shrink-0"
            >
              {link.label}
            </button>
          );
        })}
      </div>

      {/* スペック表 */}
      <section
        id="sec-spec"
        className="scroll-mt-[72px] rounded-2xl border border-[#232d45] bg-[#131a2a] overflow-hidden"
      >
        <div className="flex items-center gap-2 px-4 py-3 border-b border-[#232d45] bg-slate-900/40">
          <TrendingUp className="w-4 h-4 text-indigo-400 shrink-0" />
          <h2 className="text-sm font-bold text-slate-100">スペック・初当り・出玉率</h2>
          <span className="ml-auto text-[11px] text-slate-400">
            {settings.length}段階設定
          </span>
        </div>

        {machine.specTable.length === 0 ? (
          <p className="px-4 py-5 text-xs text-slate-400 text-center">スペック表は未登録です</p>
        ) : (
          <div className="overflow-x-auto thin-scroll">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#232d45] bg-[#0f1523]">
                  <th className="sticky left-0 z-10 bg-[#0f1523] text-left font-semibold text-slate-400 px-3 py-2.5 whitespace-nowrap border-r border-[#232d45]/70">
                    項目
                  </th>
                  {settings.map((s) => (
                    <th
                      key={s}
                      className={`text-center font-bold px-2.5 py-2.5 whitespace-nowrap min-w-[54px] ${SETTING_HEADER_STYLE[s]}`}
                    >
                      設定{s}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {machine.specTable.map((row, idx) => (
                  <tr
                    key={`${row.label}-${idx}`}
                    className={`border-b border-[#232d45]/50 last:border-b-0 ${
                      idx % 2 === 1 ? 'bg-slate-900/25' : ''
                    }`}
                  >
                    <td className="sticky left-0 z-10 bg-[#131a2a] px-3 py-2.5 font-medium text-slate-200 whitespace-nowrap border-r border-[#232d45]/70">
                      <div>{row.label}</div>
                      {row.note && (
                        <div className="text-[10px] text-slate-400 font-normal mt-0.5 whitespace-normal max-w-[130px]">
                          {row.note}
                        </div>
                      )}
                    </td>
                    {settings.map((s) => {
                      const val = row.values[s] ?? '-';
                      const isHigh = row.highlight === 'high' && (s === '5' || s === '6');
                      return (
                        <td
                          key={s}
                          className={`text-center px-2 py-2.5 whitespace-nowrap tabular-nums ${
                            isHigh
                              ? 'text-fuchsia-200 font-bold bg-fuchsia-500/10'
                              : row.highlight === 'mid' && s === '6'
                                ? 'text-amber-200 font-semibold'
                                : 'text-slate-200'
                          }`}
                        >
                          {val}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {hasSpecNotes && (
          <div className="px-3 py-2 bg-slate-900/30 border-t border-[#232d45]/60 text-[11px] text-slate-400">
            ※表は左右にスクロールできます
          </div>
        )}
      </section>

      {/* 天井・ゾーン */}
      <section
        id="sec-ceiling"
        className="scroll-mt-[72px] rounded-2xl border border-[#232d45] bg-[#131a2a] overflow-hidden"
      >
        <div className="flex items-center gap-2 px-4 py-3 border-b border-[#232d45] bg-slate-900/40">
          <Target className="w-4 h-4 text-amber-400 shrink-0" />
          <h2 className="text-sm font-bold text-slate-100">
            {strategy ? '天井・恩恵・ゾーン' : '天井・リセット・狙い目・やめどき'}
          </h2>
        </div>

        <div className="p-3.5 space-y-2.5">
          <div className="rounded-xl bg-[#0e1422] border border-amber-500/25 p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-300 mb-1">
              <span className="px-1.5 py-0.5 rounded bg-amber-500/20">天井条件</span>
            </div>
            <p className="text-xs leading-relaxed text-slate-200 whitespace-pre-line">
              {machine.ceiling.ceilingCondition || '未登録'}
            </p>
          </div>

          <div className="rounded-xl bg-[#0e1422] border border-rose-500/25 p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-rose-300 mb-1">
              <span className="px-1.5 py-0.5 rounded bg-rose-500/20">天井恩恵</span>
            </div>
            <p className="text-xs leading-relaxed text-slate-200 whitespace-pre-line">
              {machine.ceiling.ceilingReward || '未登録'}
            </p>
          </div>

          {/* strategy 未設定機種用のフォールバック表示 */}
          {!strategy && (
            <div className="grid grid-cols-1 gap-2.5">
              <div className="rounded-xl bg-[#0e1422] border border-cyan-500/25 p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-cyan-300 mb-1">
                  <span className="px-1.5 py-0.5 rounded bg-cyan-500/20">朝イチ・リセット恩恵</span>
                </div>
                <p className="text-xs leading-relaxed text-slate-200 whitespace-pre-line">
                  {machine.ceiling.resetInfo || '調査中・未登録'}
                </p>
              </div>

              <div className="rounded-xl bg-[#0e1422] border border-emerald-500/25 p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-300 mb-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  狙い目
                </div>
                <p className="text-xs leading-relaxed text-slate-200 whitespace-pre-line">
                  {machine.ceiling.aimingPoint || '未登録'}
                </p>
              </div>

              <div className="rounded-xl bg-[#0e1422] border border-indigo-500/25 p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-indigo-300 mb-1">
                  <Clock className="w-3.5 h-3.5" />
                  やめどき
                </div>
                <p className="text-xs leading-relaxed text-slate-200 whitespace-pre-line">
                  {machine.ceiling.quitTiming || '未登録'}
                </p>
              </div>
            </div>
          )}

          {machine.ceiling.zoneInfo && machine.ceiling.zoneInfo.length > 0 && (
            <div className="rounded-xl bg-[#0e1422] border border-[#232d45] overflow-hidden">
              <button
                type="button"
                onClick={() => setExpandZones((v) => !v)}
                className="w-full flex items-center justify-between px-3 py-2.5 text-xs font-bold text-slate-200"
              >
                <span>ゾーン・規定ゲーム数メモ</span>
                <span className="text-[11px] text-slate-400">
                  {expandZones ? '閉じる' : '開く'}
                </span>
              </button>
              {expandZones && (
                <ul className="px-3 pb-3 space-y-1.5">
                  {machine.ceiling.zoneInfo.map((z, i) => (
                    <li
                      key={i}
                      className="text-xs text-slate-300 leading-relaxed flex items-start gap-2"
                    >
                      <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-indigo-400 shrink-0" />
                      <span>{z}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {machine.ceiling.notes && machine.ceiling.notes.length > 0 && (
            <div className="rounded-xl bg-amber-950/20 border border-amber-500/25 p-3 space-y-1">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-300">
                <AlertTriangle className="w-3.5 h-3.5" />
                補足・注意点
              </div>
              {machine.ceiling.notes.map((n, i) => (
                <p key={i} className="text-xs text-amber-100/90 leading-relaxed">
                  ・{n}
                </p>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 朝一・設定変更時 */}
      {strategy && (
        <section
          id="sec-reset"
          className="scroll-mt-[72px] rounded-2xl border border-cyan-500/35 bg-[#131a2a] overflow-hidden"
        >
          <div className="flex items-center gap-2 px-4 py-3 border-b border-cyan-500/25 bg-cyan-950/25">
            <Sunrise className="w-4 h-4 text-cyan-300 shrink-0" />
            <h2 className="text-sm font-bold text-cyan-100">朝一・設定変更時</h2>
          </div>

          <div className="p-3.5 space-y-3">
            {strategy.reset.summary && (
              <div className="rounded-xl bg-[#0e1422] border border-cyan-500/25 p-3">
                <p className="text-xs leading-relaxed text-slate-100 font-medium whitespace-pre-line">
                  {strategy.reset.summary}
                </p>
              </div>
            )}

            {strategy.reset.benefits.length > 0 && (
              <div className="rounded-xl bg-[#0e1422] border border-[#232d45] p-3 space-y-2">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-cyan-300">
                  <Gift className="w-3.5 h-3.5 shrink-0" />
                  リセット恩恵・優遇
                </div>
                <ul className="space-y-1.5">
                  {strategy.reset.benefits.map((item, i) => (
                    <li
                      key={i}
                      className="text-xs text-slate-200 leading-relaxed flex items-start gap-2"
                    >
                      <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-cyan-400 shrink-0" />
                      <span className="whitespace-pre-line">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {strategy.reset.judgeMethod.length > 0 && (
              <div className="rounded-xl bg-[#0e1422] border border-[#232d45] p-3 space-y-2">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-sky-300">
                  <Eye className="w-3.5 h-3.5 shrink-0" />
                  リセット / 据え置き判別ポイント
                </div>
                <ul className="space-y-1.5">
                  {strategy.reset.judgeMethod.map((item, i) => (
                    <li
                      key={i}
                      className="text-xs text-slate-200 leading-relaxed flex items-start gap-2"
                    >
                      <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-sky-400 shrink-0" />
                      <span className="whitespace-pre-line">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {strategy.reset.caution && (
              <div className="rounded-xl bg-amber-950/25 border border-amber-500/30 p-3 flex items-start gap-2">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-300 shrink-0 mt-0.5" />
                <p className="text-xs text-amber-100/90 leading-relaxed whitespace-pre-line">
                  {strategy.reset.caution}
                </p>
              </div>
            )}
          </div>
        </section>
      )}

      {/* 狙い目 */}
      {strategy && (
        <section
          id="sec-aiming"
          className="scroll-mt-[72px] rounded-2xl border border-emerald-500/35 bg-[#131a2a] overflow-hidden"
        >
          <div className="flex items-center gap-2 px-4 py-3 border-b border-emerald-500/25 bg-emerald-950/25">
            <Crosshair className="w-4 h-4 text-emerald-300 shrink-0" />
            <h2 className="text-sm font-bold text-emerald-100">狙い目・ボーダーライン</h2>
          </div>

          <div className="p-3.5 space-y-3">
            {strategy.aiming.summary && (
              <p className="text-xs leading-relaxed text-slate-200 whitespace-pre-line px-0.5">
                {strategy.aiming.summary}
              </p>
            )}

            {strategy.aiming.targets.length > 0 && (
              <div className="space-y-2">
                {strategy.aiming.targets.map((t, i) => (
                  <div
                    key={`${t.category}-${i}`}
                    className="rounded-xl bg-[#0e1422] border border-[#232d45] p-3 space-y-1.5"
                  >
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${getTargetBadgeStyle(t.category)}`}
                      >
                        {t.category}
                      </span>
                    </div>
                    <div className="text-sm font-extrabold text-emerald-200 leading-snug">
                      {t.line}
                    </div>
                    {t.detail && (
                      <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-line">
                        {t.detail}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {strategy.aiming.caution && (
              <div className="rounded-xl bg-amber-950/25 border border-amber-500/30 p-3 flex items-start gap-2">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-300 shrink-0 mt-0.5" />
                <p className="text-xs text-amber-100/90 leading-relaxed whitespace-pre-line">
                  {strategy.aiming.caution}
                </p>
              </div>
            )}
          </div>
        </section>
      )}

      {/* やめどき */}
      {strategy && (
        <section
          id="sec-quit"
          className="scroll-mt-[72px] rounded-2xl border border-indigo-500/35 bg-[#131a2a] overflow-hidden"
        >
          <div className="flex items-center gap-2 px-4 py-3 border-b border-indigo-500/25 bg-indigo-950/25">
            <Clock className="w-4 h-4 text-indigo-300 shrink-0" />
            <h2 className="text-sm font-bold text-indigo-100">やめどき</h2>
          </div>

          <div className="p-3.5 space-y-3">
            {strategy.quit.basicRule && (
              <div className="rounded-xl bg-indigo-500/12 border border-indigo-400/35 p-3">
                <div className="text-[10px] font-bold text-indigo-300 mb-1">基本のやめどき</div>
                <p className="text-xs font-semibold leading-relaxed text-slate-100 whitespace-pre-line">
                  {strategy.quit.basicRule}
                </p>
              </div>
            )}

            {strategy.quit.followConditions.length > 0 && (
              <div className="rounded-xl bg-[#0e1422] border border-rose-500/30 p-3 space-y-2">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-rose-300">
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                  ヤメ厳禁・続行すべき条件
                </div>
                <ul className="space-y-1.5">
                  {strategy.quit.followConditions.map((item, i) => (
                    <li
                      key={i}
                      className="text-xs text-slate-200 leading-relaxed flex items-start gap-2"
                    >
                      <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-rose-400 shrink-0" />
                      <span className="whitespace-pre-line">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {strategy.quit.stopOkConditions && strategy.quit.stopOkConditions.length > 0 && (
              <div className="rounded-xl bg-[#0e1422] border border-emerald-500/25 p-3 space-y-2">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-300">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  ヤメ判断OKの目安
                </div>
                <ul className="space-y-1.5">
                  {strategy.quit.stopOkConditions.map((item, i) => (
                    <li
                      key={i}
                      className="text-xs text-slate-200 leading-relaxed flex items-start gap-2"
                    >
                      <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                      <span className="whitespace-pre-line">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {strategy.quit.caution && (
              <div className="rounded-xl bg-amber-950/25 border border-amber-500/30 p-3 flex items-start gap-2">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-300 shrink-0 mt-0.5" />
                <p className="text-xs text-amber-100/90 leading-relaxed whitespace-pre-line">
                  {strategy.quit.caution}
                </p>
              </div>
            )}
          </div>
        </section>
      )}

      {/* 打ち方 */}
      <section
        id="sec-play"
        className="scroll-mt-[72px] rounded-2xl border border-sky-500/35 bg-[#131a2a] overflow-hidden"
      >
        <div className="flex items-center gap-2 px-4 py-3 border-b border-sky-500/25 bg-sky-950/25">
          <BookOpen className="w-4 h-4 text-sky-300 shrink-0" />
          <h2 className="text-sm font-bold text-sky-100">打ち方・停止形・注意点</h2>
          {onSwitchTab && (
            <button
              type="button"
              onClick={() => onSwitchTab('play')}
              className="ml-auto inline-flex items-center gap-0.5 text-[11px] font-bold text-sky-300 active:text-sky-200 shrink-0"
            >
              演出一覧
              <ArrowRight className="w-3 h-3" />
            </button>
          )}
        </div>

        {machine.playGuide.length === 0 ? (
          <p className="px-4 py-5 text-xs text-slate-400 text-center">打ち方情報は未登録です</p>
        ) : (
          <div className="p-3.5 space-y-2.5">
            {machine.playGuide.map((section, idx) => {
              const meta = GUIDE_CATEGORY_META[section.category] ?? GUIDE_CATEGORY_META.normal;
              return (
                <div
                  key={`${section.title}-${idx}`}
                  className={`rounded-xl p-3 bg-[#0e1422] border ${
                    section.category === 'caution'
                      ? 'border-red-500/40'
                      : 'border-[#232d45]'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${meta.cls}`}
                    >
                      {meta.label}
                    </span>
                    <h3 className="text-xs font-bold text-slate-100">{section.title}</h3>
                  </div>

                  <ul className="space-y-1.5">
                    {section.steps.map((s, sIdx) => (
                      <li
                        key={sIdx}
                        className="text-xs text-slate-200 leading-relaxed flex items-start gap-2"
                      >
                        <span className={`mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 ${meta.dot}`} />
                        <span className="whitespace-pre-line">{s}</span>
                      </li>
                    ))}
                  </ul>

                  {section.note && (
                    <div className="mt-2 pt-2 border-t border-[#232d45]/70 flex items-start gap-1.5 text-[11px] text-amber-300/90">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span className="leading-relaxed">{section.note}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 小役確率 */}
      <section
        id="sec-koyaku"
        className="scroll-mt-[72px] rounded-2xl border border-teal-500/35 bg-[#131a2a] overflow-hidden"
      >
        <div className="flex items-center gap-2 px-4 py-3 border-b border-teal-500/25 bg-teal-950/25">
          <Sparkles className="w-4 h-4 text-teal-300 shrink-0" />
          <h2 className="text-sm font-bold text-teal-100">小役確率・レア役確率</h2>
          {onSwitchTab && (
            <button
              type="button"
              onClick={() => onSwitchTab('lottery')}
              className="ml-auto inline-flex items-center gap-0.5 text-[11px] font-bold text-teal-300 active:text-teal-200 shrink-0"
            >
              全抽選値
              <ArrowRight className="w-3 h-3" />
            </button>
          )}
        </div>

        {smallRoleTables.length === 0 ? (
          <p className="px-4 py-5 text-xs text-slate-400 text-center">
            小役確率テーブルは未登録です
          </p>
        ) : (
          <div className="p-3.5 space-y-3">
            {smallRoleTables.map((table) => (
              <div
                key={table.id}
                className="rounded-xl border border-[#232d45] bg-[#0e1422] overflow-hidden"
              >
                <div className="px-3 py-2 border-b border-[#232d45] bg-slate-900/50 text-xs font-bold text-teal-100">
                  {table.title}
                </div>
                <div className="overflow-x-auto thin-scroll">
                  <table className="w-full text-[11px] border-collapse">
                    <thead>
                      <tr className="bg-[#0b101d] border-b border-[#232d45]">
                        {table.headers.map((h, hIdx) => {
                          const sMatch = h.trim().match(/^設定([1-6])$/);
                          const sColor = sMatch
                            ? SETTING_HEADER_STYLE[sMatch[1] as SettingKey]
                            : 'text-slate-300';
                          return (
                            <th
                              key={`${h}-${hIdx}`}
                              className={`px-2.5 py-2 font-bold whitespace-nowrap ${
                                hIdx === 0
                                  ? 'sticky left-0 z-10 bg-[#0b101d] text-left text-slate-300 border-r border-[#232d45]/70'
                                  : `text-center min-w-[54px] ${sColor}`
                              }`}
                            >
                              {h}
                            </th>
                          );
                        })}
                      </tr>
                    </thead>
                    <tbody>
                      {table.rows.map((row, rIdx) => {
                        const isDiff = hasSettingDiffInRow(table.headers, row);
                        return (
                          <tr
                            key={rIdx}
                            className={`border-b border-[#232d45]/50 last:border-b-0 ${
                              isDiff
                                ? 'bg-fuchsia-500/8'
                                : rIdx % 2 === 1
                                  ? 'bg-slate-900/25'
                                  : ''
                            }`}
                          >
                            {table.headers.map((_, cIdx) => {
                              const val = row[cIdx] ?? '-';
                              return (
                                <td
                                  key={cIdx}
                                  className={`px-2.5 py-2 whitespace-nowrap tabular-nums ${
                                    cIdx === 0
                                      ? `sticky left-0 z-10 font-medium border-r border-[#232d45]/70 max-w-[145px] ${
                                          isDiff
                                            ? 'bg-[#1a152a] text-fuchsia-100'
                                            : 'bg-[#0e1422] text-slate-200'
                                        }`
                                      : isDiff
                                        ? 'text-center text-fuchsia-100 font-semibold'
                                        : 'text-center text-slate-200'
                                  }`}
                                >
                                  <div className="truncate">{val}</div>
                                  {cIdx === 0 && isDiff && (
                                    <span className="inline-block mt-0.5 text-[9px] font-bold px-1.5 py-0.2 rounded bg-fuchsia-500/25 text-fuchsia-200 border border-fuchsia-400/40">
                                      設定差あり
                                    </span>
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {table.note && (
                  <div className="px-3 py-2 bg-slate-900/30 border-t border-[#232d45]/60 text-[11px] text-slate-400 leading-relaxed whitespace-pre-line">
                    ※{table.note}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 設定判別要素 */}
      <section
        id="sec-judge-elements"
        className="scroll-mt-[72px] rounded-2xl border border-fuchsia-500/35 bg-[#131a2a] overflow-hidden"
      >
        <div className="flex items-center gap-2 px-4 py-3 border-b border-fuchsia-500/25 bg-fuchsia-950/25">
          <Calculator className="w-4 h-4 text-fuchsia-300 shrink-0" />
          <h2 className="text-sm font-bold text-fuchsia-100">設定判別要素まとめ</h2>
          <span className="ml-auto text-[10px] text-fuchsia-200/80 tabular-nums">
            数値{machine.judgeConfig.factors.length} / 確定{totalConfirmCount} / 示唆
            {suggestRules.length}
          </span>
        </div>

        <div className="p-3.5 space-y-3">
          {/* ① 設定差のある数値要素 */}
          {machine.judgeConfig.factors.length > 0 && (
            <div className="space-y-2">
              <div className="text-[11px] font-bold text-fuchsia-200 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-fuchsia-400" />
                設定差のある数値要素（{machine.judgeConfig.factors.length}項目）
              </div>
              <div className="space-y-2">
                {machine.judgeConfig.factors.map((f) => {
                  const hasUnknown = settings.some(
                    (s) => f.probs[s] === null || f.probs[s] === undefined
                  );
                  return (
                    <div
                      key={f.id}
                      className="rounded-xl bg-[#0e1422] border border-[#232d45] p-3 space-y-1.5"
                    >
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                          {f.group}
                        </span>
                        {hasUnknown && (
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-700/80 text-slate-300">
                            一部調査中
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-bold text-slate-100 leading-snug">
                        {f.label}
                      </div>
                      {f.description && (
                        <p className="text-[11px] text-slate-400 leading-relaxed">
                          {f.description}
                        </p>
                      )}
                      <div className="flex flex-wrap gap-1 pt-0.5 text-[10px] tabular-nums">
                        {settings.map((s) => {
                          const raw = f.probs[s];
                          const disp =
                            raw === null || raw === undefined
                              ? '調査中'
                              : f.valueType === 'percent'
                                ? `${raw}%`
                                : `1/${raw}`;
                          return (
                            <span
                              key={s}
                              className="px-1.5 py-0.5 rounded bg-[#131a2a] border border-[#232d45] text-slate-200 whitespace-nowrap"
                            >
                              <b className={SETTING_HEADER_STYLE[s]}>{s}:</b> {disp}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ② 確定演出・設定否定 */}
          {confirmGroups.length > 0 && (
            <div className="rounded-xl bg-[#0e1422] border border-amber-500/30 overflow-hidden">
              <button
                type="button"
                onClick={() => setExpandConfirmRules((v) => !v)}
                className="w-full px-3 py-2.5 flex items-center justify-between text-xs font-bold text-amber-200 bg-amber-500/10"
              >
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  確定演出・設定否定（{totalConfirmCount}件）
                </span>
                {expandConfirmRules ? (
                  <ChevronUp className="w-4 h-4 text-amber-300" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-amber-300" />
                )}
              </button>

              {expandConfirmRules && (
                <div className="p-3 space-y-2.5">
                  {confirmGroups.map(([group, rules]) => (
                    <div key={group} className="space-y-1.5">
                      <div className="text-[10px] font-bold text-slate-400">{group}</div>
                      <div className="space-y-1">
                        {rules.map((rule) => (
                          <div
                            key={rule.id}
                            className="flex items-center justify-between gap-2 rounded-lg bg-[#131a2a] border border-[#232d45] px-2.5 py-1.5"
                          >
                            <span className="text-[11px] text-slate-100 leading-snug min-w-0">
                              {rule.label}
                            </span>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-200 border border-amber-400/40 whitespace-nowrap shrink-0">
                              {rule.badgeText || `設定${rule.allowedSettings.join('/')}`}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ③ 示唆演出・注目挙動 */}
          {suggestRules.length > 0 && (
            <div className="rounded-xl bg-[#0e1422] border border-fuchsia-500/30 overflow-hidden">
              <button
                type="button"
                onClick={() => setExpandSuggestRules((v) => !v)}
                className="w-full px-3 py-2.5 flex items-center justify-between text-xs font-bold text-fuchsia-200 bg-fuchsia-500/10"
              >
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  示唆演出・注目挙動（{suggestRules.length}件）
                </span>
                {expandSuggestRules ? (
                  <ChevronUp className="w-4 h-4 text-fuchsia-300" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-fuchsia-300" />
                )}
              </button>

              {expandSuggestRules && (
                <div className="p-3 space-y-1.5">
                  {suggestRules.map((rule) => (
                    <div
                      key={rule.id}
                      className="flex items-center justify-between gap-2 rounded-lg bg-[#131a2a] border border-[#232d45] px-2.5 py-1.5"
                    >
                      <div className="min-w-0">
                        <div className="text-[11px] font-medium text-slate-100 leading-snug">
                          {rule.label}
                        </div>
                        {rule.description && (
                          <div className="text-[10px] text-slate-400 leading-snug mt-0.5">
                            {rule.description}
                          </div>
                        )}
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-fuchsia-500/20 text-fuchsia-200 border border-fuchsia-400/40 whitespace-nowrap shrink-0">
                        {rule.badgeText || rule.group}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {machine.judgeConfig.factors.length === 0 &&
            totalConfirmCount === 0 &&
            suggestRules.length === 0 && (
              <p className="py-3 text-xs text-slate-400 text-center">
                設定判別要素はまだ登録されていません
              </p>
            )}

          {onSwitchTab && (
            <button
              type="button"
              onClick={() => onSwitchTab('judge')}
              className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 active:bg-indigo-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-lg shadow-indigo-900/40"
            >
              <Calculator className="w-4 h-4" />
              設定判別ツールで数値を入力する
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </section>

      {/* ゲームフロー */}
      <section
        id="sec-flow"
        className="scroll-mt-[72px] rounded-2xl border border-[#232d45] bg-[#131a2a] overflow-hidden"
      >
        <div className="flex items-center gap-2 px-4 py-3 border-b border-[#232d45] bg-slate-900/40">
          <Layers className="w-4 h-4 text-emerald-400 shrink-0" />
          <h2 className="text-sm font-bold text-slate-100">ゲームフロー</h2>
        </div>

        {machine.gameFlow.length === 0 ? (
          <p className="px-4 py-5 text-xs text-slate-400 text-center">
            ゲームフローは未登録です
          </p>
        ) : (
          <div className="p-3.5 space-y-1">
            {machine.gameFlow.map((step, idx) => {
              const style = PHASE_STYLES[step.phase] ?? PHASE_STYLES.normal;
              return (
                <div key={`${step.title}-${idx}`}>
                  <div
                    className={`rounded-xl border ${style.border} bg-[#0e1422] p-3 relative`}
                  >
                    <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                      <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-slate-800 text-[11px] font-bold text-slate-300 border border-slate-700 shrink-0">
                        {idx + 1}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${style.badge}`}
                      >
                        {style.label}
                      </span>
                      <h3 className="text-sm font-bold text-slate-100">{step.title}</h3>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-line pl-7">
                      {step.description}
                    </p>
                  </div>

                  {idx < machine.gameFlow.length - 1 && (
                    <div className="flex items-center justify-center gap-1.5 py-1 text-slate-500">
                      <ArrowDown className="w-4 h-4" />
                      {step.nextLabel && (
                        <span className="text-[10px] text-slate-400 font-medium px-2 py-0.5 rounded-full bg-slate-800/80">
                          {step.nextLabel}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
