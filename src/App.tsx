import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_MACHINES } from './data/machines';
import type { JudgeHistoryRecord, JudgeInputState, MachineData } from './types/machine';
import {
  deleteMachine,
  loadFavorites,
  loadJudgeHistory,
  loadJudgeInput,
  loadMachines,
  resetToDefaultMachines,
  saveFavorites,
  saveJudgeHistory,
  saveJudgeInput,
  upsertMachine,
} from './utils/storage';
import { HomeView } from './components/HomeView';
import { type DetailTab, MachineDetailView } from './components/MachineDetailView';
import { MachineEditorView } from './components/MachineEditorView';
import { DataManageModal } from './components/DataManageModal';

type Route =
  | { view: 'home' }
  | { view: 'detail'; machineId: string; tab: DetailTab }
  | { view: 'editor'; machine: MachineData | null; returnToId?: string };

export function App() {
  const [machines, setMachines] = useState<MachineData[]>(() => loadMachines(DEFAULT_MACHINES));
  const [favorites, setFavorites] = useState<string[]>(() => loadFavorites());
  const [route, setRoute] = useState<Route>({ view: 'home' });
  const [judgeHistory, setJudgeHistory] = useState<JudgeHistoryRecord[]>(() =>
    loadJudgeHistory()
  );
  const [currentJudgeInput, setCurrentJudgeInput] = useState<JudgeInputState | null>(null);
  const [dataModalOpen, setDataModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2400);
    return () => window.clearTimeout(t);
  }, [toast]);

  const activeMachine =
    route.view === 'detail'
      ? machines.find((m) => m.id === route.machineId) ?? null
      : null;

  useEffect(() => {
    if (activeMachine) {
      setCurrentJudgeInput(loadJudgeInput(activeMachine));
    }
  }, [activeMachine?.id]);

  const handleToggleFavorite = (id: string) => {
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      saveFavorites(next);
      return next;
    });
  };

  const handleSelectMachine = (machine: MachineData, tab: DetailTab = 'overview') => {
    setCurrentJudgeInput(loadJudgeInput(machine));
    setRoute({ view: 'detail', machineId: machine.id, tab });
    window.scrollTo({ top: 0 });
  };

  const handleChangeJudgeInput = (next: JudgeInputState) => {
    if (!activeMachine) return;
    setCurrentJudgeInput(next);
    saveJudgeInput(activeMachine.id, next);
  };

  const handleSaveHistory = (record: JudgeHistoryRecord) => {
    setJudgeHistory((prev) => {
      const next = [record, ...prev].slice(0, 50);
      saveJudgeHistory(next);
      return next;
    });
  };

  const handleDeleteHistory = (id: string) => {
    setJudgeHistory((prev) => {
      const next = prev.filter((h) => h.id !== id);
      saveJudgeHistory(next);
      return next;
    });
  };

  const handleSaveMachine = (saved: MachineData) => {
    const next = upsertMachine(machines, saved);
    setMachines(next);
    setCurrentJudgeInput(loadJudgeInput(saved));
    setRoute({ view: 'detail', machineId: saved.id, tab: 'overview' });
    notify(`「${saved.shortName || saved.name}」を保存しました`);
    window.scrollTo({ top: 0 });
  };

  const handleDuplicate = (machine: MachineData) => {
    const copy: MachineData = {
      ...(JSON.parse(JSON.stringify(machine)) as MachineData),
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: `${machine.name}（コピー）`,
      shortName: `${machine.shortName || machine.name}（コピー）`,
      isCustom: true,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    setRoute({ view: 'editor', machine: copy, returnToId: machine.id });
  };

  const handleDeleteMachine = (id: string) => {
    const target = machines.find((m) => m.id === id);
    const next = deleteMachine(machines, id);
    setMachines(next);
    setRoute({ view: 'home' });
    notify(`「${target?.shortName || target?.name || '機種'}」を削除しました`);
  };

  const handleResetDefaults = () => {
    const next = resetToDefaultMachines(DEFAULT_MACHINES);
    setMachines(next);
    setRoute({ view: 'home' });
    notify(`内蔵${DEFAULT_MACHINES.length}機種データに復元しました`);
  };

  return (
    <div className="min-h-screen bg-[#0b0f1a] text-slate-100">
      {route.view === 'home' && (
        <HomeView
          machines={machines}
          favorites={favorites}
          onToggleFavorite={handleToggleFavorite}
          onSelectMachine={handleSelectMachine}
          onAddNew={() => setRoute({ view: 'editor', machine: null })}
          onOpenDataModal={() => setDataModalOpen(true)}
        />
      )}

      {route.view === 'detail' && activeMachine && currentJudgeInput && (
        <MachineDetailView
          machine={activeMachine}
          isFavorite={favorites.includes(activeMachine.id)}
          onToggleFavorite={handleToggleFavorite}
          onBack={() => setRoute({ view: 'home' })}
          onEdit={(m) => setRoute({ view: 'editor', machine: m, returnToId: m.id })}
          onDuplicate={handleDuplicate}
          onDelete={handleDeleteMachine}
          judgeInput={currentJudgeInput}
          onChangeJudgeInput={handleChangeJudgeInput}
          judgeHistory={judgeHistory}
          onSaveHistory={handleSaveHistory}
          onDeleteHistory={handleDeleteHistory}
          onNotify={notify}
          initialTab={route.tab}
        />
      )}

      {route.view === 'editor' && (
        <MachineEditorView
          initial={route.machine}
          onSave={handleSaveMachine}
          onCancel={() => {
            if (route.returnToId && machines.some((m) => m.id === route.returnToId)) {
              setRoute({ view: 'detail', machineId: route.returnToId, tab: 'overview' });
            } else {
              setRoute({ view: 'home' });
            }
          }}
        />
      )}

      <DataManageModal
        open={dataModalOpen}
        onClose={() => setDataModalOpen(false)}
        machines={machines}
        defaultCount={DEFAULT_MACHINES.length}
        onImportComplete={(next, msg) => {
          setMachines(next);
          notify(msg);
        }}
        onResetDefaults={handleResetDefaults}
        onNotify={notify}
      />

      {toast && (
        <div className="fixed bottom-20 inset-x-0 z-50 flex justify-center px-4 pointer-events-none">
          <div className="rounded-full bg-slate-900/95 border border-indigo-400/50 px-4 py-2 text-xs font-bold text-slate-100 shadow-2xl shadow-black/60">
            {toast}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
