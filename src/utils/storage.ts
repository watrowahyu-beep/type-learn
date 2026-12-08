import { GameMode, HistoryEntry, PlayerProfile } from '../types/game';
import { MAX_LEVEL } from '../data/gameData';

export const STORAGE_PROFILES_KEY = 'ketik_petualang_profiles_v1';
export const STORAGE_HISTORY_KEY = 'ketik_petualang_history_v1';

export function getProfiles(): Record<string, PlayerProfile> {
  try {
    const raw = localStorage.getItem(STORAGE_PROFILES_KEY);
    return raw ? (JSON.parse(raw) as Record<string, PlayerProfile>) : {};
  } catch {
    return {};
  }
}

export function savePlayerProgress(
  name: string,
  mode: GameMode,
  level: number,
  score: number
): Record<string, PlayerProfile> {
  const profiles = getProfiles();
  const trimmed = name.trim();
  const key = trimmed.toLowerCase();
  if (!key) return profiles;

  const existing: PlayerProfile = profiles[key] || {
    name: trimmed,
    sea: { level: 1, score: 0 },
    space: { level: 1, score: 0 },
  };
  existing.name = trimmed;

  const currentModeProgress = existing[mode] || { level: 1, score: 0 };
  if (level >= currentModeProgress.level || score > currentModeProgress.score) {
    existing[mode] = {
      level: Math.min(Math.max(level, currentModeProgress.level), MAX_LEVEL),
      score: Math.max(score, currentModeProgress.score),
      updatedAt: new Date().toISOString(),
    };
  }

  profiles[key] = existing;
  try {
    localStorage.setItem(STORAGE_PROFILES_KEY, JSON.stringify(profiles));
  } catch {
    // Ignore storage quota errors
  }
  return profiles;
}

export function getHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_HISTORY_KEY);
    return raw ? (JSON.parse(raw) as HistoryEntry[]) : [];
  } catch {
    return [];
  }
}

export function recordSessionHistory(entry: Omit<HistoryEntry, 'id' | 'date'>): HistoryEntry[] {
  try {
    const list = getHistory();
    const newEntry: HistoryEntry = {
      ...entry,
      id: Date.now(),
      date: new Date().toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
    const updated = [newEntry, ...list].slice(0, 100);
    localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(updated));
    return updated;
  } catch {
    return [];
  }
}

export function clearHistoryStorage(): void {
  try {
    localStorage.removeItem(STORAGE_HISTORY_KEY);
  } catch {
    // Ignore errors
  }
}

export function exportHistoryToCSV(list: HistoryEntry[]): void {
  if (list.length === 0) return;

  const header = [
    'No',
    'Nama Pemain',
    'Mode',
    'Level',
    'Skor',
    'Ketepatan (%)',
    'Kecepatan (KPM)',
    'Waktu',
  ];
  const sanitizeCsvCell = (val: string) => `"${val.replace(/"/g, '""')}"`;

  const rows = list.map((it, idx) => [
    idx + 1,
    sanitizeCsvCell(it.name),
    sanitizeCsvCell(it.mode),
    it.level,
    it.score,
    it.accuracy,
    it.kpm || 0,
    sanitizeCsvCell(it.date),
  ]);

  const csvContent = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'riwayat_ketik_petualang.csv';
  a.click();
  URL.revokeObjectURL(url);
}
