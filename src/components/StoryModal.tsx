import React, { useRef } from 'react';
import { Clock, Keyboard, RotateCcw } from 'lucide-react';
import { StoryChallengeState } from '../types/game';
import { MAX_LEVEL } from '../data/gameData';

interface StoryModalProps {
  challenge: StoryChallengeState;
  score: number;
  onCharInput: (char: string) => void;
  onRetry: () => void;
}

export const StoryModal: React.FC<StoryModalProps> = ({
  challenge,
  score,
  onCharInput,
  onRetry,
}) => {
  const hiddenInputRef = useRef<HTMLInputElement | null>(null);

  const sec = Math.max(0, challenge.timeLeftSec);
  const mins = String(Math.floor(sec / 60)).padStart(2, '0');
  const secs = String(sec % 60).padStart(2, '0');

  const typed = challenge.targetText.slice(0, challenge.typedIndex);
  const current = challenge.targetText[challenge.typedIndex] || '';
  const remain = challenge.targetText.slice(challenge.typedIndex + 1);
  const pct =
    challenge.targetText.length > 0
      ? Math.round((challenge.typedIndex / challenge.targetText.length) * 100)
      : 0;

  const nextLevel = Math.min(challenge.completedLevel + 1, MAX_LEVEL);

  const focusMobileInput = () => {
    if (hiddenInputRef.current) {
      hiddenInputRef.current.value = '';
      hiddenInputRef.current.focus();
    }
  };

  const feedbackColor =
    challenge.feedbackTone === 'error'
      ? 'text-rose-600'
      : challenge.feedbackTone === 'success'
        ? 'text-emerald-700'
        : 'text-slate-600';

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-6 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
      <div className="w-full max-w-2xl bg-white rounded-3xl border-4 border-amber-400 shadow-2xl p-5 sm:p-7 relative my-auto">
        {/* Top Metadata & Timer Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-slate-200">
          <div className="text-xs sm:text-sm font-extrabold text-amber-800">
            Tantangan Cerita Level {challenge.completedLevel}
          </div>

          <div className="flex items-center gap-3">
            <div className="text-xs sm:text-sm font-bold text-slate-600">
              Skor:{' '}
              <span className="font-mono font-bold tabular-nums text-slate-900">
                {score.toLocaleString('id-ID')}
              </span>
            </div>

            <div
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl font-mono font-bold text-xs sm:text-sm tabular-nums ${
                sec <= 30 ? 'bg-rose-600 text-white' : 'bg-slate-900 text-amber-300'
              }`}
            >
              <Clock className="w-4 h-4" />
              {mins}:{secs}
            </div>
          </div>
        </div>

        {/* Title & Instructions */}
        <div className="text-center mb-4">
          <h2 className="text-xl sm:text-2xl font-display font-bold text-slate-900 text-balance">
            {challenge.story.title}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 font-bold mt-1">
            Ketik ulang seluruh paragraf di bawah ini untuk lanjut ke Level{' '}
            <span className="text-emerald-700 font-extrabold">{nextLevel}</span>.
          </p>
          <p className="text-xs text-rose-600 font-bold mt-0.5">
            Setiap huruf yang salah mengurangi 15 poin skor.
          </p>
        </div>

        {/* Interactive Paragraph Box */}
        <div
          onClick={focusMobileInput}
          className={`rounded-2xl p-4 sm:p-5 border-2 shadow-inner mb-4 text-left leading-relaxed sm:leading-loose text-base sm:text-lg font-bold tracking-wide select-none transition-colors cursor-text ${
            challenge.flashError
              ? 'border-rose-500 bg-rose-50'
              : 'border-sky-300 bg-slate-50/70'
          }`}
        >
          <span className="text-emerald-700 bg-emerald-100/80 rounded">{typed}</span>
          {current && (
            <span className="bg-amber-300 text-slate-950 px-0.5 rounded underline decoration-2 decoration-rose-500">
              {current === ' ' ? '␣' : current}
            </span>
          )}
          <span className="text-slate-700">{remain}</span>
        </div>

        {/* Progress Bar */}
        <div className="flex items-center gap-3 mb-4">
          <div className="flex-1 h-2.5 bg-slate-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-500 transition-all duration-150"
              style={{ width: `${pct}%` }}
            />
          </div>
          <span className="text-xs font-mono font-bold tabular-nums text-slate-600 w-10 text-right">
            {pct}%
          </span>
        </div>

        {/* Footer Controls & Status */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={focusMobileInput}
            className="px-3.5 py-2 rounded-xl bg-sky-100 hover:bg-sky-200 text-sky-900 font-bold text-xs inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Keyboard className="w-4 h-4" />
            Keyboard HP
          </button>

          <div className={`text-xs sm:text-sm font-extrabold ${feedbackColor}`}>
            {challenge.feedbackText}
          </div>

          {challenge.timedOut && (
            <button
              type="button"
              onClick={onRetry}
              className="btn-3d px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs inline-flex items-center gap-1.5 shadow border-b-2 border-rose-800 whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Ulangi Tantangan
            </button>
          )}
        </div>

        {/* Hidden input for mobile OS keyboard */}
        <input
          ref={hiddenInputRef}
          type="text"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          aria-label="Input pengetikan cerita"
          onChange={(e) => {
            const val = e.target.value;
            if (val && val.length > 0) {
              const lastChar = val[val.length - 1];
              onCharInput(lastChar);
              e.target.value = '';
            }
          }}
          className="opacity-0 w-1 h-1 absolute -z-10 pointer-events-none"
        />
      </div>
    </div>
  );
};
