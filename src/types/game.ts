export type GameStatus = 'menu' | 'playing' | 'paused' | 'story' | 'gameover';

export type GameMode = 'sea' | 'space';

export type CameraPreset = 'cinematic4d' | 'action' | 'classic';

export type SeaCreatureType =
  | 'minnow'
  | 'clownfish'
  | 'puffer'
  | 'turtle'
  | 'octopus'
  | 'shark'
  | 'whale';

export type SpaceEnemyType = 'meteor' | 'ufo_green' | 'ufo_purple';

export type EnemyType = SeaCreatureType | SpaceEnemyType;

export interface EnemyTemplate {
  type: EnemyType;
  label: string;
  color: string;
  accent: string;
  radius: number;
  scale3D: number;
}

export interface ChainPhraseSlot {
  index: number;
  text: string;
  status: 'pending' | 'active' | 'completed' | 'missed';
}

export interface EnemyEntity {
  id: number;
  chainIndex: number;
  word: string;
  typedIndex: number;
  mistakes: number;
  /** 3D world coordinates */
  x: number;
  y: number;
  z: number;
  baseY: number;
  baseZ: number;
  speed: number;
  radius: number;
  scale3D: number;
  type: EnemyType;
  color: string;
  accent: string;
  bobPhase: number;
  isFalling: boolean;
  vy: number;
  vz: number;
  rotationX: number;
  rotationY: number;
  rotationZ: number;
  rotSpeed: number;
  hitFlash: number;
  shakeTimer: number;
  spawnedAt: number;
}

export interface ProjectedEnemyLabel {
  id: number;
  chainIndex: number;
  word: string;
  typedIndex: number;
  screenX: number;
  screenY: number;
  scale: number;
  isTargeted: boolean;
  isNextInChain: boolean;
  isDanger: boolean;
  shakeOffset: number;
  visible: boolean;
}

export interface FloatingScoreBadge {
  id: number;
  text: string;
  subtext?: string;
  color: string;
  screenX: number;
  screenY: number;
  opacity: number;
}

export interface StoryItem {
  title: string;
  icon: string;
  text: string;
}

export interface StoryChallengeState {
  active: boolean;
  completedLevel: number;
  story: StoryItem;
  targetText: string;
  typedIndex: number;
  timeLeftSec: number;
  mistakes: number;
  feedbackText: string;
  feedbackTone: 'neutral' | 'success' | 'error';
  flashError: boolean;
  timedOut: boolean;
}

export interface ModeProgress {
  level: number;
  score: number;
  updatedAt?: string;
}

export interface PlayerProfile {
  name: string;
  sea: ModeProgress;
  space: ModeProgress;
}

export interface HistoryEntry {
  id: number;
  name: string;
  mode: string;
  level: number;
  score: number;
  accuracy: number;
  kpm: number;
  date: string;
}

export interface HudSnapshot {
  level: number;
  maxLevel: number;
  lives: number;
  score: number;
  accuracy: number;
  kpm: number;
  activeWord: string;
  storyStep: number;
  enemiesDefeated: number;
  enemiesTotal: number;
  wordsCompleted: number;
  chainCombo: number;
  maxChainCombo: number;
  chainSlots: ChainPhraseSlot[];
  atmosphereLabel: string;
}
