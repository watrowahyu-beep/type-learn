import React from 'react';
import { FloatingScoreBadge, ProjectedEnemyLabel } from '../types/game';

interface WordOverlay4DProps {
  labels: ProjectedEnemyLabel[];
  floatingScores: FloatingScoreBadge[];
}

export const WordOverlay4D: React.FC<WordOverlay4DProps> = ({
  labels,
  floatingScores,
}) => {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden z-10">
      {labels.map((item) => {
        if (!item.visible) return null;

        const displayChars = item.word.toUpperCase().split('');
        const borderClass = item.isDanger
          ? 'border-rose-400 bg-rose-950/95'
          : item.isTargeted
            ? 'border-amber-400 bg-slate-950/95 shadow-lg shadow-amber-500/20'
            : item.isNextInChain
              ? 'border-cyan-400 bg-slate-950/92'
              : 'border-slate-500/80 bg-slate-950/88';

        return (
          <div
            key={item.id}
            style={{
              transform: `translate3d(${item.screenX + item.shakeOffset}px, ${item.screenY}px, 0) translate(-50%, -100%) scale(${item.scale})`,
              zIndex: item.isTargeted ? 30 : item.isNextInChain ? 20 : 10,
            }}
            className="absolute top-0 left-0 will-change-transform"
          >
            <div
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border-2 transition-colors ${borderClass}`}
            >
              {/* Sequence index number showing connected chain order */}
              <span
                className={`text-[11px] font-mono font-bold tabular-nums px-1.5 py-0.5 rounded-md ${
                  item.isTargeted
                    ? 'bg-amber-400 text-slate-950'
                    : item.isNextInChain
                      ? 'bg-cyan-400 text-slate-950'
                      : 'bg-slate-800 text-slate-300'
                }`}
              >
                {item.chainIndex + 1}
              </span>

              {/* Two-word phrase with per-letter typing state */}
              <span className="font-sans font-extrabold text-base sm:text-lg tracking-wider whitespace-nowrap">
                {displayChars.map((ch, idx) => {
                  const isTyped = idx < item.typedIndex;
                  const isCurrent = idx === item.typedIndex && (item.isTargeted || item.isNextInChain);
                  const isSpace = ch === ' ';

                  if (isSpace) {
                    return (
                      <span
                        key={idx}
                        className={`inline-block mx-0.5 px-1 rounded text-xs align-middle font-mono ${
                          isTyped
                            ? 'text-emerald-400 opacity-50'
                            : isCurrent
                              ? 'bg-amber-400 text-slate-950 font-bold'
                              : 'text-slate-400 bg-slate-800/90'
                        }`}
                      >
                        ␣
                      </span>
                    );
                  }

                  return (
                    <span
                      key={idx}
                      className={
                        isTyped
                          ? 'text-emerald-400'
                          : isCurrent
                            ? 'text-amber-300 underline decoration-2 decoration-amber-400 underline-offset-4'
                            : 'text-white'
                      }
                    >
                      {ch}
                    </span>
                  );
                })}
              </span>
            </div>
          </div>
        );
      })}

      {/* Floating 3D-projected score popups */}
      {floatingScores.map((fs) => (
        <div
          key={fs.id}
          style={{
            transform: `translate3d(${fs.screenX}px, ${fs.screenY}px, 0) translate(-50%, -50%)`,
            opacity: fs.opacity,
          }}
          className="absolute top-0 left-0 z-40 text-center will-change-transform"
        >
          <div
            className="font-display font-bold text-xl sm:text-2xl drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] whitespace-nowrap"
            style={{ color: fs.color }}
          >
            {fs.text}
          </div>
          {fs.subtext && (
            <div className="text-[11px] font-extrabold text-cyan-200 bg-slate-950/90 px-2 py-0.5 rounded-md mt-0.5 whitespace-nowrap">
              {fs.subtext}
            </div>
          )}
        </div>
      ))}
    </div>
  );
};
