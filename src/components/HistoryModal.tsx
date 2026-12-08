import React, { useState } from 'react';
import { Download, Trash2, X } from 'lucide-react';
import { HistoryEntry } from '../types/game';
import { exportHistoryToCSV } from '../utils/storage';

interface HistoryModalProps {
  history: HistoryEntry[];
  onClearHistory: () => void;
  onClose: () => void;
}

export const HistoryModal: React.FC<HistoryModalProps> = ({
  history,
  onClearHistory,
  onClose,
}) => {
  const [confirmClear, setConfirmClear] = useState(false);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/80 backdrop-blur-sm">
      <div className="w-full max-w-4xl bg-white rounded-3xl border-2 border-slate-200 shadow-2xl p-5 sm:p-7 flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
          <div>
            <h2 className="text-2xl sm:text-3xl font-display font-bold text-slate-900">
              Riwayat Pemain &amp; Papan Skor
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 font-semibold mt-0.5">
              Catatan perkembangan belajar mengetik seluruh pemain
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={history.length === 0}
              onClick={() => exportHistoryToCSV(history)}
              className="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 disabled:opacity-40 text-emerald-800 font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
            >
              <Download className="w-4 h-4" />
              Unduh CSV
            </button>

            {history.length > 0 && !confirmClear && (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                Hapus
              </button>
            )}

            {confirmClear && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onClearHistory();
                    setConfirmClear(false);
                  }}
                  className="px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs whitespace-nowrap cursor-pointer"
                >
                  Ya, Hapus Semua
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="px-3 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs whitespace-nowrap cursor-pointer"
                >
                  Batal
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup riwayat"
              className="min-w-[40px] min-h-[40px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 inline-flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* History Table */}
        <div className="flex-1 overflow-auto mt-4 rounded-2xl border border-slate-200">
          <table className="w-full text-left border-collapse min-w-[620px]">
            <thead className="bg-slate-100 text-slate-700 text-xs font-extrabold sticky top-0">
              <tr>
                <th className="py-3 px-4">#</th>
                <th className="py-3 px-4">Nama Pemain</th>
                <th className="py-3 px-4">Mode</th>
                <th className="py-3 px-4">Level</th>
                <th className="py-3 px-4">Total Skor</th>
                <th className="py-3 px-4">Ketepatan</th>
                <th className="py-3 px-4">Waktu Bermain</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm font-bold text-slate-700">
              {history.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 px-4 text-center text-slate-400 font-bold">
                    Belum ada riwayat permainan. Ayo mulai petualangan pertamamu!
                  </td>
                </tr>
              ) : (
                history.map((item, index) => (
                  <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-400">
                      {index + 1}
                    </td>
                    <td className="py-3 px-4 font-extrabold text-slate-900">{item.name}</td>
                    <td className="py-3 px-4 text-xs font-bold text-slate-600">
                      {item.mode}
                    </td>
                    <td className="py-3 px-4 font-mono font-bold tabular-nums text-sky-700">
                      Lv. {item.level}
                    </td>
                    <td className="py-3 px-4 font-mono font-bold tabular-nums text-amber-700">
                      {Number(item.score).toLocaleString('id-ID')}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-emerald-700">
                      {item.accuracy}% · {item.kpm || 0} KPM
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold text-slate-500 whitespace-nowrap">
                      {item.date}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
