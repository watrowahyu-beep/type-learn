export type GameStatus = 'menu' | 'playing' | 'paused' | 'story' | 'gameover';

export type GameMode = 'sea' | 'space';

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
}

export interface EnemyEntity {
  id: number;
  word: string;
  typedIndex: number;
  mistakes: number;
  x: number;
  y: number;
  baseY: number;
  speed: number;
  radius: number;
  type: EnemyType;
  color: string;
  accent: string;
  bobPhase: number;
  isFalling: boolean;
  vy: number;
  rotation: number;
  rotSpeed: number;
  hitFlash: number;
  shakeTimer: number;
  spawnedAt: number;
}

export interface ProjectileEntity {
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  life: number;
  maxLife: number;
  mode: GameMode;
}

export interface ParticleEntity {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface FloatingTextEntity {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

export interface StarEntity {
  x: number;
  y: number;
  size: number;
  speed: number;
  color: string;
  twinklePhase: number;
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
}
