import React, { useState } from 'react';
import { ArrowRight, Camera, ChevronDown, ChevronUp, Link2 } from 'lucide-react';
import { CameraPreset, ChainPhraseSlot } from '../types/game';

interface ChainSentenceRibbonProps {
  slots: ChainPhraseSlot[];
  chainCombo: number;
  atmosphereLabel: string;
  cameraPreset: CameraPreset;
  onCameraPresetChange: (preset: CameraPreset) => void;
}

const CAMERA_OPTIONS: { id: CameraPreset; label: string }[] = [
  { id: 'cinematic4d', label: 'Sinematik 4D' },
  { id: 'action', label: 'Aksi Dekat' },
  { id: 'classic', label: 'Klasik' },
];

export const ChainSentenceRibbon: React.FC<ChainSentenceRibbonProps> = ({
  slots,
  chainCombo,
  atmosphereLabel,
  cameraPreset,
  onCameraPresetChange,
}) => {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 z-20 w-[min(940px,95vw)] flex flex-col items-center">
      {/* Collapse/Expand Dock Handle */}
      <button
        type="button"
        onClick={() => setCollapsed((c) => !c)}
        className="pointer-events-auto mb-1 px-3 py-1 rounded-t-xl bg-slate-900/95 border border-b-0 border-slate-700 text-slate-300 hover:text-white text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
      >
        {collapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        <span>{collapsed ? 'Tampilkan Rantai Kalimat & Kamera 4D' : 'Sembunyikan Panel'}</span>
      </button>

      {!collapsed && (
        <div className="pointer-events-auto w-full rounded-2xl bg-slate-950/92 border border-slate-700/90 px-3.5 py-2.5 shadow-xl flex flex-col gap-2">
          {/* Top Line: Connected Phrase Sentence Chain */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm font-bold">
            <span className="inline-flex items-center gap-1 text-cyan-300 mr-1 whitespace-nowrap">
              <Link2 className="w-3.5 h-3.5" />
              Rantai Kalimat:
            </span>

            {slots.map((slot, idx) => {
              const styleClass =
                slot.status === 'completed'
                  ? 'text-emerald-300 font-extrabold'
                  : slot.status === 'active'
                    ? 'text-amber-300 font-extrabold underline decoration-2 decoration-amber-400 underline-offset-4'
                    : slot.status === 'missed'
                      ? 'text-rose-400 line-through opacity-75'
                      : 'text-slate-400';

              return (
                <React.Fragment key={slot.index}>
                  <span className={`whitespace-nowrap ${styleClass}`}>
                    {idx + 1}. {slot.text}
                  </span>
                  {idx < slots.length - 1 && (
                    <ArrowRight
                      className={`w-3.5 h-3.5 shrink-0 ${
                        slot.status === 'completed' ? 'text-emerald-500' : 'text-slate-600'
                      }`}
                    />
                  )}
                </React.Fragment>
              );
            })}
          </div>

          {/* Bottom Line: Atmosphere, Chain Combo & 4D Camera Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-800 text-[11px] sm:text-xs">
            <div className="flex items-center gap-3 text-slate-300 font-bold">
              <span>{atmosphereLabel}</span>
              <span className="text-slate-700" aria-hidden="true">
                ·
              </span>
              <span className={chainCombo >= 2 ? 'text-amber-300 font-extrabold' : 'text-slate-400'}>
                Kombo Rantai:{' '}
                <span className="font-mono tabular-nums">
                  {chainCombo > 0 ? `×${chainCombo}` : '0'}
                </span>
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <Camera className="w-3.5 h-3.5 text-slate-400 mr-0.5 hidden sm:block" />
              <div className="inline-flex items-center gap-1 p-0.5 bg-slate-900 rounded-lg border border-slate-800">
                {CAMERA_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onCameraPresetChange(opt.id)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors whitespace-nowrap cursor-pointer ${
                      cameraPreset === opt.id
                        ? 'bg-sky-500 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
