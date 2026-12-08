import React from 'react';
import { Heart, Keyboard, Pause, Volume2, VolumeX } from 'lucide-react';
import { GameMode, HudSnapshot } from '../types/game';

interface GameHudProps {
  playerName: string;
  mode: GameMode;
  hud: HudSnapshot;
  muted: boolean;
  showVirtualKeyboard: boolean;
  onToggleVirtualKeyboard: () => void;
  onToggleMute: () => void;
  onPause: () => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  playerName,
  mode,
  hud,
  muted,
  showVirtualKeyboard,
  onToggleVirtualKeyboard,
  onToggleMute,
  onPause,
}) => {
  return (
    <header className="bg-slate-950 border-b border-slate-800 px-3 py-2 sm:px-5 sm:py-2.5 flex flex-wrap items-center justify-between gap-2 z-30 shrink-0">
      {/* Left: Player, Lives, Level */}
      <div className="flex items-center gap-3 sm:gap-5 min-w-0">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`w-2.5 h-2.5 rounded-sm shrink-0 ${
              mode === 'sea' ? 'bg-sky-400' : 'bg-indigo-400'
            }`}
            aria-hidden="true"
          />
          <span className="text-white font-extrabold text-sm truncate max-w-[100px] sm:max-w-[150px]">
            {playerName}
          </span>
        </div>

        <div
          className="flex items-center gap-1 text-rose-400"
          aria-label={`Nyawa tersisa ${hud.lives} dari 3`}
          title={`Live Poin: ${hud.lives}/3`}
        >
          {[0, 1, 2].map((idx) => (
            <Heart
              key={idx}
              className={`w-4 h-4 sm:w-5 sm:h-5 transition-opacity ${
                idx < hud.lives ? 'fill-rose-500 text-rose-500' : 'text-slate-700'
              }`}
            />
          ))}
          <span className="ml-1 text-xs font-mono font-bold tabular-nums text-slate-300">
            {hud.lives}/3
          </span>
        </div>

        <div className="bg-amber-400 text-slate-950 px-2.5 py-1 rounded-lg font-display font-bold text-xs sm:text-sm tabular-nums whitespace-nowrap shrink-0">
          Lv. {hud.level}
          <span className="opacity-65 font-sans">/{hud.maxLevel}</span>
        </div>
      </div>

      {/* Center: Story Progress, Target Phrase, Accuracy */}
      <div className="hidden lg:flex items-center gap-5 text-xs font-bold text-slate-300">
        <div className="whitespace-nowrap">
          Cerita:{' '}
          <span className="text-cyan-300 font-mono tabular-nums">{hud.storyStep}/10</span>
        </div>
        <span className="text-slate-700" aria-hidden="true">
          |
        </span>
        <div className="whitespace-nowrap">
          Target:{' '}
          <span className="text-amber-300 font-mono font-bold uppercase tracking-wider">
            {hud.activeWord}
          </span>
        </div>
        <span className="text-slate-700" aria-hidden="true">
          |
        </span>
        <div className="whitespace-nowrap">
          Tepat:{' '}
          <span className="text-emerald-400 font-mono tabular-nums">{hud.accuracy}%</span>
        </div>
      </div>

      {/* Right: Score & Controls */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <div className="text-right pr-1">
          <div className="text-[11px] text-slate-400 font-bold leading-none">Skor</div>
          <div className="text-amber-400 font-mono font-bold text-sm sm:text-base tabular-nums leading-tight">
            {hud.score.toLocaleString('id-ID')}
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleVirtualKeyboard}
          title="Tampilkan atau sembunyikan keyboard layar"
          aria-label="Keyboard layar"
          aria-pressed={showVirtualKeyboard}
          className={`min-w-[40px] min-h-[40px] px-2.5 rounded-xl inline-flex items-center justify-center transition-colors cursor-pointer ${
            showVirtualKeyboard
              ? 'bg-sky-500 text-white'
              : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
          }`}
        >
          <Keyboard className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          title={muted ? 'Aktifkan suara' : 'Matikan suara'}
          aria-label={muted ? 'Aktifkan suara' : 'Matikan suara'}
          className="min-w-[40px] min-h-[40px] px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 inline-flex items-center justify-center transition-colors cursor-pointer"
        >
          {muted ? (
            <VolumeX className="w-4 h-4 sm:w-5 sm:h-5 text-rose-400" />
          ) : (
            <Volume2 className="w-4 h-4 sm:w-5 sm:h-5" />
          )}
        </button>

        <button
          type="button"
          onClick={onPause}
          title="Jeda permainan (Esc)"
          aria-label="Jeda permainan"
          className="min-w-[40px] min-h-[40px] px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm transition-colors cursor-pointer whitespace-nowrap"
        >
          <Pause className="w-4 h-4 fill-current" />
          <span className="hidden sm:inline">Jeda</span>
        </button>
      </div>
    </header>
  );
};
