import { useRef, useState } from 'react';
import { Copy, Download, RotateCcw, Upload, X } from 'lucide-react';
import type { MachineData } from '../types/machine';
import { exportMachinesJson, importMachinesJson } from '../utils/storage';

interface DataManageModalProps {
  open: boolean;
  onClose: () => void;
  machines: MachineData[];
  defaultCount: number;
  onImportComplete: (machines: MachineData[], message: string) => void;
  onResetDefaults: () => void;
  onNotify: (msg: string) => void;
}

export function DataManageModal({
  open,
  onClose,
  machines,
  defaultCount,
  onImportComplete,
  onResetDefaults,
  onNotify,
}: DataManageModalProps) {
  const [jsonInput, setJsonInput] = useState('');
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const handleDownload = () => {
    const content = exportMachinesJson(machines);
    const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `slot-kaiseki-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    onNotify('バックアップJSONを保存しました');
  };

  const handleCopy = async () => {
    const content = exportMachinesJson(machines);
    try {
      await navigator.clipboard.writeText(content);
      onNotify('JSONをクリップボードにコピーしました');
    } catch {
      setErrorMsg('クリップボードへのコピーに失敗しました');
    }
  };

  const handleFileChange = (file: File | null) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      setJsonInput(text);
      setErrorMsg(null);
    };
    reader.onerror = () => setErrorMsg('ファイルの読み込みに失敗しました');
    reader.readAsText(file);
  };

  const handleImport = () => {
    setErrorMsg(null);
    if (!jsonInput.trim()) {
      setErrorMsg('インポートするJSONを入力またはファイル選択してください');
      return;
    }
    const result = importMachinesJson(jsonInput, machines, importMode);
    if (!result.ok) {
      setErrorMsg(result.error);
      return;
    }
    setJsonInput('');
    onImportComplete(
      result.machines,
      `${result.count}件の機種データを${importMode === 'merge' ? 'マージ' : '上書き'}インポートしました`
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-t-3xl sm:rounded-3xl bg-[#131a2a] border border-[#232d45] max-h-[88vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-[#232d45]">
          <h2 className="text-base font-bold text-slate-100">データ管理・バックアップ</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800"
            aria-label="閉じる"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-5 overflow-y-auto thin-scroll safe-pb">
          {/* エクスポート */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold text-slate-300">
              エクスポート（現在 {machines.length} 機種）
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleDownload}
                className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 active:scale-[0.99] text-white text-xs font-bold"
              >
                <Download className="w-4 h-4" />
                JSON保存
              </button>
              <button
                type="button"
                onClick={handleCopy}
                className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-slate-800 border border-[#2e3a57] hover:bg-slate-700 text-slate-100 text-xs font-bold"
              >
                <Copy className="w-4 h-4" />
                コピー
              </button>
            </div>
          </div>

          {/* インポート */}
          <div className="space-y-2.5 pt-3 border-t border-[#232d45]">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-300">インポート</h3>
              <div className="flex rounded-lg bg-[#0e1422] p-0.5 border border-[#232d45]">
                <button
                  type="button"
                  onClick={() => setImportMode('merge')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold ${
                    importMode === 'merge'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-400'
                  }`}
                >
                  マージ
                </button>
                <button
                  type="button"
                  onClick={() => setImportMode('replace')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold ${
                    importMode === 'replace'
                      ? 'bg-rose-600 text-white'
                      : 'text-slate-400'
                  }`}
                >
                  上書き
                </button>
              </div>
            </div>

            <input
              ref={fileRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="w-full py-2.5 px-3 rounded-xl border border-dashed border-indigo-500/50 bg-indigo-500/10 text-indigo-200 text-xs font-semibold flex items-center justify-center gap-2"
            >
              <Upload className="w-4 h-4" />
              JSONファイルを選択
            </button>

            <textarea
              rows={4}
              value={jsonInput}
              onChange={(e) => setJsonInput(e.target.value)}
              placeholder="またはJSONテキストをここに貼り付け..."
              className="w-full rounded-xl bg-[#0e1422] border border-[#232d45] p-2.5 text-xs text-slate-200 placeholder:text-slate-500 font-mono focus:outline-none focus:border-indigo-500"
            />

            {errorMsg && (
              <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-lg px-3 py-2">
                {errorMsg}
              </p>
            )}

            <button
              type="button"
              onClick={handleImport}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
            >
              インポートを実行
            </button>
          </div>

          {/* 初期データ復元 */}
          <div className="space-y-2 pt-3 border-t border-[#232d45]">
            <h3 className="text-xs font-bold text-slate-300">初期データへの復元</h3>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="w-full py-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-300 text-xs font-bold flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                内蔵{defaultCount}機種データに戻す
              </button>
            ) : (
              <div className="rounded-xl border border-rose-500/50 bg-rose-950/30 p-3 space-y-2.5">
                <p className="text-xs text-rose-200 leading-relaxed">
                  カスタムで追加・編集した機種データは初期の{defaultCount}機種に置き換わります。よろしいですか？
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="py-2 rounded-lg bg-slate-800 text-slate-200 text-xs font-semibold"
                  >
                    キャンセル
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onResetDefaults();
                      setConfirmReset(false);
                      onClose();
                    }}
                    className="py-2 rounded-lg bg-rose-600 text-white text-xs font-bold"
                  >
                    復元する
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
