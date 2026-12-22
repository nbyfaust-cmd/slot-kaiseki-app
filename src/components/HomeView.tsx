import { useMemo, useState } from 'react';
import {
  Calculator,
  ChevronRight,
  Database,
  Plus,
  Search,
  Star,
  X,
} from 'lucide-react';
import type { MachineData } from '../types/machine';
import type { DetailTab } from './MachineDetailView';

interface HomeViewProps {
  machines: MachineData[];
  favorites: string[];
  onToggleFavorite: (id: string) => void;
  onSelectMachine: (machine: MachineData, tab?: DetailTab) => void;
  onAddNew: () => void;
  onOpenDataModal: () => void;
}

function getQuickSpec(machine: MachineData, keywords: string[]): { s1: string; s6: string } {
  const row = machine.specTable.find((r) => keywords.some((k) => r.label.includes(k)));
  if (!row) return { s1: '-', s6: '-' };
  const lastKey = machine.availableSettings[machine.availableSettings.length - 1] ?? '6';
  const firstKey = machine.availableSettings[0] ?? '1';
  const v1 = row.values[firstKey]?.trim();
  const v6 = row.values[lastKey]?.trim();
  return {
    s1: v1 && v1.length > 0 ? v1 : '-',
    s6: v6 && v6.length > 0 ? v6 : '-',
  };
}

export function HomeView({
  machines,
  favorites,
  onToggleFavorite,
  onSelectMachine,
  onAddNew,
  onOpenDataModal,
}: HomeViewProps) {
  const [query, setQuery] = useState('');
  const [favOnly, setFavOnly] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return machines.filter((m) => {
      if (favOnly && !favorites.includes(m.id)) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.shortName.toLowerCase().includes(q) ||
        m.manufacturer.toLowerCase().includes(q) ||
        m.summary.toLowerCase().includes(q)
      );
    });
  }, [machines, favorites, favOnly, query]);

  return (
    <div className="min-h-screen bg-[#0b0f1a] pb-24">
      {/* ヘッダー */}
      <header className="sticky top-0 z-20 bg-[#0b0f1a]/95 backdrop-blur-md border-b border-[#232d45] safe-pt">
        <div className="max-w-lg mx-auto px-4 pt-3 pb-3 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h1 className="text-lg font-black tracking-tight text-white flex items-center gap-2">
                <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-gradient-to-br from-amber-500 via-pink-500 to-indigo-500 text-sm font-black shadow">
                  7
                </span>
                スマスロ解析ノート
              </h1>
              <p className="text-[11px] text-slate-400 mt-0.5">
                解析まとめ＆設定判別ツール（{machines.length}機種）
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onOpenDataModal}
                className="p-2.5 rounded-xl bg-[#131a2a] border border-[#232d45] text-slate-300 active:bg-slate-800"
                aria-label="データ管理"
                title="データ管理"
              >
                <Database className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onAddNew}
                className="px-3 py-2.5 rounded-xl bg-indigo-600 active:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1 shadow-lg shadow-indigo-900/40"
              >
                <Plus className="w-4 h-4" />
                追加
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="機種名・メーカーで検索..."
                className="w-full rounded-xl bg-[#131a2a] border border-[#232d45] pl-9 pr-8 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400"
                  aria-label="検索クリア"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => setFavOnly((v) => !v)}
              className={`px-3 py-2.5 rounded-xl border text-xs font-bold flex items-center gap-1 shrink-0 transition-colors ${
                favOnly
                  ? 'bg-amber-500/20 border-amber-400/50 text-amber-300'
                  : 'bg-[#131a2a] border-[#232d45] text-slate-300'
              }`}
              aria-label="お気に入りのみ表示"
            >
              <Star className={`w-4 h-4 ${favOnly ? 'fill-amber-300' : ''}`} />
            </button>
          </div>
        </div>
      </header>

      {/* 機種カード一覧 */}
      <main className="max-w-lg mx-auto px-4 pt-3.5 space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-[#232d45] bg-[#131a2a] p-8 text-center space-y-3">
            <p className="text-sm text-slate-300 font-semibold">
              該当する機種が見つかりません
            </p>
            <button
              type="button"
              onClick={onAddNew}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold"
            >
              <Plus className="w-4 h-4" />
              新しい機種を追加する
            </button>
          </div>
        ) : (
          filtered.map((machine) => {
            const isFav = favorites.includes(machine.id);
            const payout = getQuickSpec(machine, ['出玉率', '機械割', 'PAYOUT']);
            const hit = getQuickSpec(machine, ['AT初当り', 'ボーナス初当り', '初当り', '合算']);
            const lastKey = machine.availableSettings[machine.availableSettings.length - 1] ?? '6';
            const firstKey = machine.availableSettings[0] ?? '1';

            return (
              <div
                key={machine.id}
                className="rounded-2xl border border-[#232d45] bg-[#131a2a] overflow-hidden shadow-sm active:scale-[0.995] transition-transform"
              >
                <div
                  className="h-1 w-full"
                  style={{ backgroundColor: machine.accentColor || '#6366f1' }}
                />
                <div className="p-3.5 space-y-2.5">
                  <div className="flex items-start gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectMachine(machine, 'overview')}
                      className="flex-1 min-w-0 text-left"
                    >
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                          {machine.manufacturer}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {machine.releaseDate}
                        </span>
                        {machine.isCustom && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300">
                            カスタム
                          </span>
                        )}
                      </div>
                      <h2 className="text-base font-extrabold text-white mt-1 leading-snug">
                        {machine.shortName || machine.name}
                      </h2>
                      <p className="text-[11px] text-slate-400 line-clamp-1 mt-0.5">
                        {machine.summary}
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleFavorite(machine.id)}
                      className={`p-2 -mr-1 -mt-1 rounded-xl ${
                        isFav ? 'text-amber-400' : 'text-slate-500'
                      }`}
                      aria-label="お気に入り"
                    >
                      <Star className={`w-5 h-5 ${isFav ? 'fill-amber-400' : ''}`} />
                    </button>
                  </div>

                  {/* クイックスペック */}
                  <button
                    type="button"
                    onClick={() => onSelectMachine(machine, 'overview')}
                    className="w-full grid grid-cols-2 gap-2 text-left"
                  >
                    <div className="rounded-xl bg-[#0e1422] border border-[#232d45] px-2.5 py-1.5">
                      <div className="text-[10px] text-slate-400">
                        初当り (設定{firstKey} / {lastKey})
                      </div>
                      <div className="text-xs font-bold text-slate-100 tabular-nums mt-0.5">
                        {hit.s1} / <span className="text-fuchsia-300">{hit.s6}</span>
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#0e1422] border border-[#232d45] px-2.5 py-1.5">
                      <div className="text-[10px] text-slate-400">
                        出玉率 (設定{firstKey} / {lastKey})
                      </div>
                      <div className="text-xs font-bold text-slate-100 tabular-nums mt-0.5">
                        {payout.s1} / <span className="text-amber-300">{payout.s6}</span>
                      </div>
                    </div>
                  </button>

                  {/* クイックアクション */}
                  <div className="flex items-center gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => onSelectMachine(machine, 'overview')}
                      className="flex-1 py-2 px-3 rounded-xl bg-slate-800/90 border border-[#2e3a57] text-xs font-bold text-slate-100 flex items-center justify-center gap-1"
                    >
                      解析を見る
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectMachine(machine, 'judge')}
                      className="flex-1 py-2 px-3 rounded-xl bg-indigo-600/90 active:bg-indigo-500 text-xs font-bold text-white flex items-center justify-center gap-1.5"
                    >
                      <Calculator className="w-3.5 h-3.5" />
                      設定判別
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </main>
    </div>
  );
}
