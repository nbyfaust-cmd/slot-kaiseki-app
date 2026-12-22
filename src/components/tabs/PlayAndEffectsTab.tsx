import { useMemo, useState } from 'react';
import { AlertCircle, BookOpen, Sparkles } from 'lucide-react';
import type { EffectImportance, MachineData, PlayGuideSection } from '../../types/machine';

interface PlayAndEffectsTabProps {
  machine: MachineData;
}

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

const IMPORTANCE_META: Record<
  EffectImportance,
  { label: string; cardCls: string; badgeCls: string }
> = {
  high: {
    label: '重要・確定系',
    cardCls: 'rainbow-border',
    badgeCls:
      'bg-gradient-to-r from-amber-500/30 via-fuchsia-500/30 to-cyan-500/30 text-amber-100 border border-amber-400/50',
  },
  medium: {
    label: '注目・示唆',
    cardCls: 'border border-fuchsia-500/35 bg-[#131a2a]',
    badgeCls: 'bg-fuchsia-500/20 text-fuchsia-200 border border-fuchsia-500/40',
  },
  low: {
    label: '基本・演出',
    cardCls: 'border border-[#232d45] bg-[#131a2a]',
    badgeCls: 'bg-slate-700/70 text-slate-300 border border-slate-600/60',
  },
};

export function PlayAndEffectsTab({ machine }: PlayAndEffectsTabProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('すべて');

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const e of machine.effects) {
      if (e.category) set.add(e.category);
    }
    return ['すべて', ...Array.from(set)];
  }, [machine.effects]);

  const filteredEffects = useMemo(() => {
    if (selectedCategory === 'すべて') return machine.effects;
    return machine.effects.filter((e) => e.category === selectedCategory);
  }, [machine.effects, selectedCategory]);

  return (
    <div className="space-y-4 pb-6">
      {/* 打ち方セクション */}
      <section className="rounded-2xl border border-[#232d45] bg-[#131a2a] overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-3 border-b border-[#232d45] bg-slate-900/40">
          <BookOpen className="w-4 h-4 text-sky-400 shrink-0" />
          <h2 className="text-sm font-bold text-slate-100">打ち方・停止形・注意点</h2>
        </div>

        {machine.playGuide.length === 0 ? (
          <p className="px-4 py-5 text-xs text-slate-400 text-center">打ち方情報は未登録です</p>
        ) : (
          <div className="p-3.5 space-y-3">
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
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${meta.cls}`}>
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

      {/* 主要演出・示唆一覧 */}
      <section className="space-y-2.5">
        <div className="flex items-center gap-2 px-1">
          <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
          <h2 className="text-sm font-bold text-slate-100">主要演出・設定示唆</h2>
          <span className="ml-auto text-[11px] text-slate-400">
            {filteredEffects.length}件
          </span>
        </div>

        {/* カテゴリフィルタチップ */}
        {categories.length > 2 && (
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors border ${
                    active
                      ? 'bg-indigo-600 text-white border-indigo-500'
                      : 'bg-[#131a2a] text-slate-300 border-[#232d45] active:bg-slate-800'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        )}

        {filteredEffects.length === 0 ? (
          <div className="rounded-2xl border border-[#232d45] bg-[#131a2a] px-4 py-6 text-xs text-slate-400 text-center">
            該当する演出情報はありません
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredEffects.map((item) => {
              const meta = IMPORTANCE_META[item.importance] ?? IMPORTANCE_META.low;
              return (
                <div
                  key={item.id}
                  className={`rounded-2xl p-3.5 ${meta.cardCls}`}
                >
                  <div className="flex items-center gap-1.5 flex-wrap mb-1.5">
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                      {item.category}
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${meta.badgeCls}`}>
                      {item.hintTag || meta.label}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-100 mb-1">{item.title}</h3>
                  <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-line">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
