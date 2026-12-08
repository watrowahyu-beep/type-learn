import React from 'react';
import { Check, Play, RotateCcw, Trophy } from 'lucide-react';
import { GameMode, PlayerProfile } from '../types/game';

interface MenuScreenProps {
  playerName: string;
  onPlayerNameChange: (name: string) => void;
  profiles: Record<string, PlayerProfile>;
  mode: GameMode;
  onSelectMode: (mode: GameMode) => void;
  onStartGame: (continueSaved: boolean) => void;
  onOpenHistory: () => void;
}

function BoatEmblem() {
  return (
    <svg
      viewBox="0 0 80 80"
      className="w-16 h-16 shrink-0 animate-float"
      aria-hidden="true"
    >
      <circle cx="40" cy="40" r="36" fill="rgba(255,255,255,0.16)" />
      <rect x="37" y="14" width="4" height="34" rx="2" fill="#78350f" />
      <path d="M41 16 Q61 30 41 44 Z" fill="#fef3c7" stroke="#f59e0b" strokeWidth="2" />
      <path d="M18 46 L62 46 L54 60 L26 60 Z" fill="#b45309" stroke="#78350f" strokeWidth="2" />
      <rect x="19" y="46" width="42" height="4" fill="#f59e0b" />
      <path
        d="M12 62 Q22 57 32 62 T52 62 T68 62"
        fill="none"
        stroke="#bae6fd"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function RocketEmblem() {
  return (
    <svg
      viewBox="0 0 80 80"
      className="w-16 h-16 shrink-0 animate-float"
      aria-hidden="true"
    >
      <circle cx="40" cy="40" r="36" fill="rgba(255,255,255,0.12)" />
      <circle cx="20" cy="22" r="2.2" fill="#fde047" />
      <circle cx="62" cy="24" r="1.8" fill="#7dd3fc" />
      <circle cx="58" cy="58" r="2" fill="#f0abfc" />
      <path d="M22 48 L12 56 L26 54 Z" fill="#f97316" />
      <path d="M30 28 L20 22 L28 38 Z" fill="#ef4444" />
      <path d="M44 50 L50 60 L36 52 Z" fill="#ef4444" />
      <ellipse
        cx="41"
        cy="39"
        rx="20"
        ry="11"
        transform="rotate(-38 41 39)"
        fill="#f8fafc"
        stroke="#38bdf8"
        strokeWidth="2.5"
      />
      <circle cx="46" cy="34" r="5" fill="#38bdf8" />
    </svg>
  );
}

export const MenuScreen: React.FC<MenuScreenProps> = ({
  playerName,
  onPlayerNameChange,
  profiles,
  mode,
  onSelectMode,
  onStartGame,
  onOpenHistory,
}) => {
  const profileList = Object.values(profiles);
  const trimmedName = playerName.trim();
  const matchedProfile = trimmedName ? profiles[trimmedName.toLowerCase()] : undefined;
  const savedModeData = matchedProfile ? matchedProfile[mode] : undefined;
  const canContinue = Boolean(savedModeData && savedModeData.level > 1);

  const bgClass =
    mode === 'sea'
      ? 'from-sky-500 via-cyan-400 to-sky-100'
      : 'from-slate-950 via-indigo-950 to-slate-900';

  return (
    <div
      className={`min-h-screen w-full flex items-center justify-center p-4 sm:p-8 bg-gradient-to-b ${bgClass} transition-colors duration-300`}
    >
      <div className="w-full max-w-4xl bg-white rounded-3xl shadow-2xl border-2 border-slate-200/80 p-6 sm:p-10">
        {/* Header */}
        <header className="text-center mb-8">
          <p className="text-xs sm:text-sm font-extrabold tracking-wide text-sky-700 mb-2">
            Edisi 4D Interaktif
            <span className="mx-2 text-slate-300" aria-hidden="true">
              ·
            </span>
            Rantai 2 Kata Terhubung
            <span className="mx-2 text-slate-300" aria-hidden="true">
              ·
            </span>
            Level 1 – 1.000
          </p>
          <h1 className="text-4xl sm:text-5xl font-display font-bold text-slate-900 tracking-tight text-balance">
            Ketik Petualang 4D
          </h1>
          <p className="text-slate-600 font-semibold text-sm sm:text-base mt-2 max-w-xl mx-auto">
            Mulai dari 2 kata sederhana yang saling terhubung menjadi kalimat petualangan di dunia 4D, lalu pecahkan cerita tiap 10 level.
          </p>
        </header>

        {/* Player Profile Section */}
        <section className="pb-7 mb-7 border-b border-slate-200">
          <div className="flex flex-col sm:flex-row gap-4 items-stretch sm:items-end">
            <div className="flex-1">
              <label
                htmlFor="playerNameInput"
                className="block text-sm font-bold text-slate-700 mb-1.5"
              >
                Nama Petualang Cilik
              </label>
              <input
                id="playerNameInput"
                type="text"
                maxLength={20}
                value={playerName}
                onChange={(e) => onPlayerNameChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    onStartGame(canContinue);
                  }
                }}
                placeholder="Ketik namamu di sini..."
                className="w-full px-4 py-3 rounded-xl border-2 border-slate-300 focus:border-sky-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/30 text-base sm:text-lg font-extrabold text-slate-900 bg-slate-50/70 transition-colors"
              />
            </div>

            {profileList.length > 0 && (
              <div className="sm:w-60">
                <label
                  htmlFor="savedProfilesSelect"
                  className="block text-sm font-bold text-slate-700 mb-1.5"
                >
                  Profil Tersimpan
                </label>
                <select
                  id="savedProfilesSelect"
                  value={matchedProfile ? matchedProfile.name : ''}
                  onChange={(e) => {
                    if (e.target.value) {
                      onPlayerNameChange(e.target.value);
                    }
                  }}
                  className="w-full px-3.5 py-3.5 rounded-xl border-2 border-slate-300 focus:border-sky-500 focus:outline-none bg-white font-bold text-slate-800 text-sm"
                >
                  <option value="">Pilih pemain tersimpan</option>
                  {profileList.map((prof) => (
                    <option key={prof.name} value={prof.name}>
                      {prof.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {canContinue && matchedProfile && savedModeData && (
            <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div className="text-sm font-bold text-emerald-800">
                Progres tersimpan:{' '}
                <span className="font-extrabold">
                  {matchedProfile.name} ({mode === 'sea' ? 'Nelayan' : 'Angkasa'})
                </span>
                <span className="mx-2 text-emerald-400" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono tabular-nums">
                  Level {savedModeData.level} (Skor {savedModeData.score.toLocaleString('id-ID')})
                </span>
              </div>
              <button
                type="button"
                onClick={() => onStartGame(true)}
                className="btn-3d inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-sm shadow border-b-4 border-emerald-800 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Lanjutkan Level {savedModeData.level}
              </button>
            </div>
          )}
        </section>

        {/* World Mode Selector */}
        <section className="mb-8">
          <h2 className="font-display font-bold text-lg sm:text-xl text-slate-800 mb-3">
            Pilih Dunia Petualangan
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Mode 1: Sea */}
            <button
              type="button"
              onClick={() => onSelectMode('sea')}
              aria-pressed={mode === 'sea'}
              className={`text-left cursor-pointer rounded-2xl p-5 border-4 transition-all duration-150 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-400/60 ${
                mode === 'sea'
                  ? 'border-amber-400 bg-gradient-to-br from-sky-600 to-blue-800 text-white shadow-lg scale-[1.01]'
                  : 'border-transparent bg-gradient-to-br from-sky-600/80 to-blue-800/80 text-white/90 hover:opacity-100 hover:scale-[1.01]'
              }`}
            >
              <div className="flex items-center justify-between mb-3 text-xs font-extrabold tracking-wide">
                <span className="text-amber-200">Mode 1 · Samudra</span>
                {mode === 'sea' && (
                  <span className="inline-flex items-center gap-1 text-white">
                    <Check className="w-4 h-4" />
                    Dipilih
                  </span>
                )}
              </div>
              <div className="flex items-center gap-4">
                <BoatEmblem />
                <div>
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-white">
                    Petualangan Nelayan
                  </h3>
                  <p className="text-sky-100 text-xs sm:text-sm font-semibold mt-1 leading-relaxed">
                    Naiki perahu dengan senjata Harpoon melawan ikan, gurita, hiu & paus di dalam laut.
                  </p>
                </div>
              </div>
            </button>

            {/* Mode 2: Space */}
            <button
              type="button"
              onClick={() => onSelectMode('space')}
              aria-pressed={mode === 'space'}
              className={`text-left cursor-pointer rounded-2xl p-5 border-4 transition-all duration-150 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-400/60 ${
                mode === 'space'
                  ? 'border-amber-400 bg-gradient-to-br from-indigo-800 via-purple-900 to-slate-950 text-white shadow-lg scale-[1.01]'
                  : 'border-transparent bg-gradient-to-br from-indigo-800/80 via-purple-900/80 to-slate-950/85 text-white/90 hover:opacity-100 hover:scale-[1.01]'
              }`}
            >
              <div className="flex items-center justify-between mb-3 text-xs font-extrabold tracking-wide">
                <span className="text-fuchsia-200">Mode 2 · Galaksi</span>
                {mode === 'space' && (
                  <span className="inline-flex items-center gap-1 text-white">
                    <Check className="w-4 h-4" />
                    Dipilih
                  </span>
                )}
              </div>
              <div className="flex items-center gap-4">
                <RocketEmblem />
                <div>
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-white">
                    Penjelajah Angkasa
                  </h3>
                  <p className="text-indigo-100 text-xs sm:text-sm font-semibold mt-1 leading-relaxed">
                    Kemudikan pesawat luar angkasa dengan laser melawan meteor & pesawat alien UFO.
                  </p>
                </div>
              </div>
            </button>
          </div>
        </section>

        {/* Primary Actions */}
        <div className="flex flex-col sm:flex-row gap-3 justify-center items-center">
          <button
            type="button"
            onClick={() => onStartGame(false)}
            className="btn-3d w-full sm:w-auto flex-1 max-w-xs py-3.5 px-7 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-xl shadow-md border-b-4 border-amber-600 inline-flex items-center justify-center gap-2.5 whitespace-nowrap cursor-pointer"
          >
            <Play className="w-5 h-5 fill-current" />
            Mulai Level 1
          </button>

          <button
            type="button"
            onClick={onOpenHistory}
            className="btn-3d w-full sm:w-auto py-3.5 px-6 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-display font-bold text-lg border-b-4 border-slate-300 inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Trophy className="w-5 h-5 text-amber-600" />
            Riwayat & Skor
          </button>
        </div>

        <p className="mt-6 text-center text-xs text-slate-500 font-semibold">
          Mendukung keyboard laptop/Chromebook serta keyboard layar sentuh untuk HP & tablet.
        </p>
      </div>
    </div>
  );
};
