import { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Calculator,
  Copy,
  Edit3,
  Layers,
  Star,
  Table2,
  Trash2,
} from 'lucide-react';
import type { JudgeHistoryRecord, JudgeInputState, MachineData } from '../types/machine';
import { OverviewTab } from './tabs/OverviewTab';
import { PlayAndEffectsTab } from './tabs/PlayAndEffectsTab';
import { LotteryTab } from './tabs/LotteryTab';
import { SettingJudgeTab } from './tabs/SettingJudgeTab';

export type DetailTab = 'overview' | 'play' | 'lottery' | 'judge';

interface MachineDetailViewProps {
  machine: MachineData;
  isFavorite: boolean;
  onToggleFavorite: (id: string) => void;
  onBack: () => void;
  onEdit: (machine: MachineData) => void;
  onDuplicate: (machine: MachineData) => void;
  onDelete: (id: string) => void;
  judgeInput: JudgeInputState;
  onChangeJudgeInput: (next: JudgeInputState) => void;
  judgeHistory: JudgeHistoryRecord[];
  onSaveHistory: (record: JudgeHistoryRecord) => void;
  onDeleteHistory: (id: string) => void;
  onNotify: (msg: string) => void;
  initialTab?: DetailTab;
}

const TABS: { id: DetailTab; label: string; icon: typeof Layers }[] = [
  { id: 'overview', label: '解析まとめ', icon: Layers },
  { id: 'play', label: '打ち方・演出', icon: BookOpen },
  { id: 'lottery', label: '抽選値', icon: Table2 },
  { id: 'judge', label: '設定判別', icon: Calculator },
];

export function MachineDetailView({
  machine,
  isFavorite,
  onToggleFavorite,
  onBack,
  onEdit,
  onDuplicate,
  onDelete,
  judgeInput,
  onChangeJudgeInput,
  judgeHistory,
  onSaveHistory,
  onDeleteHistory,
  onNotify,
  initialTab = 'overview',
}: MachineDetailViewProps) {
  const [activeTab, setActiveTab] = useState<DetailTab>(initialTab);
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-[#0b0f1a]">
      {/* スティッキーヘッダー */}
      <header className="sticky top-0 z-30 bg-[#0b0f1a]/95 backdrop-blur-md border-b border-[#232d45] safe-pt">
        <div className="max-w-lg mx-auto px-3 h-13 flex items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            className="p-2 -ml-1 rounded-xl text-slate-300 hover:bg-slate-800 active:scale-95"
            aria-label="戻る"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <div className="min-w-0 flex-1">
            <h1 className="text-sm font-bold text-slate-100 truncate">
              {machine.shortName || machine.name}
            </h1>
            <p className="text-[10px] text-slate-400 truncate">
              {machine.manufacturer} ・ {machine.machineType}
              {machine.pureIncrease ? ` ・ 純増 ${machine.pureIncrease}` : ''}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onToggleFavorite(machine.id)}
            className={`p-2 rounded-xl ${
              isFavorite ? 'text-amber-400' : 'text-slate-400 hover:text-slate-200'
            }`}
            aria-label="お気に入り切替"
          >
            <Star className={`w-4 h-4 ${isFavorite ? 'fill-amber-400' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => onEdit(machine)}
            className="p-2 rounded-xl text-slate-300 hover:bg-slate-800"
            aria-label="機種を編集"
          >
            <Edit3 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onDuplicate(machine)}
            className="p-2 rounded-xl text-slate-300 hover:bg-slate-800"
            aria-label="機種を複製"
          >
            <Copy className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="p-2 rounded-xl text-slate-400 hover:text-rose-400"
            aria-label="機種を削除"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* メインコンテンツ */}
      <main className="flex-1 max-w-lg w-full mx-auto px-3 pt-3 pb-24">
        {/* 概要カード（判別タブ以外で表示） */}
        {activeTab !== 'judge' && (
          <div
            className="rounded-2xl border border-[#232d45] bg-[#131a2a] p-3.5 mb-3.5 relative overflow-hidden"
            style={{ borderLeftWidth: '4px', borderLeftColor: machine.accentColor || '#6366f1' }}
          >
            <div className="flex items-start justify-between gap-2 mb-1">
              <div className="text-sm font-extrabold text-white leading-snug">
                {machine.name}
              </div>
              {machine.isCustom && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 shrink-0">
                  カスタム
                </span>
              )}
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">{machine.summary}</p>
            <div className="flex flex-wrap gap-1.5 mt-2.5 text-[10px]">
              <span className="px-2 py-0.5 rounded-md bg-[#0e1422] border border-[#232d45] text-slate-300">
                導入: {machine.releaseDate || '未設定'}
              </span>
              <span className="px-2 py-0.5 rounded-md bg-[#0e1422] border border-[#232d45] text-slate-300">
                純増: {machine.pureIncrease || '-'}
              </span>
              <span className="px-2 py-0.5 rounded-md bg-[#0e1422] border border-[#232d45] text-slate-300">
                更新: {machine.updatedAt}
              </span>
            </div>
          </div>
        )}

        {activeTab === 'overview' && (
          <OverviewTab
            machine={machine}
            onSwitchTab={(tab) => {
              setActiveTab(tab);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}
        {activeTab === 'play' && <PlayAndEffectsTab machine={machine} />}
        {activeTab === 'lottery' && <LotteryTab machine={machine} />}
        {activeTab === 'judge' && (
          <SettingJudgeTab
            machine={machine}
            input={judgeInput}
            onChangeInput={onChangeJudgeInput}
            history={judgeHistory}
            onSaveHistory={onSaveHistory}
            onDeleteHistory={onDeleteHistory}
            onNotify={onNotify}
          />
        )}
      </main>

      {/* 固定ボトムタブバー */}
      <nav className="fixed bottom-0 inset-x-0 z-30 bg-[#0d1220]/95 backdrop-blur-md border-t border-[#232d45] safe-pb">
        <div className="max-w-lg mx-auto grid grid-cols-4 px-1 pt-1.5">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl transition-colors ${
                  active ? 'text-indigo-400' : 'text-slate-400 active:text-slate-200'
                }`}
              >
                <div
                  className={`px-3 py-1 rounded-full transition-colors ${
                    active ? 'bg-indigo-500/20' : ''
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <span className={`text-[10px] ${active ? 'font-bold' : 'font-medium'}`}>
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* 削除確認モーダル */}
      {confirmDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setConfirmDelete(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-[#131a2a] border border-rose-500/40 p-4 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-bold text-slate-100">機種を削除しますか？</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              「{machine.name}」をアプリから削除します。（データ管理から初期10機種へ復元できます）
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="py-2.5 rounded-xl bg-slate-800 text-slate-200 text-xs font-semibold"
              >
                キャンセル
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmDelete(false);
                  onDelete(machine.id);
                }}
                className="py-2.5 rounded-xl bg-rose-600 text-white text-xs font-bold"
              >
                削除する
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
