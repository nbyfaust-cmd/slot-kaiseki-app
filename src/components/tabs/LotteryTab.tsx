import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Search, Table2, X } from 'lucide-react';
import type { MachineData } from '../../types/machine';

interface LotteryTabProps {
  machine: MachineData;
}

export function LotteryTab({ machine }: LotteryTabProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('すべて');
  const [query, setQuery] = useState('');
  const [collapsedIds, setCollapsedIds] = useState<Record<string, boolean>>({});

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const t of machine.lotteryTables) {
      if (t.category) set.add(t.category);
    }
    return ['すべて', ...Array.from(set)];
  }, [machine.lotteryTables]);

  const filteredTables = useMemo(() => {
    const q = query.trim().toLowerCase();
    return machine.lotteryTables.filter((t) => {
      if (selectedCategory !== 'すべて' && t.category !== selectedCategory) return false;
      if (!q) return true;
      if (t.title.toLowerCase().includes(q) || t.category.toLowerCase().includes(q)) return true;
      if (t.note && t.note.toLowerCase().includes(q)) return true;
      return t.rows.some((r) => r.some((cell) => cell.toLowerCase().includes(q)));
    });
  }, [machine.lotteryTables, selectedCategory, query]);

  const toggleCollapse = (id: string) => {
    setCollapsedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-3 pb-6">
      {/* 検索バー */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="抽選値・小役名・キーワードで検索..."
          className="w-full rounded-xl bg-[#131a2a] border border-[#232d45] pl-9 pr-9 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-200"
            aria-label="検索をクリア"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* カテゴリフィルタ */}
      {categories.length > 2 && (
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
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
                    : 'bg-[#131a2a] text-slate-300 border-[#232d45]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      )}

      {filteredTables.length === 0 ? (
        <div className="rounded-2xl border border-[#232d45] bg-[#131a2a] px-4 py-8 text-center">
          <Table2 className="w-7 h-7 text-slate-600 mx-auto mb-2" />
          <p className="text-xs text-slate-400">一致する抽選値テーブルがありません</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredTables.map((table) => {
            const collapsed = Boolean(collapsedIds[table.id]);
            return (
              <section
                key={table.id}
                className="rounded-2xl border border-[#232d45] bg-[#131a2a] overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => toggleCollapse(table.id)}
                  className="w-full flex items-center gap-2 px-3.5 py-3 text-left bg-slate-900/40 active:bg-slate-800/50 transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <span className="inline-block text-[10px] font-semibold px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 mb-1">
                      {table.category}
                    </span>
                    <h3 className="text-xs font-bold text-slate-100 leading-snug">
                      {table.title}
                    </h3>
                  </div>
                  {collapsed ? (
                    <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                  ) : (
                    <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
                  )}
                </button>

                {!collapsed && (
                  <div className="border-t border-[#232d45]">
                    <div className="overflow-x-auto thin-scroll">
                      <table className="w-full text-[11px] border-collapse">
                        <thead>
                          <tr className="bg-[#0f1523] border-b border-[#232d45]">
                            {table.headers.map((h, hIdx) => (
                              <th
                                key={`${h}-${hIdx}`}
                                className={`px-2.5 py-2 font-bold whitespace-nowrap ${
                                  hIdx === 0
                                    ? 'sticky left-0 z-10 bg-[#0f1523] text-left text-slate-300 border-r border-[#232d45]/70'
                                    : 'text-center text-slate-300 min-w-[54px]'
                                }`}
                              >
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {table.rows.map((row, rIdx) => (
                            <tr
                              key={rIdx}
                              className={`border-b border-[#232d45]/50 last:border-b-0 ${
                                rIdx % 2 === 1 ? 'bg-slate-900/25' : ''
                              }`}
                            >
                              {table.headers.map((_, cIdx) => {
                                const val = row[cIdx] ?? '-';
                                return (
                                  <td
                                    key={cIdx}
                                    className={`px-2.5 py-2 whitespace-nowrap tabular-nums ${
                                      cIdx === 0
                                        ? 'sticky left-0 z-10 bg-[#131a2a] font-medium text-slate-200 border-r border-[#232d45]/70 max-w-[140px] truncate'
                                        : 'text-center text-slate-200'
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
                    {table.note && (
                      <div className="px-3 py-2 bg-slate-900/30 border-t border-[#232d45]/60 text-[11px] text-slate-400 leading-relaxed whitespace-pre-line">
                        ※{table.note}
                      </div>
                    )}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
