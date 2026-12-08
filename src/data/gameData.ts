import { EnemyTemplate, GameMode, StoryItem } from '../types/game';

export const MAX_LEVEL = 1000;

/**
 * Curated connected Indonesian 2-word phrase chains by tier.
 * Every phrase in a chain connects grammatically and narratively to the next,
 * forming a full story sentence when completed across a level!
 */
const SEA_CHAINS_TIER_1: string[][] = [
  ['ikan mas', 'berenang cepat', 'di laut', 'yang biru'],
  ['perahu kayu', 'maju pelan', 'lewat ombak', 'ke pulau'],
  ['penyu lucu', 'cari makan', 'dekat karang', 'sangat indah'],
  ['paus biru', 'lompat tinggi', 'atas air', 'sangat seru'],
  ['anak hebat', 'naik kapal', 'lihat ikan', 'warna cerah'],
  ['kapal kecil', 'buka layar', 'ikut angin', 'ke pantai'],
  ['udang merah', 'jalan pelan', 'di pasir', 'yang halus'],
  ['awan putih', 'gerak pelan', 'atas laut', 'yang luas'],
  ['ikan hiu', 'putar balik', 'dekat batu', 'sangat cepat'],
  ['bintang laut', 'diam tenang', 'di dasar', 'air jernih'],
];

const SPACE_CHAINS_TIER_1: string[][] = [
  ['roket baru', 'terbang jauh', 'lewat bulan', 'ke bintang'],
  ['kapal cepat', 'melaju lurus', 'dekat planet', 'sangat terang'],
  ['ufo hijau', 'putar pelan', 'atas awan', 'di langit'],
  ['pilot cilik', 'buka peta', 'cari jalan', 'ke galaksi'],
  ['meteor api', 'jatuh cepat', 'dari langit', 'ke ruang'],
  ['bulan sabit', 'sinar cerah', 'di malam', 'yang gelap'],
  ['bumi biru', 'indah sekali', 'dari jauh', 'di angkasa'],
  ['sinar laser', 'tembak tepat', 'batu besar', 'di depan'],
  ['komet es', 'ekor panjang', 'lewat cepat', 'dekat mars'],
  ['bintang jatuh', 'kelip terang', 'ajak kita', 'main seru'],
];

const SEA_CHAINS_TIER_2: string[][] = [
  ['nelayan cilik', 'angkat jaring', 'lihat gurita', 'dekat dermaga', 'penuh tawa'],
  ['perahu layar', 'membelah ombak', 'menuju pulau', 'pasir putih', 'sangat cerah'],
  ['lumba pintar', 'melompat tinggi', 'menyapa teman', 'di teluk', 'yang tenang'],
  ['penyu hijau', 'berenang santai', 'melewati karang', 'mencari rumput', 'di dasar'],
  ['ikan badut', 'bermain riang', 'dekat anemon', 'sangat aman', 'dan nyaman'],
  ['kapten kapal', 'pegang kemudi', 'lihat kompas', 'ikuti angin', 'menuju utara'],
  ['ikan buntal', 'gembung lucu', 'hindari karang', 'berenang pelan', 'bersama teman'],
  ['paus raksasa', 'nyanyi merdu', 'di samudra', 'air dalam', 'penuh damai'],
];

const SPACE_CHAINS_TIER_2: string[][] = [
  ['pesawat keren', 'nyalakan mesin', 'melintasi orbit', 'menuju saturnus', 'penuh cahaya'],
  ['astronot muda', 'pakai helm', 'keluar kapsul', 'melayang bebas', 'tanpa bobot'],
  ['satelit pintar', 'kirim sinyal', 'ke bumi', 'lewat radar', 'sangat cepat'],
  ['ufo ungu', 'bawa pesan', 'salam damai', 'dari galaksi', 'yang jauh'],
  ['roket perak', 'menembus awan', 'lewati bulan', 'dekati mars', 'warna merah'],
  ['teleskop besar', 'amati bintang', 'lihat komet', 'ekor menyala', 'sangat indah'],
  ['stasiun ruang', 'isi tenaga', 'dari surya', 'siap jelajah', 'lebih jauh'],
  ['planet cincin', 'berputar anggun', 'dikelilingi es', 'berkilau terang', 'di angkasa'],
];

const SEA_CHAINS_TIER_3: string[][] = [
  ['nahkoda berani', 'arahkan perahu', 'menembus kabut', 'lihat mercusuar', 'pulau pelangi', 'sangat megah'],
  ['terumbu karang', 'rumah ikan', 'harus dijaga', 'agar lautan', 'tetap bersih', 'dan lestari'],
  ['hiu macan', 'berenang gesit', 'melintasi arus', 'samudra dalam', 'penuh misteri', 'yang menakjubkan'],
  ['kapal ekspedisi', 'bawa peta', 'mencari mutiara', 'di palung', 'laut biru', 'penuh berkah'],
  ['rombongan penyu', 'bermigrasi jauh', 'mengikuti arus', 'hangat nusantara', 'menuju pantai', 'tempat bertelur'],
];

const SPACE_CHAINS_TIER_3: string[][] = [
  ['armada bintang', 'nyalakan perisai', 'menghindari badai', 'meteorit api', 'menuju portal', 'galaksi baru'],
  ['penjelajah antariksa', 'merekam cahaya', 'aurora kosmik', 'dekat jupiter', 'planet raksasa', 'tata surya'],
  ['komandan roket', 'menghitung gravitasi', 'mengatur lintasan', 'melompati ruang', 'dengan kecepatan', 'cahaya bintang'],
  ['pesawat penjelajah', 'menemukan planet', 'berlapis kristal', 'memantulkan sinar', 'matahari kembar', 'sangat memesona'],
  ['kru astronot', 'bekerja sama', 'memperbaiki panel', 'energi surya', 'demi misi', 'penjelajahan galaksi'],
];

// Combinatorial connected phrase building blocks for infinite variety up to Level 1,000
const SEA_GRAMMAR = {
  subjects: [
    'perahu nelayan', 'kapal ekspedisi', 'penyu hijau', 'paus raksasa',
    'lumba pintar', 'kapten cilik', 'ikan badut', 'gurita lincah',
    'hiu macan', 'regu penyelam',
  ],
  verbs: [
    'melaju cepat', 'berenang gesit', 'membelah ombak', 'menyusuri arus',
    'mengikuti angin', 'menyelam dalam', 'melompat tinggi', 'menjaga lautan',
  ],
  middles: [
    'melewati karang', 'menghindari pusaran', 'menyapa sahabat', 'menembus kabut',
    'membawa peta', 'mengamati kompas', 'menemukan mutiara', 'mengikuti cahaya',
  ],
  places: [
    'di teluk biru', 'dekat pulau pelangi', 'menuju samudra luas', 'di laut nusantara',
    'dekat mercusuar tua', 'di dasar jernih', 'menuju dermaga emas', 'di selat tenang',
  ],
  closers: [
    'dengan semangat', 'penuh keberanian', 'sangat memukau', 'tanpa menyerah',
    'dengan teliti', 'sangat gembira', 'penuh sukacita', 'hingga berhasil',
  ],
  bonuses: [
    'dan penuh prestasi', 'untuk masa depan', 'sepanjang perjalanan', 'bersama teman baik',
    'meraih cita mulia', 'dengan hati ceria',
  ],
};

const SPACE_GRAMMAR = {
  subjects: [
    'roket bintang', 'pesawat antariksa', 'astronot berani', 'kapten galaksi',
    'satelit pintar', 'armada cahaya', 'komet berkilau', 'ufo sahabat',
    'penjelajah kosmik', 'kru ekspedisi',
  ],
  verbs: [
    'melesat cepat', 'terbang tinggi', 'mengaktifkan turbo', 'melintasi orbit',
    'menembus nebula', 'mengukur gravitasi', 'menghindari meteor', 'memancarkan sinyal',
  ],
  middles: [
    'melewati cincin es', 'mendekati bulan', 'mengamati rasi', 'menjaga perisai',
    'membaca radar', 'mengisi energi', 'membuka gerbang', 'menyalakan laser',
  ],
  places: [
    'di galaksi bimasakti', 'dekat planet saturnus', 'menuju bintang terang', 'di tata surya',
    'dekat stasiun surya', 'menuju planet mars', 'di ruang angkasa', 'dekat aurora kosmik',
  ],
  closers: [
    'dengan akurat', 'penuh ketekunan', 'sangat cepat', 'tanpa rasa takut',
    'dengan fokus tinggi', 'sangat luar biasa', 'penuh kegembiraan', 'hingga tujuan',
  ],
  bonuses: [
    'menuju dimensi baru', 'sebagai juara sejati', 'bersama seluruh kru', 'melampaui batas bintang',
    'membawa kabar gembira', 'dengan skor gemilang',
  ],
};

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

export function getLevelConfig(level: number): {
  enemiesCount: number;
  spawnInterval: number;
  travelDurationSec: number;
} {
  let enemiesCount = 4;
  if (level <= 10) enemiesCount = 4;
  else if (level <= 35) enemiesCount = 5;
  else enemiesCount = 6;

  const levelOffset = Math.max(0, level - 1);
  // Durasi tempuh awal 20 detik (mulai muncul hingga menabrak pemain), berkurang 0,01 detik tiap level
  const travelDurationSec = Math.max(4.0, Number((20.0 - levelOffset * 0.01).toFixed(2)));
  // Jeda kemunculan hewan/musuh 1-2 dst mulai 5 detik, berkurang 0,01 detik tiap level
  const spawnInterval = Math.max(0.8, Number((5.0 - levelOffset * 0.01).toFixed(2)));

  return { enemiesCount, spawnInterval, travelDurationSec };
}

/**
 * Generates an ordered array of connected 2-word (or 2-3 word at high levels) phrases
 * that link sequentially into one coherent Indonesian adventure sentence for the level!
 */
export function generateConnectedLevelChain(
  mode: GameMode,
  level: number,
  targetCount: number
): string[] {
  const pickFrom = (arr: string[], seed: number) => arr[seed % arr.length];

  if (level <= 10) {
    const bank = mode === 'sea' ? SEA_CHAINS_TIER_1 : SPACE_CHAINS_TIER_1;
    const chosen = bank[(level - 1) % bank.length];
    return chosen.slice(0, targetCount);
  }

  if (level <= 35) {
    const bank = mode === 'sea' ? SEA_CHAINS_TIER_2 : SPACE_CHAINS_TIER_2;
    const chosen = bank[(level - 11) % bank.length];
    return chosen.slice(0, targetCount);
  }

  if (level <= 65) {
    const bank = mode === 'sea' ? SEA_CHAINS_TIER_3 : SPACE_CHAINS_TIER_3;
    const chosen = bank[(level - 36) % bank.length];
    return chosen.slice(0, targetCount);
  }

  // Procedural connected sentence builder for Levels 66 – 1.000
  const grammar = mode === 'sea' ? SEA_GRAMMAR : SPACE_GRAMMAR;
  const s = level * 7 + Math.floor(Math.random() * 11);
  const fullSentence: string[] = [
    pickFrom(grammar.subjects, s),
    pickFrom(grammar.verbs, s * 3 + 1),
    pickFrom(grammar.middles, s * 5 + 2),
    pickFrom(grammar.places, s * 7 + 3),
    pickFrom(grammar.closers, s * 11 + 4),
    pickFrom(grammar.bonuses, s * 13 + 5),
  ];

  return fullSentence.slice(0, targetCount);
}

export function getAtmosphereInfo(mode: GameMode, level: number): {
  label: string;
  phaseIndex: number;
} {
  const phaseIndex = Math.floor((level - 1) / 3) % 3;
  if (mode === 'sea') {
    if (phaseIndex === 0) return { label: 'Laguna Cerah 4D', phaseIndex: 0 };
    if (phaseIndex === 1) return { label: 'Senja Emas 4D', phaseIndex: 1 };
    return { label: 'Bioluminesensi 4D', phaseIndex: 2 };
  }
  if (phaseIndex === 0) return { label: 'Nebula Biru 4D', phaseIndex: 0 };
  if (phaseIndex === 1) return { label: 'Aurora Kosmik 4D', phaseIndex: 1 };
  return { label: 'Hiper-Warp 4D', phaseIndex: 2 };
}

export function getSeaCreatureByWordLength(wordLen: number): EnemyTemplate {
  if (wordLen <= 8) {
    return {
      type: 'minnow',
      label: 'Ikan Teri',
      color: '#38bdf8',
      accent: '#bae6fd',
      radius: 0.95,
      scale3D: 0.88,
    };
  }
  if (wordLen <= 10) {
    return {
      type: 'clownfish',
      label: 'Ikan Badut',
      color: '#fb923c',
      accent: '#ffffff',
      radius: 1.05,
      scale3D: 0.96,
    };
  }
  if (wordLen <= 11) {
    return {
      type: 'puffer',
      label: 'Ikan Buntal',
      color: '#facc15',
      accent: '#fef08a',
      radius: 1.15,
      scale3D: 1.04,
    };
  }
  if (wordLen <= 13) {
    return {
      type: 'turtle',
      label: 'Penyu Laut',
      color: '#34d399',
      accent: '#a7f3d0',
      radius: 1.25,
      scale3D: 1.1,
    };
  }
  if (wordLen <= 14) {
    return {
      type: 'octopus',
      label: 'Gurita Besar',
      color: '#c084fc',
      accent: '#f3e8ff',
      radius: 1.35,
      scale3D: 1.15,
    };
  }
  if (wordLen <= 16) {
    return {
      type: 'shark',
      label: 'Hiu Macan',
      color: '#60a5fa',
      accent: '#dbeafe',
      radius: 1.48,
      scale3D: 1.25,
    };
  }
  return {
    type: 'whale',
    label: 'Paus Raksasa',
    color: '#2563eb',
    accent: '#93c5fd',
    radius: 1.65,
    scale3D: 1.38,
  };
}

export function getSpaceEnemyByWordLength(wordLen: number): EnemyTemplate {
  if (wordLen <= 10) {
    return {
      type: 'meteor',
      label: 'Meteor Api',
      color: '#f97316',
      accent: '#fde047',
      radius: 1.05,
      scale3D: 0.95,
    };
  }
  if (wordLen <= 14) {
    return {
      type: 'ufo_green',
      label: 'UFO Hijau',
      color: '#4ade80',
      accent: '#bbf7d0',
      radius: 1.22,
      scale3D: 1.08,
    };
  }
  return {
    type: 'ufo_purple',
    label: 'UFO Induk',
    color: '#a855f7',
    accent: '#e9d5ff',
    radius: 1.38,
    scale3D: 1.2,
  };
}
