import React from 'react';
import { Home, Play, RotateCcw } from 'lucide-react';

interface PauseModalProps {
  onResume: () => void;
  onRestart: () => void;
  onReturnToMenu: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  onResume,
  onRestart,
  onReturnToMenu,
}) => {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm">
      <div className="w-full max-w-sm bg-white rounded-3xl border-4 border-sky-400 shadow-2xl p-6 text-center">
        <h2 className="text-2xl font-display font-bold text-slate-900 mb-1">
          Permainan Dijeda
        </h2>
        <p className="text-sm font-semibold text-slate-500 mb-5">
          Istirahat sebentar sebelum melanjutkan petualangan.
        </p>

        <div className="flex flex-col gap-3">
          <button
            type="button"
            onClick={onResume}
            className="btn-3d py-3 px-5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-white font-display font-bold text-lg border-b-4 border-emerald-700 inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Play className="w-5 h-5 fill-current" />
            Lanjutkan Main
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="btn-3d py-3 px-5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-lg border-b-4 border-amber-600 inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-5 h-5" />
            Ulangi dari Level 1
          </button>

          <button
            type="button"
            onClick={onReturnToMenu}
            className="btn-3d py-3 px-5 rounded-2xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-display font-bold text-lg border-b-4 border-slate-400 inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Home className="w-5 h-5" />
            Simpan &amp; Menu Utama
          </button>
        </div>
      </div>
    </div>
  );
};
