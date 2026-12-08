import React from 'react';
import { Home, RotateCcw, Trophy } from 'lucide-react';
import { HudSnapshot } from '../types/game';

interface GameOverModalProps {
  isVictory: boolean;
  playerName: string;
  hud: HudSnapshot;
  onPlayAgain: () => void;
  onReturnToMenu: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  isVictory,
  playerName,
  hud,
  onPlayAgain,
  onReturnToMenu,
}) => {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <div
        className={`w-full max-w-md bg-white rounded-3xl border-4 shadow-2xl p-6 sm:p-7 text-center ${
          isVictory ? 'border-amber-400' : 'border-rose-400'
        }`}
      >
        {isVictory && (
          <div className="w-14 h-14 mx-auto mb-3 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center">
            <Trophy className="w-8 h-8" />
          </div>
        )}

        <h2
          className={`text-2xl sm:text-3xl font-display font-bold mb-1 ${
            isVictory ? 'text-amber-600' : 'text-rose-600'
          }`}
        >
          {isVictory ? 'Selamat! Tamat 1.000 Level!' : 'Live Poin Habis!'}
        </h2>

        <p className="text-slate-600 font-bold text-sm mb-5">
          {isVictory
            ? 'Kamu adalah Master Mengetik Bahasa Indonesia.'
            : 'Skor dan levelmu sudah tersimpan di riwayat permainan.'}
        </p>

        <div className="grid grid-cols-2 gap-4 py-4 px-5 rounded-2xl bg-slate-50 border border-slate-200 mb-6 text-left">
          <div>
            <div className="text-xs text-slate-500 font-bold">Pemain</div>
            <div className="font-extrabold text-slate-900 truncate mt-0.5">{playerName}</div>
          </div>
          <div>
            <div className="text-xs text-slate-500 font-bold">Level Tercapai</div>
            <div className="font-mono font-bold text-sky-700 text-lg tabular-nums mt-0.5">
              {hud.level} / {hud.maxLevel}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 font-bold">Total Skor</div>
            <div className="font-mono font-bold text-amber-600 text-lg tabular-nums mt-0.5">
              {hud.score.toLocaleString('id-ID')}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 font-bold">Ketepatan &amp; KPM</div>
            <div className="font-mono font-bold text-emerald-700 text-sm tabular-nums mt-1">
              {hud.accuracy}% · {hud.kpm} KPM
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={onPlayAgain}
            className="btn-3d flex-1 py-3 px-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-white font-display font-bold text-lg border-b-4 border-emerald-700 inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-5 h-5" />
            Main Lagi
          </button>

          <button
            type="button"
            onClick={onReturnToMenu}
            className="btn-3d flex-1 py-3 px-4 rounded-2xl bg-sky-600 hover:bg-sky-500 text-white font-display font-bold text-lg border-b-4 border-sky-800 inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Home className="w-5 h-5" />
            Menu Utama
          </button>
        </div>
      </div>
    </div>
  );
};
