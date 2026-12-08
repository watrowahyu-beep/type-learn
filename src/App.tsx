import { useCallback, useEffect, useRef, useState } from 'react';
import {
  EnemyEntity,
  FloatingTextEntity,
  GameMode,
  GameStatus,
  HistoryEntry,
  HudSnapshot,
  ParticleEntity,
  PlayerProfile,
  ProjectileEntity,
  StarEntity,
  StoryChallengeState,
} from './types/game';
import {
  MAX_LEVEL,
  STORIES_SEA,
  STORIES_SPACE,
  generateWordForLevel,
  getLevelConfig,
  getSeaCreatureByWordLength,
  getSpaceEnemyByWordLength,
} from './data/gameData';
import { SoundFX } from './utils/soundFx';
import {
  clearHistoryStorage,
  getHistory,
  getProfiles,
  recordSessionHistory,
  savePlayerProgress,
} from './utils/storage';
import {
  getPlayerAnchor,
  getWaterSurfaceY,
  renderGameCanvas,
} from './engine/canvasRenderer';
import { MenuScreen } from './components/MenuScreen';
import { GameHud } from './components/GameHud';
import { VirtualKeyboard } from './components/VirtualKeyboard';
import { StoryModal } from './components/StoryModal';
import { PauseModal } from './components/PauseModal';
import { GameOverModal } from './components/GameOverModal';
import { HistoryModal } from './components/HistoryModal';

interface EngineState {
  status: GameStatus;
  mode: GameMode;
  playerName: string;
  level: number;
  lives: number;
  score: number;
  totalKeystrokes: number;
  correctKeystrokes: number;
  wordsCompleted: number;
  startTime: number;
  pausedTimeAccum: number;
  lastPauseStart: number;
  enemies: EnemyEntity[];
  projectiles: ProjectileEntity[];
  particles: ParticleEntity[];
  floatingTexts: FloatingTextEntity[];
  stars: StarEntity[];
  activeEnemyId: number | null;
  activeWordLabel: string;
  enemiesToSpawnInLevel: number;
  enemiesSpawnedInLevel: number;
  enemiesDefeatedInLevel: number;
  spawnTimer: number;
  spawnInterval: number;
  waveOffset: number;
  boatRecoil: number;
  screenShake: number;
  canvasWidth: number;
  canvasHeight: number;
  levelTransitionPending: boolean;
}

function createInitialEngineState(): EngineState {
  return {
    status: 'menu',
    mode: 'sea',
    playerName: '',
    level: 1,
    lives: 3,
    score: 0,
    totalKeystrokes: 0,
    correctKeystrokes: 0,
    wordsCompleted: 0,
    startTime: 0,
    pausedTimeAccum: 0,
    lastPauseStart: 0,
    enemies: [],
    projectiles: [],
    particles: [],
    floatingTexts: [],
    stars: [],
    activeEnemyId: null,
    activeWordLabel: '-',
    enemiesToSpawnInLevel: 3,
    enemiesSpawnedInLevel: 0,
    enemiesDefeatedInLevel: 0,
    spawnTimer: 0.35,
    spawnInterval: 2.6,
    waveOffset: 0,
    boatRecoil: 0,
    screenShake: 0,
    canvasWidth: 800,
    canvasHeight: 500,
    levelTransitionPending: false,
  };
}

function buildHudSnapshot(engine: EngineState): HudSnapshot {
  const accuracy =
    engine.totalKeystrokes > 0
      ? Math.round((engine.correctKeystrokes / engine.totalKeystrokes) * 100)
      : 100;
  const elapsedMin = Math.max(
    0.1,
    (performance.now() - engine.startTime - engine.pausedTimeAccum) / 60000
  );
  const kpm =
    engine.startTime > 0 ? Math.round(engine.correctKeystrokes / elapsedMin) : 0;
  const storyStep = engine.level % 10 === 0 ? 10 : engine.level % 10;

  return {
    level: engine.level,
    maxLevel: MAX_LEVEL,
    lives: engine.lives,
    score: engine.score,
    accuracy,
    kpm,
    activeWord: engine.activeWordLabel,
    storyStep,
    enemiesDefeated: engine.enemiesDefeatedInLevel,
    enemiesTotal: engine.enemiesToSpawnInLevel,
    wordsCompleted: engine.wordsCompleted,
  };
}

export default function App() {
  const engineRef = useRef<EngineState>(createInitialEngineState());
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const levelTimerRef = useRef<number | null>(null);
  const storyTimerRef = useRef<number | null>(null);
  const storyCompleteTimerRef = useRef<number | null>(null);
  const storyFlashTimerRef = useRef<number | null>(null);

  const [status, setStatus] = useState<GameStatus>('menu');
  const [mode, setMode] = useState<GameMode>('sea');
  const [playerName, setPlayerName] = useState<string>('');
  const [profiles, setProfiles] = useState<Record<string, PlayerProfile>>(() =>
    getProfiles()
  );
  const [history, setHistory] = useState<HistoryEntry[]>(() => getHistory());
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [isVictory, setIsVictory] = useState(false);
  const [muted, setMuted] = useState(false);
  const [showVirtualKeyboard, setShowVirtualKeyboard] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(() =>
    buildHudSnapshot(engineRef.current)
  );
  const [storyChallenge, setStoryChallenge] =
    useState<StoryChallengeState | null>(null);
  const storyChallengeRef = useRef<StoryChallengeState | null>(null);

  const syncStoryChallenge = useCallback(
    (next: StoryChallengeState | null) => {
      storyChallengeRef.current = next;
      setStoryChallenge(next);
    },
    []
  );

  const syncHud = useCallback(() => {
    setHud(buildHudSnapshot(engineRef.current));
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
    }, 1800);
  }, []);

  const clearPendingTimers = useCallback(() => {
    if (levelTimerRef.current !== null) {
      window.clearTimeout(levelTimerRef.current);
      levelTimerRef.current = null;
    }
    if (storyTimerRef.current !== null) {
      window.clearInterval(storyTimerRef.current);
      storyTimerRef.current = null;
    }
    if (storyCompleteTimerRef.current !== null) {
      window.clearTimeout(storyCompleteTimerRef.current);
      storyCompleteTimerRef.current = null;
    }
    if (storyFlashTimerRef.current !== null) {
      window.clearTimeout(storyFlashTimerRef.current);
      storyFlashTimerRef.current = null;
    }
  }, []);

  const initStars = useCallback((w: number, h: number) => {
    const colors = ['#ffffff', '#fde047', '#7dd3fc', '#f0abfc'];
    const stars: StarEntity[] = [];
    for (let i = 0; i < 65; i++) {
      stars.push({
        x: Math.random() * w,
        y: Math.random() * h,
        size: Math.random() * 2.4 + 0.9,
        speed: Math.random() * 38 + 14,
        color: colors[i % colors.length],
        twinklePhase: Math.random() * Math.PI * 2,
      });
    }
    engineRef.current.stars = stars;
  }, []);

  const resizeCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const rect = container.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(300, rect.width);
    const h = Math.max(220, rect.height);

    engineRef.current.canvasWidth = w;
    engineRef.current.canvasHeight = h;

    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    if (engineRef.current.stars.length === 0) {
      initStars(w, h);
    }
  }, [initStars]);

  const setupLevel = useCallback(
    (levelNum: number) => {
      const eng = engineRef.current;
      const clamped = Math.min(Math.max(1, levelNum), MAX_LEVEL);
      const cfg = getLevelConfig(clamped);

      eng.level = clamped;
      eng.enemies = [];
      eng.projectiles = [];
      eng.activeEnemyId = null;
      eng.activeWordLabel = '-';
      eng.enemiesToSpawnInLevel = cfg.enemiesCount;
      eng.enemiesSpawnedInLevel = 0;
      eng.enemiesDefeatedInLevel = 0;
      eng.spawnTimer = 0.35;
      eng.spawnInterval = cfg.spawnInterval;
      eng.levelTransitionPending = false;

      syncHud();
    },
    [syncHud]
  );

  const finishGame = useCallback(
    (victory: boolean) => {
      clearPendingTimers();
      const eng = engineRef.current;
      eng.status = 'gameover';
      setStatus('gameover');
      setIsVictory(victory);

      const updatedProfiles = savePlayerProgress(
        eng.playerName,
        eng.mode,
        eng.level,
        eng.score
      );
      setProfiles(updatedProfiles);

      const snap = buildHudSnapshot(eng);
      setHud(snap);

      const updatedHistory = recordSessionHistory({
        name: eng.playerName,
        mode: eng.mode === 'sea' ? 'Nelayan (Laut)' : 'Pesawat Angkasa',
        level: eng.level,
        score: eng.score,
        accuracy: snap.accuracy,
        kpm: snap.kpm,
      });
      setHistory(updatedHistory);
    },
    [clearPendingTimers]
  );

  const startStoryCountdown = useCallback(() => {
    if (storyTimerRef.current !== null) {
      window.clearInterval(storyTimerRef.current);
    }
    storyTimerRef.current = window.setInterval(() => {
      const eng = engineRef.current;
      const sc = storyChallengeRef.current;
      if (eng.status !== 'story' || !sc || !sc.active) return;

      const nextSec = sc.timeLeftSec - 1;
      if (nextSec <= 0) {
        if (storyTimerRef.current !== null) {
          window.clearInterval(storyTimerRef.current);
          storyTimerRef.current = null;
        }
        SoundFX.typeWrong();
        syncStoryChallenge({
          ...sc,
          timeLeftSec: 0,
          active: false,
          timedOut: true,
          feedbackText: 'Waktu 5 menit habis. Klik Ulangi untuk mencoba lagi.',
          feedbackTone: 'error',
        });
      } else {
        syncStoryChallenge({
          ...sc,
          timeLeftSec: nextSec,
        });
      }
    }, 1000);
  }, [syncStoryChallenge]);

  const triggerStoryModal = useCallback(
    (completedLevel: number) => {
      const eng = engineRef.current;
      eng.status = 'story';
      eng.lastPauseStart = performance.now();
      setStatus('story');
      SoundFX.levelUp();

      const storyIndex = Math.max(0, Math.floor(completedLevel / 10) - 1);
      const collection = eng.mode === 'sea' ? STORIES_SEA : STORIES_SPACE;
      const story = collection[storyIndex % collection.length];

      syncStoryChallenge({
        active: true,
        completedLevel,
        story,
        targetText: story.text,
        typedIndex: 0,
        timeLeftSec: 300,
        mistakes: 0,
        feedbackText: 'Ketik huruf yang disorot kuning...',
        feedbackTone: 'neutral',
        flashError: false,
        timedOut: false,
      });

      startStoryCountdown();
    },
    [startStoryCountdown, syncStoryChallenge]
  );

  const closeStoryAndContinue = useCallback(() => {
    if (storyTimerRef.current !== null) {
      window.clearInterval(storyTimerRef.current);
      storyTimerRef.current = null;
    }
    const eng = engineRef.current;
    eng.pausedTimeAccum += performance.now() - eng.lastPauseStart;
    syncStoryChallenge(null);

    if (eng.level >= MAX_LEVEL) {
      finishGame(true);
    } else {
      setupLevel(eng.level + 1);
      const updated = savePlayerProgress(eng.playerName, eng.mode, eng.level, eng.score);
      setProfiles(updated);
      eng.status = 'playing';
      setStatus('playing');
      showToast(`Level ${eng.level}`);
    }
  }, [finishGame, setupLevel, showToast, syncStoryChallenge]);

  const retryStoryChallenge = useCallback(() => {
    const sc = storyChallengeRef.current;
    if (!sc) return;

    syncStoryChallenge({
      ...sc,
      active: true,
      typedIndex: 0,
      timeLeftSec: 300,
      mistakes: 0,
      timedOut: false,
      flashError: false,
      feedbackText: 'Ayo coba lagi! Ketik huruf yang disorot kuning...',
      feedbackTone: 'neutral',
    });
    startStoryCountdown();
  }, [startStoryCountdown, syncStoryChallenge]);

  const handleStoryTypingInput = useCallback(
    (rawChar: string) => {
      const eng = engineRef.current;
      const sc = storyChallengeRef.current;
      if (eng.status !== 'story' || !sc || !sc.active || sc.timeLeftSec <= 0) return;
      if (rawChar.length !== 1) return;

      const expectedChar = sc.targetText[sc.typedIndex];
      if (!expectedChar) return;

      eng.totalKeystrokes++;

      const isMatch =
        rawChar === expectedChar ||
        rawChar.toLowerCase() === expectedChar.toLowerCase();

      if (isMatch) {
        eng.correctKeystrokes++;
        const nextIndex = sc.typedIndex + 1;
        SoundFX.typeCorrect();
        eng.score += 5;

        const pct = Math.round((nextIndex / sc.targetText.length) * 100);
        const completed = nextIndex >= sc.targetText.length;

        if (completed) {
          if (storyTimerRef.current !== null) {
            window.clearInterval(storyTimerRef.current);
            storyTimerRef.current = null;
          }
          SoundFX.levelUp();
          const timeBonus = Math.max(50, sc.timeLeftSec * 2);
          eng.score += timeBonus;

          syncStoryChallenge({
            ...sc,
            typedIndex: nextIndex,
            active: false,
            flashError: false,
            feedbackText: `Paragraf selesai! Bonus waktu +${timeBonus} poin`,
            feedbackTone: 'success',
          });
          syncHud();
          showToast(`Paragraf Selesai! +${timeBonus} Poin`);

          storyCompleteTimerRef.current = window.setTimeout(() => {
            closeStoryAndContinue();
          }, 850);
        } else {
          syncStoryChallenge({
            ...sc,
            typedIndex: nextIndex,
            flashError: false,
            feedbackText: `Bagus! Progres ${pct}%`,
            feedbackTone: 'success',
          });
          syncHud();
        }
      } else {
        const penalty = 15;
        eng.score = Math.max(0, eng.score - penalty);
        SoundFX.typeWrong();
        syncHud();

        syncStoryChallenge({
          ...sc,
          mistakes: sc.mistakes + 1,
          flashError: true,
          feedbackText: `Huruf salah ("${rawChar}") · Skor -${penalty} poin`,
          feedbackTone: 'error',
        });

        if (storyFlashTimerRef.current !== null) {
          window.clearTimeout(storyFlashTimerRef.current);
        }
        storyFlashTimerRef.current = window.setTimeout(() => {
          const latest = storyChallengeRef.current;
          if (latest) {
            syncStoryChallenge({ ...latest, flashError: false });
          }
        }, 220);
      }
    },
    [closeStoryAndContinue, showToast, syncHud, syncStoryChallenge]
  );

  const createImpactParticles = useCallback(
    (x: number, y: number, mainColor: string) => {
      const colors = [mainColor, '#fde047', '#ffffff', '#38bdf8'];
      for (let i = 0; i < 18; i++) {
        const angle = (Math.PI * 2 * i) / 18 + Math.random() * 0.3;
        const speed = 70 + Math.random() * 170;
        engineRef.current.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 40,
          size: 4 + Math.random() * 5,
          color: colors[i % colors.length],
          life: 0.55 + Math.random() * 0.3,
          maxLife: 0.85,
        });
      }
    },
    []
  );

  const spawnFloatingText = useCallback(
    (x: number, y: number, text: string, color: string) => {
      engineRef.current.floatingTexts.push({ x, y, text, color, life: 1.0 });
    },
    []
  );

  const scheduleLevelAdvance = useCallback(
    (delayMs: number) => {
      const eng = engineRef.current;
      if (eng.levelTransitionPending) return;
      eng.levelTransitionPending = true;

      levelTimerRef.current = window.setTimeout(() => {
        if (engineRef.current.status !== 'playing') return;
        const completedLv = engineRef.current.level;
        const updated = savePlayerProgress(
          engineRef.current.playerName,
          engineRef.current.mode,
          completedLv + 1,
          engineRef.current.score
        );
        setProfiles(updated);

        if (completedLv % 10 === 0) {
          triggerStoryModal(completedLv);
        } else if (completedLv >= MAX_LEVEL) {
          finishGame(true);
        } else {
          SoundFX.levelUp();
          setupLevel(completedLv + 1);
          showToast(`Level ${engineRef.current.level}`);
        }
      }, delayMs);
    },
    [finishGame, setupLevel, showToast, triggerStoryModal]
  );

  const defeatEnemy = useCallback(
    (enemy: EnemyEntity) => {
      const eng = engineRef.current;
      eng.activeEnemyId = null;
      eng.activeWordLabel = '-';
      enemy.isFalling = true;
      enemy.vy = -130;
      enemy.rotSpeed = (Math.random() > 0.5 ? 1 : -1) * 4.2;

      const playerPos = getPlayerAnchor(eng.mode, eng.canvasWidth, eng.canvasHeight);
      eng.boatRecoil = 1.0;

      if (eng.mode === 'sea') {
        SoundFX.shootHarpoon();
      } else {
        SoundFX.shootLaser();
      }

      eng.projectiles.push({
        startX: playerPos.x + 45,
        startY: playerPos.y - 5,
        targetX: enemy.x,
        targetY: enemy.y,
        life: 0.28,
        maxLife: 0.28,
        mode: eng.mode,
      });

      window.setTimeout(() => SoundFX.enemyFall(), 90);
      createImpactParticles(enemy.x, enemy.y, enemy.color);

      const lengthBonus = enemy.word.length * 15;
      const elapsedSec = Math.max(0.5, (performance.now() - enemy.spawnedAt) / 1000);
      const speedBonus = Math.max(5, Math.round(60 / elapsedSec));
      const accuracyBonus =
        enemy.mistakes === 0 ? 25 : Math.max(0, 25 - enemy.mistakes * 8);
      const totalEarned = lengthBonus + speedBonus + accuracyBonus;

      eng.score += totalEarned;
      eng.wordsCompleted++;
      eng.enemiesDefeatedInLevel++;

      spawnFloatingText(enemy.x, enemy.y - 26, `+${totalEarned}`, '#fde047');
      syncHud();

      if (eng.enemiesDefeatedInLevel >= eng.enemiesToSpawnInLevel) {
        scheduleLevelAdvance(620);
      }
    },
    [createImpactParticles, scheduleLevelAdvance, spawnFloatingText, syncHud]
  );

  const processCharacterInput = useCallback(
    (rawChar: string) => {
      const eng = engineRef.current;
      if (eng.status !== 'playing') return;
      if (!rawChar || rawChar.length !== 1) return;

      const char = rawChar.toLowerCase();
      if (!/^[a-z0-9 ]$/.test(char)) return;

      eng.totalKeystrokes++;

      let target = eng.enemies.find(
        (e) => e.id === eng.activeEnemyId && !e.isFalling
      );

      if (!target) {
        const candidates = eng.enemies
          .filter((e) => !e.isFalling && e.word[0] === char)
          .sort((a, b) => a.x - b.x);
        if (candidates.length > 0) {
          target = candidates[0];
          eng.activeEnemyId = target.id;
        }
      }

      if (target) {
        const expectedChar = target.word[target.typedIndex];
        if (char === expectedChar) {
          eng.correctKeystrokes++;
          target.typedIndex++;
          target.hitFlash = 1.0;
          eng.activeWordLabel = target.word;
          SoundFX.typeCorrect();

          if (target.typedIndex >= target.word.length) {
            defeatEnemy(target);
            return;
          }
        } else {
          target.mistakes++;
          target.shakeTimer = 0.25;
          SoundFX.typeWrong();
        }
      } else {
        SoundFX.typeWrong();
      }

      syncHud();
    },
    [defeatEnemy, syncHud]
  );

  const spawnEnemy = useCallback(() => {
    const eng = engineRef.current;
    const existingFirstChars = eng.enemies
      .filter((e) => !e.isFalling)
      .map((e) => e.word[0]);

    const word = generateWordForLevel(eng.level, existingFirstChars);
    const tpl =
      eng.mode === 'sea'
        ? getSeaCreatureByWordLength(word.length)
        : getSpaceEnemyByWordLength(word.length);

    let minY: number;
    let maxY: number;
    if (eng.mode === 'sea') {
      const waterTop = getWaterSurfaceY(eng.canvasHeight);
      const safeMarginTop = tpl.radius + 30;
      const safeMarginBottom = tpl.radius + 24;
      minY = waterTop + safeMarginTop;
      maxY = Math.max(minY + 25, eng.canvasHeight - safeMarginBottom);
    } else {
      minY = Math.max(76, eng.canvasHeight * 0.22);
      maxY = Math.max(minY + 60, eng.canvasHeight * 0.78);
    }

    const yPos = minY + Math.random() * (maxY - minY);
    const baseSpeed = Math.max(40, eng.canvasWidth * 0.052);
    const levelSpeedBonus = eng.level * 0.35;
    const lengthSpeedAdjust = word.length >= 9 ? 0.85 : 1.0;

    eng.enemies.push({
      id: Date.now() + Math.random(),
      word,
      typedIndex: 0,
      mistakes: 0,
      x: eng.canvasWidth + tpl.radius + 40,
      y: yPos,
      baseY: yPos,
      speed: (baseSpeed + levelSpeedBonus) * lengthSpeedAdjust,
      radius: tpl.radius,
      type: tpl.type,
      color: tpl.color,
      accent: tpl.accent,
      bobPhase: Math.random() * Math.PI * 2,
      isFalling: false,
      vy: 0,
      rotation: 0,
      rotSpeed: 0,
      hitFlash: 0,
      shakeTimer: 0,
      spawnedAt: performance.now(),
    });

    eng.enemiesSpawnedInLevel++;
  }, []);

  const updateGame = useCallback(
    (dt: number) => {
      const eng = engineRef.current;
      eng.waveOffset += dt * 2.4;
      if (eng.boatRecoil > 0) eng.boatRecoil = Math.max(0, eng.boatRecoil - dt * 4);
      if (eng.screenShake > 0) eng.screenShake = Math.max(0, eng.screenShake - dt * 4);

      if (eng.mode === 'space') {
        for (const s of eng.stars) {
          s.x -= s.speed * dt;
          if (s.x < 0) {
            s.x = eng.canvasWidth;
            s.y = Math.random() * eng.canvasHeight;
          }
        }
      }

      if (eng.enemiesSpawnedInLevel < eng.enemiesToSpawnInLevel) {
        eng.spawnTimer -= dt;
        const activeCount = eng.enemies.filter((e) => !e.isFalling).length;
        if (eng.spawnTimer <= 0 && activeCount < 4) {
          spawnEnemy();
          eng.spawnTimer = eng.spawnInterval;
        }
      }

      const playerPos = getPlayerAnchor(eng.mode, eng.canvasWidth, eng.canvasHeight);

      for (let i = eng.enemies.length - 1; i >= 0; i--) {
        const e = eng.enemies[i];
        e.bobPhase += dt * 3.2;
        if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt * 5);
        if (e.shakeTimer > 0) e.shakeTimer = Math.max(0, e.shakeTimer - dt);

        if (e.isFalling) {
          e.vy += 680 * dt;
          e.y += e.vy * dt;
          e.x += 25 * dt;
          e.rotation += e.rotSpeed * dt;
          if (e.y > eng.canvasHeight + 100) {
            eng.enemies.splice(i, 1);
          }
          continue;
        }

        e.x -= e.speed * dt;

        if (eng.mode === 'sea') {
          const waterTopLimit = getWaterSurfaceY(eng.canvasHeight) + e.radius + 14;
          const rawY = e.baseY + Math.sin(e.bobPhase) * 9;
          e.y = Math.max(waterTopLimit, Math.min(eng.canvasHeight - e.radius - 10, rawY));
        } else {
          e.y = e.baseY + Math.sin(e.bobPhase) * 10;
        }

        if (e.x - e.radius <= playerPos.x + 35) {
          if (eng.activeEnemyId === e.id) {
            eng.activeEnemyId = null;
            eng.activeWordLabel = 'Awas!';
          }

          eng.enemies.splice(i, 1);
          eng.lives--;
          eng.screenShake = 1.0;
          SoundFX.hitPlayer();
          createImpactParticles(playerPos.x + 30, e.y, '#ef4444');
          spawnFloatingText(playerPos.x + 40, playerPos.y - 40, '-1 Nyawa!', '#ef4444');
          syncHud();

          if (eng.lives <= 0) {
            finishGame(false);
            return;
          }

          eng.enemiesDefeatedInLevel++;
          if (eng.enemiesDefeatedInLevel >= eng.enemiesToSpawnInLevel && eng.lives > 0) {
            scheduleLevelAdvance(350);
          }
        }
      }

      for (let i = eng.projectiles.length - 1; i >= 0; i--) {
        eng.projectiles[i].life -= dt;
        if (eng.projectiles[i].life <= 0) {
          eng.projectiles.splice(i, 1);
        }
      }

      for (let i = eng.particles.length - 1; i >= 0; i--) {
        const p = eng.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 260 * dt;
        p.life -= dt;
        if (p.life <= 0) eng.particles.splice(i, 1);
      }

      for (let i = eng.floatingTexts.length - 1; i >= 0; i--) {
        const ft = eng.floatingTexts[i];
        ft.y -= 45 * dt;
        ft.life -= dt;
        if (ft.life <= 0) eng.floatingTexts.splice(i, 1);
      }
    },
    [
      createImpactParticles,
      finishGame,
      scheduleLevelAdvance,
      spawnEnemy,
      spawnFloatingText,
      syncHud,
    ]
  );

  const startGame = useCallback(
    (continueSaved: boolean) => {
      clearPendingTimers();
      SoundFX.init();

      const resolvedName = playerName.trim() || 'Petualang Cilik';
      setPlayerName(resolvedName);

      let startLv = 1;
      let startScore = 0;

      if (continueSaved) {
        const currentProfiles = getProfiles();
        const prof = currentProfiles[resolvedName.toLowerCase()];
        if (prof && prof[mode]) {
          startLv = prof[mode].level || 1;
          startScore = prof[mode].score || 0;
        }
      }

      const eng = engineRef.current;
      eng.mode = mode;
      eng.playerName = resolvedName;
      eng.lives = 3;
      eng.score = startScore;
      eng.totalKeystrokes = 0;
      eng.correctKeystrokes = 0;
      eng.wordsCompleted = 0;
      eng.particles = [];
      eng.floatingTexts = [];
      eng.startTime = performance.now();
      eng.pausedTimeAccum = 0;
      eng.status = 'playing';

      syncStoryChallenge(null);
      setIsVictory(false);
      setStatus('playing');

      if ('ontouchstart' in window || window.innerWidth < 768) {
        setShowVirtualKeyboard(true);
      }

      setupLevel(startLv);
      showToast(`Mulai Level ${startLv}`);

      window.requestAnimationFrame(() => {
        resizeCanvas();
        initStars(engineRef.current.canvasWidth, engineRef.current.canvasHeight);
      });
    },
    [
      clearPendingTimers,
      initStars,
      mode,
      playerName,
      resizeCanvas,
      setupLevel,
      showToast,
      syncStoryChallenge,
    ]
  );

  const pauseGame = useCallback(() => {
    const eng = engineRef.current;
    if (eng.status !== 'playing') return;
    eng.status = 'paused';
    eng.lastPauseStart = performance.now();
    setStatus('paused');
  }, []);

  const resumeGame = useCallback(() => {
    const eng = engineRef.current;
    if (eng.status !== 'paused') return;
    eng.pausedTimeAccum += performance.now() - eng.lastPauseStart;
    eng.status = 'playing';
    setStatus('playing');
  }, []);

  const returnToMenu = useCallback(() => {
    clearPendingTimers();
    const eng = engineRef.current;

    if (eng.status === 'playing' || eng.status === 'paused' || eng.status === 'story') {
      const updatedProfiles = savePlayerProgress(
        eng.playerName,
        eng.mode,
        eng.level,
        eng.score
      );
      setProfiles(updatedProfiles);

      const snap = buildHudSnapshot(eng);
      const updatedHistory = recordSessionHistory({
        name: eng.playerName,
        mode: eng.mode === 'sea' ? 'Nelayan (Laut)' : 'Pesawat Angkasa',
        level: eng.level,
        score: eng.score,
        accuracy: snap.accuracy,
        kpm: snap.kpm,
      });
      setHistory(updatedHistory);
    }

    eng.status = 'menu';
    syncStoryChallenge(null);
    setStatus('menu');
  }, [clearPendingTimers, syncStoryChallenge]);

  const handleVirtualKey = useCallback(
    (char: string) => {
      SoundFX.init();
      if (engineRef.current.status === 'story') {
        handleStoryTypingInput(char);
      } else if (engineRef.current.status === 'playing') {
        processCharacterInput(char);
      }
    },
    [handleStoryTypingInput, processCharacterInput]
  );

  const handleToggleMute = useCallback(() => {
    const nextMuted = !SoundFX.muted;
    SoundFX.muted = nextMuted;
    setMuted(nextMuted);
  }, []);

  const handleClearHistory = useCallback(() => {
    clearHistoryStorage();
    setHistory([]);
  }, []);

  // Global keyboard listener
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const eng = engineRef.current;

      if (eng.status === 'playing') {
        if (e.key === ' ') e.preventDefault();
        if (e.key === 'Escape') {
          pauseGame();
        } else if (e.key.length === 1) {
          processCharacterInput(e.key);
        }
      } else if (eng.status === 'paused') {
        if (e.key === 'Escape') {
          resumeGame();
        }
      } else if (eng.status === 'story') {
        // Ignore if user is typing directly in the hidden mobile input (handled by onChange)
        const targetEl = e.target as HTMLElement | null;
        if (targetEl && targetEl.tagName === 'INPUT') return;

        if (e.key === ' ') e.preventDefault();
        if (e.key.length === 1) {
          handleStoryTypingInput(e.key);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleStoryTypingInput, pauseGame, processCharacterInput, resumeGame]);

  // ResizeObserver for canvas container
  useEffect(() => {
    if (status === 'menu') return;

    resizeCanvas();
    const container = containerRef.current;
    let ro: ResizeObserver | null = null;
    if (container && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => resizeCanvas());
      ro.observe(container);
    }
    window.addEventListener('resize', resizeCanvas);

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      if (ro) ro.disconnect();
    };
  }, [status, showVirtualKeyboard, resizeCanvas]);

  // 60 FPS Canvas Game Loop
  useEffect(() => {
    if (status === 'menu') return;

    let rafId = 0;
    let lastTimestamp = 0;

    const frame = (timestamp: number) => {
      if (!lastTimestamp) lastTimestamp = timestamp;
      const dt = Math.min((timestamp - lastTimestamp) / 1000, 0.05);
      lastTimestamp = timestamp;

      const eng = engineRef.current;
      if (eng.status === 'playing') {
        updateGame(dt);
      }

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (ctx) {
        renderGameCanvas(ctx, {
          mode: eng.mode,
          width: eng.canvasWidth,
          height: eng.canvasHeight,
          waveOffset: eng.waveOffset,
          boatRecoil: eng.boatRecoil,
          screenShake: eng.screenShake,
          activeEnemyId: eng.activeEnemyId,
          enemies: eng.enemies,
          projectiles: eng.projectiles,
          particles: eng.particles,
          floatingTexts: eng.floatingTexts,
          stars: eng.stars,
        });
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, [status, updateGame]);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      clearPendingTimers();
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, [clearPendingTimers]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-950">
      {status === 'menu' ? (
        <MenuScreen
          playerName={playerName}
          onPlayerNameChange={setPlayerName}
          profiles={profiles}
          mode={mode}
          onSelectMode={setMode}
          onStartGame={startGame}
          onOpenHistory={() => {
            setHistory(getHistory());
            setShowHistoryModal(true);
          }}
        />
      ) : (
        <div className="flex-1 flex flex-col h-screen max-h-screen overflow-hidden bg-slate-950">
          <GameHud
            playerName={engineRef.current.playerName || 'Petualang Cilik'}
            mode={mode}
            hud={hud}
            muted={muted}
            showVirtualKeyboard={showVirtualKeyboard}
            onToggleVirtualKeyboard={() => setShowVirtualKeyboard((v) => !v)}
            onToggleMute={handleToggleMute}
            onPause={pauseGame}
          />

          <main ref={containerRef} className="flex-1 relative w-full overflow-hidden">
            <canvas ref={canvasRef} className="block w-full h-full" />

            {/* Floating Toast Notification */}
            <div
              aria-live="polite"
              className={`pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 px-5 py-2 rounded-2xl bg-amber-400 text-slate-950 font-display font-bold text-sm sm:text-base shadow-lg transition-opacity duration-200 z-10 whitespace-nowrap ${
                toastMsg ? 'opacity-100' : 'opacity-0'
              }`}
            >
              {toastMsg ?? ''}
            </div>
          </main>

          <VirtualKeyboard
            visible={showVirtualKeyboard}
            includePunctuation={status === 'story'}
            onKeyPress={handleVirtualKey}
          />
        </div>
      )}

      {/* Story Challenge Modal (every multiple of 10 levels) */}
      {status === 'story' && storyChallenge && (
        <StoryModal
          challenge={storyChallenge}
          score={hud.score}
          onCharInput={handleStoryTypingInput}
          onRetry={retryStoryChallenge}
        />
      )}

      {/* Pause Modal */}
      {status === 'paused' && (
        <PauseModal
          onResume={resumeGame}
          onRestart={() => startGame(false)}
          onReturnToMenu={returnToMenu}
        />
      )}

      {/* Game Over / Victory Modal */}
      {status === 'gameover' && (
        <GameOverModal
          isVictory={isVictory}
          playerName={engineRef.current.playerName || 'Petualang Cilik'}
          hud={hud}
          onPlayAgain={() => startGame(false)}
          onReturnToMenu={returnToMenu}
        />
      )}

      {/* History & Leaderboard Modal */}
      {showHistoryModal && (
        <HistoryModal
          history={history}
          onClearHistory={handleClearHistory}
          onClose={() => setShowHistoryModal(false)}
        />
      )}
    </div>
  );
}
