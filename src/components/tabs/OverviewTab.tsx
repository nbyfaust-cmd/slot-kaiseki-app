import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  CheckCircle2,
  Clock,
  Layers,
  Target,
  TrendingUp,
} from 'lucide-react';
import type { GameFlowPhase, MachineData, SettingKey } from '../../types/machine';

interface OverviewTabProps {
  machine: MachineData;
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

const SETTING_HEADER_STYLE: Record<SettingKey, string> = {
  '1': 'text-slate-300',
  '2': 'text-sky-300',
  '3': 'text-emerald-300',
  '4': 'text-amber-300',
  '5': 'text-rose-300',
  '6': 'text-fuchsia-300',
};

export function OverviewTab({ machine }: OverviewTabProps) {
  const [expandZones, setExpandZones] = useState(true);
  const settings = machine.availableSettings;

  const hasSpecNotes = useMemo(
    () => machine.specTable.some((r) => Boolean(r.note)),
    [machine.specTable]
  );

  return (
    <div className="space-y-4 pb-6">
      {/* スペック表 */}
      <section className="rounded-2xl border border-[#232d45] bg-[#131a2a] overflow-hidden">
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

      {/* 天井・恩恵・リセット・狙い目・やめどき */}
      <section className="rounded-2xl border border-[#232d45] bg-[#131a2a] overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-3 border-b border-[#232d45] bg-slate-900/40">
          <Target className="w-4 h-4 text-amber-400 shrink-0" />
          <h2 className="text-sm font-bold text-slate-100">天井・リセット・狙い目・やめどき</h2>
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

      {/* ゲームフロー */}
      <section className="rounded-2xl border border-[#232d45] bg-[#131a2a] overflow-hidden">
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
