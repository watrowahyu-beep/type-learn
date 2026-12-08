import { EnemyTemplate, StoryItem } from '../types/game';

export const MAX_LEVEL = 1000;

export const WORD_BY_LENGTH: Record<number, string[]> = {
  2: ['di', 'ke', 'ya', 'ku', 'mu', 'ia', 'si', 'om', 'es', 'mi'],
  3: [
    'air', 'api', 'ibu', 'tas', 'rak', 'ban', 'bis', 'jam', 'teh', 'jus',
    'mie', 'ubi', 'dua', 'iga', 'gua', 'kue', 'mas', 'pos', 'rel', 'sop',
    'ulu', 'vas', 'wol', 'zat', 'abu', 'ayo', 'bak', 'cat', 'dan', 'gol',
  ],
  4: [
    'ikan', 'laut', 'bola', 'buku', 'meja', 'daun', 'akar', 'awan', 'paus',
    'bumi', 'biru', 'apel', 'roti', 'susu', 'nasi', 'kuda', 'rusa', 'ayam',
    'topi', 'baju', 'dasi', 'kaos', 'jari', 'mata', 'kaki', 'gigi', 'pipi',
    'dahi', 'lagu', 'nada', 'tari', 'seni',
  ],
  5: [
    'kapal', 'layar', 'ombak', 'pasir', 'udang', 'penyu', 'lumba', 'bulan',
    'roket', 'komet', 'orbit', 'surya', 'merah', 'hijau', 'putih', 'hitam',
    'cerah', 'indah', 'rajin', 'hebat', 'ceria', 'rumah', 'taman', 'bunga',
    'pohon', 'hujan', 'angin', 'jeruk', 'nanas', 'melon', 'jambu', 'tomat',
    'bayam', 'gajah', 'singa', 'lebah', 'semut', 'elang', 'cicak', 'katak',
    'bebek', 'angsa',
  ],
  6: [
    'perahu', 'buntal', 'gurita', 'pantai', 'karang', 'planet', 'kuning',
    'senang', 'gambar', 'menari', 'nyanyi', 'renang', 'pisang', 'anggur',
    'wortel', 'jagung', 'kucing', 'burung', 'domba', 'pintar', 'mangga',
    'kerang', 'berani', 'puncak', 'cahaya', 'pemandu',
  ].filter((w) => w.length === 6),
  7: [
    'pelangi', 'bintang', 'samudra', 'nelayan', 'pesawat', 'angkasa',
    'satelit', 'sekolah', 'belajar', 'membaca', 'menulis', 'bermain',
    'sahabat', 'gembira', 'kreatif', 'mandiri', 'mutiara', 'dermaga',
    'kelinci', 'harimau', 'merpati', 'terumbu', 'nahkoda', 'galaksi',
    'berlari', 'bahagia', 'berbagi', 'terbang', 'komodo',
  ].filter((w) => w.length === 7),
  8: [
    'matahari', 'kepiting', 'astronot', 'teleskop', 'meteorit', 'keluarga',
    'disiplin', 'kebaikan', 'menolong', 'belalang', 'kupukupu', 'uburubur',
    'semangat', 'melompat',
  ].filter((w) => w.length === 8),
  9: [
    'petualang', 'kejujuran', 'indonesia', 'orangutan', 'pelabuhan',
    'cakrawala', 'gravitasi', 'bimasakti', 'menemukan', 'bersyukur',
    'persatuan', 'keindahan', 'kebersihan', 'kesehatan', 'kepedulian',
    'nusantara', 'pancasila', 'mercusuar', 'antariksa',
  ].filter((w) => w.length === 9),
  10: [
    'pendidikan', 'lumbalumba', 'tatasurya', 'berprestasi', 'menciptakan',
    'berpetualang', 'persahabatan', 'keberanian', 'ketekunan', 'pengetahuan',
    'menjelajah', 'kebersihan', 'kepedulian',
  ].filter((w) => w.length >= 10),
};

export const TWO_WORDS_POOL: string[] = [
  'paus biru', 'hiu macan', 'laut biru', 'kapal layar', 'perahu kayu',
  'ombak besar', 'pasir putih', 'pulau indah', 'bintang laut', 'kuda laut',
  'terumbu karang', 'nelayan hebat', 'pelangi indah', 'langit cerah',
  'bintang jatuh', 'roket cepat', 'planet mars', 'cincin saturnus',
  'galaksi luas', 'meteor api', 'ufo hijau', 'astronot cilik',
  'anak pintar', 'rajin belajar', 'suka membaca', 'buku cerita',
  'sekolah dasar', 'teman baik', 'hati gembira', 'anak kreatif',
  'harimau sumatra', 'komodo raksasa', 'elang jawa', 'merpati putih',
];

export const STORIES_SEA: StoryItem[] = [
  {
    title: 'Kapal Kecil di Teluk Biru',
    icon: '⛵',
    text: 'Di sebuah teluk yang airnya jernih berkilau, Raka mendayung perahu kayunya dengan penuh semangat. Ia menyapa ikan kecil yang melompat riang di samping perahu. Berkat ketelitian membaca arah angin, Raka berhasil melewati arus pertama dengan selamat.',
  },
  {
    title: 'Sahabat Penyu dan Terumbu Karang',
    icon: '🐢',
    text: 'Saat matahari bersinar hangat di atas lautan, seekor penyu tua muncul ke permukaan untuk berterima kasih kepada nelayan cilik. Karena jarimu lincah mengetik kata demi kata, terumbu karang di dasar laut kini kembali bersih dan indah.',
  },
  {
    title: 'Misteri Mercusuar Pulau Pelangi',
    icon: '🗼',
    text: 'Kabut tipis menyelimuti lautan luas, namun cahaya dari mercusuar Pulau Pelangi tetap bersinar terang memandu perahu. Sang nelayan muda terus berlatih tanpa mengenal lelah menghadapi ombak yang semakin cepat.',
  },
  {
    title: 'Nyanyian Paus Raksasa',
    icon: '🐋',
    text: 'Di tengah samudra biru yang dalam, seekor paus biru raksasa menyanyikan lagu merdu yang menggema hingga ke permukaan air. Paus itu sangat kagum melihat kecepatan dan ketepatanmu menyelesaikan setiap tantangan.',
  },
  {
    title: 'Harta Karun Ilmu di Dasar Laut',
    icon: '💎',
    text: 'Setelah menempuh perjalanan panjang melintasi berbagai pulau, akhirnya perahu bersandar di dermaga keemasan. Petualangan di lautan mengajarkan kita bahwa ketekunan dan fokus adalah kunci utama meraih cita-cita.',
  },
];

export const STORIES_SPACE: StoryItem[] = [
  {
    title: 'Lepas Landas Menuju Bintang',
    icon: '🚀',
    text: 'Mesin roket menyala terang menerangi landasan pacu saat pesawatmu melesat menembus awan menuju luar angkasa. Dari jendela kokpit, Bumi terlihat seperti kelereng biru yang sangat indah dan mempesona.',
  },
  {
    title: 'Menjelajahi Cincin Saturnus',
    icon: '🪐',
    text: 'Pesawat antariksamu kini melintas di dekat planet Saturnus yang memiliki cincin es berkilauan. Ribuan batu angkasa melayang di sekitar jalur penerbangan, namun sinar lasermu bekerja dengan sangat akurat.',
  },
  {
    title: 'Pesan Persahabatan dari UFO',
    icon: '🛸',
    text: 'Di tengah galaksi Bima Sakti yang penuh bintang warna-warni, pesawat alien lucu melintas sambil memancarkan sinyal kata. Kamu berhasil membuktikan bahwa belajar mengetik Bahasa Indonesia itu sangat seru dan menyenangkan.',
  },
  {
    title: 'Stasiun Energi Matahari',
    icon: '☀️',
    text: 'Pesawatmu singgah sebentar di stasiun energi surya untuk mengisi ulang tenaga perisai pelindung. Cahaya bintang di kejauhan memberi semangat baru untuk melaju lebih cepat menembus ruang angkasa.',
  },
  {
    title: 'Kapten Penjelajah Galaksi',
    icon: '👨‍🚀',
    text: 'Peta bintang menunjukkan bahwa kamu telah menempuh jarak jutaan kilometer melintasi berbagai rasi bintang. Ketelitian dan kecepatan mengetikmu kini setara dengan kapten antariksa sejati.',
  },
];

export function getTargetWordLengthRange(level: number): { min: number; max: number } {
  if (level <= 5) return { min: 2, max: 3 };
  if (level <= 15) return { min: 3, max: 4 };
  if (level <= 30) return { min: 4, max: 5 };
  if (level <= 60) return { min: 5, max: 6 };
  if (level <= 100) return { min: 6, max: 7 };
  if (level <= 160) return { min: 7, max: 8 };
  if (level <= 230) return { min: 8, max: 9 };
  if (level <= 300) return { min: 9, max: 11 };
  return { min: 10, max: 16 };
}

export function generateWordForLevel(level: number, existingFirstChars: string[]): string {
  let pool: string[] = [];

  if (level > 300) {
    pool = TWO_WORDS_POOL;
  } else {
    const range = getTargetWordLengthRange(level);
    for (let len = range.min; len <= range.max; len++) {
      if (WORD_BY_LENGTH[len]) {
        pool = pool.concat(WORD_BY_LENGTH[len]);
      }
    }
    const bonusLen = Math.min(10, range.max + 1);
    if (WORD_BY_LENGTH[bonusLen] && Math.random() < 0.35) {
      pool = pool.concat(WORD_BY_LENGTH[bonusLen]);
    }
  }

  if (pool.length === 0) {
    pool = WORD_BY_LENGTH[4];
  }

  const available = pool.filter((w) => !existingFirstChars.includes(w[0].toLowerCase()));
  const source = available.length > 0 ? available : pool;
  const chosen = source[Math.floor(Math.random() * source.length)];
  return chosen.toLowerCase();
}

export function getLevelConfig(level: number): { enemiesCount: number; spawnInterval: number } {
  let enemiesCount = 3;
  if (level <= 8) enemiesCount = 3;
  else if (level <= 25) enemiesCount = 4;
  else if (level <= 80) enemiesCount = 5;
  else if (level <= 250) enemiesCount = 6;
  else enemiesCount = 7;

  const spawnInterval = Math.max(1.45, 3.1 - Math.min(level, 600) * 0.0028);
  return { enemiesCount, spawnInterval };
}

export function getSeaCreatureByWordLength(wordLen: number): EnemyTemplate {
  if (wordLen <= 3) {
    return { type: 'minnow', label: 'Ikan Teri', color: '#38bdf8', accent: '#bae6fd', radius: 26 };
  }
  if (wordLen === 4) {
    return { type: 'clownfish', label: 'Ikan Badut', color: '#fb923c', accent: '#ffffff', radius: 32 };
  }
  if (wordLen === 5) {
    return { type: 'puffer', label: 'Ikan Buntal', color: '#facc15', accent: '#fef08a', radius: 38 };
  }
  if (wordLen === 6) {
    return { type: 'turtle', label: 'Penyu Laut', color: '#34d399', accent: '#a7f3d0', radius: 44 };
  }
  if (wordLen <= 8) {
    return { type: 'octopus', label: 'Gurita Besar', color: '#c084fc', accent: '#f3e8ff', radius: 51 };
  }
  if (wordLen <= 10) {
    return { type: 'shark', label: 'Hiu Macan', color: '#60a5fa', accent: '#dbeafe', radius: 58 };
  }
  return { type: 'whale', label: 'Paus Raksasa', color: '#2563eb', accent: '#93c5fd', radius: 66 };
}

export function getSpaceEnemyByWordLength(wordLen: number): EnemyTemplate {
  const scaleBonus = Math.min(28, wordLen * 2.4);
  if (wordLen <= 4) {
    return { type: 'meteor', label: 'Meteor Api', color: '#f97316', accent: '#fde047', radius: 28 + scaleBonus };
  }
  if (wordLen <= 7) {
    return { type: 'ufo_green', label: 'UFO Hijau', color: '#4ade80', accent: '#bbf7d0', radius: 32 + scaleBonus };
  }
  return { type: 'ufo_purple', label: 'UFO Induk', color: '#a855f7', accent: '#e9d5ff', radius: 36 + scaleBonus };
}
