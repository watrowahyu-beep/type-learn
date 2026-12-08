import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CameraPreset,
  ChainPhraseSlot,
  EnemyEntity,
  FloatingScoreBadge,
  GameMode,
  GameStatus,
  HistoryEntry,
  HudSnapshot,
  PlayerProfile,
  ProjectedEnemyLabel,
  StoryChallengeState,
} from './types/game';
import {
  MAX_LEVEL,
  STORIES_SEA,
  STORIES_SPACE,
  generateConnectedLevelChain,
  getAtmosphereInfo,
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
import { Scene4DEngine } from './engine/scene4D';
import { MenuScreen } from './components/MenuScreen';
import { GameHud } from './components/GameHud';
import { VirtualKeyboard } from './components/VirtualKeyboard';
import { WordOverlay4D } from './components/WordOverlay4D';
import { ChainSentenceRibbon } from './components/ChainSentenceRibbon';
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
  activeEnemyId: number | null;
  activeWordLabel: string;
  levelChainPhrases: string[];
  chainSlots: ChainPhraseSlot[];
  nextExpectedChainIndex: number;
  chainCombo: number;
  maxChainCombo: number;
  enemiesToSpawnInLevel: number;
  enemiesSpawnedInLevel: number;
  enemiesDefeatedInLevel: number;
  spawnTimer: number;
  spawnInterval: number;
  travelDurationSec: number;
  levelTransitionPending: boolean;
}

const ENEMY_SPAWN_X = 12.6;
const PLAYER_COLLISION_X = -6.7;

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
    activeEnemyId: null,
    activeWordLabel: '-',
    levelChainPhrases: [],
    chainSlots: [],
    nextExpectedChainIndex: 0,
    chainCombo: 0,
    maxChainCombo: 0,
    enemiesToSpawnInLevel: 4,
    enemiesSpawnedInLevel: 0,
    enemiesDefeatedInLevel: 0,
    spawnTimer: 0.05,
    spawnInterval: 5.0,
    travelDurationSec: 20.0,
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
  const atmo = getAtmosphereInfo(engine.mode, engine.level);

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
    chainCombo: engine.chainCombo,
    maxChainCombo: engine.maxChainCombo,
    chainSlots: engine.chainSlots.map((slot) => ({ ...slot })),
    atmosphereLabel: atmo.label,
  };
}

export default function App() {
  const engineRef = useRef<EngineState>(createInitialEngineState());
  const sceneEngineRef = useRef<Scene4DEngine | null>(null);
  const canvasMountRef = useRef<HTMLDivElement | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const levelTimerRef = useRef<number | null>(null);
  const storyTimerRef = useRef<number | null>(null);
  const storyCompleteTimerRef = useRef<number | null>(null);
  const storyFlashTimerRef = useRef<number | null>(null);

  const [status, setStatus] = useState<GameStatus>('menu');
  const [mode, setMode] = useState<GameMode>('sea');
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('cinematic4d');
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
  const [projectedLabels, setProjectedLabels] = useState<ProjectedEnemyLabel[]>([]);
  const [floatingScores, setFloatingScores] = useState<FloatingScoreBadge[]>([]);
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
    }, 2000);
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

  const refreshNextExpectedChainIndex = useCallback(() => {
    const eng = engineRef.current;
    const nextPending = eng.chainSlots.findIndex(
      (s) => s.status === 'pending' || s.status === 'active'
    );
    eng.nextExpectedChainIndex =
      nextPending === -1 ? eng.chainSlots.length : nextPending;
  }, []);

  const setupLevel = useCallback(
    (levelNum: number) => {
      const eng = engineRef.current;
      const clamped = Math.min(Math.max(1, levelNum), MAX_LEVEL);
      const cfg = getLevelConfig(clamped);
      const chainPhrases = generateConnectedLevelChain(
        eng.mode,
        clamped,
        cfg.enemiesCount
      );

      eng.level = clamped;
      eng.enemies = [];
      eng.activeEnemyId = null;
      eng.activeWordLabel = chainPhrases[0] || '-';
      eng.levelChainPhrases = chainPhrases;
      eng.chainSlots = chainPhrases.map((text, index) => ({
        index,
        text,
        status: index === 0 ? 'active' : 'pending',
      }));
      eng.nextExpectedChainIndex = 0;
      eng.enemiesToSpawnInLevel = chainPhrases.length;
      eng.enemiesSpawnedInLevel = 0;
      eng.enemiesDefeatedInLevel = 0;
      eng.spawnTimer = 0.05;
      eng.spawnInterval = cfg.spawnInterval;
      eng.travelDurationSec = cfg.travelDurationSec;
      eng.levelTransitionPending = false;

      sceneEngineRef.current?.clearDynamicActors();
      sceneEngineRef.current?.updateAtmosphere(clamped);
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
        mode: eng.mode === 'sea' ? 'Nelayan 4D (Laut)' : 'Angkasa 4D',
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
      showToast(`Level ${eng.level} · Rantai Baru`);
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
        SoundFX.typeCorrect(eng.chainCombo);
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
          showToast(`Level ${engineRef.current.level} · Rantai Kalimat Baru!`);
        }
      }, delayMs);
    },
    [finishGame, setupLevel, showToast, triggerStoryModal]
  );

  const defeatEnemy = useCallback(
    (enemy: EnemyEntity) => {
      const eng = engineRef.current;
      eng.activeEnemyId = null;
      enemy.isFalling = true;
      enemy.vy = 4.2;
      enemy.vz = -1.6;
      enemy.rotSpeed = (Math.random() > 0.5 ? 1 : -1) * 4.5;

      // Check whether this enemy matched the sequential connected chain
      const isChainMatch = enemy.chainIndex === eng.nextExpectedChainIndex;
      if (isChainMatch) {
        eng.chainCombo++;
        eng.maxChainCombo = Math.max(eng.maxChainCombo, eng.chainCombo);
      } else {
        eng.chainCombo = 1;
      }

      // Mark slot completed & highlight next phrase in chain
      if (eng.chainSlots[enemy.chainIndex]) {
        eng.chainSlots[enemy.chainIndex].status = 'completed';
      }
      refreshNextExpectedChainIndex();
      if (eng.chainSlots[eng.nextExpectedChainIndex]) {
        eng.chainSlots[eng.nextExpectedChainIndex].status = 'active';
        eng.activeWordLabel = eng.chainSlots[eng.nextExpectedChainIndex].text;
      } else {
        eng.activeWordLabel = '-';
      }

      // Trigger 4D visual & audio impacts
      sceneEngineRef.current?.triggerRecoil(isChainMatch ? 1.15 : 0.9);
      sceneEngineRef.current?.spawnShotFX(
        enemy.x,
        enemy.y,
        enemy.z,
        enemy.color,
        isChainMatch && eng.chainCombo >= 2
      );

      if (eng.mode === 'sea') {
        SoundFX.shootHarpoon();
      } else {
        SoundFX.shootLaser();
      }

      if (isChainMatch && eng.chainCombo >= 2) {
        window.setTimeout(() => SoundFX.chainConnect(eng.chainCombo), 70);
      } else {
        window.setTimeout(() => SoundFX.enemyFall(), 85);
      }

      const lengthBonus = enemy.word.length * 14;
      const elapsedSec = Math.max(0.6, (performance.now() - enemy.spawnedAt) / 1000);
      const speedBonus = Math.max(8, Math.round(75 / elapsedSec));
      const accuracyBonus =
        enemy.mistakes === 0 ? 30 : Math.max(0, 30 - enemy.mistakes * 8);
      const chainBonus = isChainMatch && eng.chainCombo >= 2 ? eng.chainCombo * 30 : 0;
      const totalEarned = lengthBonus + speedBonus + accuracyBonus + chainBonus;

      eng.score += totalEarned;
      eng.wordsCompleted++;
      eng.enemiesDefeatedInLevel++;

      sceneEngineRef.current?.spawnFloatingScore(
        enemy.x,
        enemy.y + 1.1,
        enemy.z,
        `+${totalEarned}`,
        chainBonus > 0 ? '#fde047' : '#67e8f9',
        chainBonus > 0 ? `Rantai ×${eng.chainCombo} (+${chainBonus})` : undefined
      );

      syncHud();

      if (eng.enemiesDefeatedInLevel >= eng.enemiesToSpawnInLevel) {
        const fullSentence = eng.levelChainPhrases.join(' ');
        showToast(`Kalimat Terhubung: "${fullSentence}"`);
        scheduleLevelAdvance(950);
      }
    },
    [refreshNextExpectedChainIndex, scheduleLevelAdvance, showToast, syncHud]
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
        // Prioritize the next connected phrase in sequence if it starts with `char`
        const nextChainCandidate = eng.enemies.find(
          (e) =>
            !e.isFalling &&
            e.chainIndex === eng.nextExpectedChainIndex &&
            e.word[0] === char
        );

        if (nextChainCandidate) {
          target = nextChainCandidate;
          eng.activeEnemyId = target.id;
        } else {
          const candidates = eng.enemies
            .filter((e) => !e.isFalling && e.word[0] === char)
            .sort((a, b) => a.chainIndex - b.chainIndex || a.x - b.x);
          if (candidates.length > 0) {
            target = candidates[0];
            eng.activeEnemyId = target.id;
          }
        }
      }

      if (target) {
        const expectedChar = target.word[target.typedIndex];
        if (char === expectedChar) {
          eng.correctKeystrokes++;
          target.typedIndex++;
          target.hitFlash = 1.0;
          eng.activeWordLabel = target.word;
          SoundFX.typeCorrect(eng.chainCombo);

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
    const seqIdx = eng.enemiesSpawnedInLevel;
    const word = eng.levelChainPhrases[seqIdx];
    if (!word) return;

    const tpl =
      eng.mode === 'sea'
        ? getSeaCreatureByWordLength(word.length)
        : getSpaceEnemyByWordLength(word.length);

    // 3D world coordinates: Boat/Ship sits at x = -8.6; enemies enter from x = +12.5
    // Stagger depth (z) and vertical lanes (y) so word badges stay crystal clear and separated
    const laneMod = seqIdx % 3;
    const baseZ = laneMod === 0 ? 1.5 : laneMod === 1 ? -0.4 : -2.2;
    let baseY: number;

    if (eng.mode === 'sea') {
      // Swim below ocean surface (water surface is at Y = 2.0)
      const seaLanes = [-0.4, -2.5, -4.1];
      baseY = seaLanes[laneMod] + (Math.random() - 0.5) * 0.45;
    } else {
      const spaceLanes = [2.6, 0.2, -2.3];
      baseY = spaceLanes[laneMod] + (Math.random() - 0.5) * 0.55;
    }

    // Kecepatan dihitung tepat agar durasi dari muncul sampai menabrak pemain = travelDurationSec (20s di Lv 1, -0,01s/level)
    const travelDistance = Math.max(4, ENEMY_SPAWN_X - (PLAYER_COLLISION_X + tpl.radius));
    const exactSpeed = travelDistance / eng.travelDurationSec;

    eng.enemies.push({
      id: Date.now() + Math.random(),
      chainIndex: seqIdx,
      word: word.toLowerCase(),
      typedIndex: 0,
      mistakes: 0,
      x: ENEMY_SPAWN_X,
      y: baseY,
      z: baseZ,
      baseY,
      baseZ,
      speed: exactSpeed,
      radius: tpl.radius,
      scale3D: tpl.scale3D,
      type: tpl.type,
      color: tpl.color,
      accent: tpl.accent,
      bobPhase: Math.random() * Math.PI * 2,
      isFalling: false,
      vy: 0,
      vz: 0,
      rotationX: 0,
      rotationY: 0,
      rotationZ: 0,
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

      if (eng.enemiesSpawnedInLevel < eng.enemiesToSpawnInLevel) {
        eng.spawnTimer -= dt;
        const activeCount = eng.enemies.filter((e) => !e.isFalling).length;
        if (eng.spawnTimer <= 0 && activeCount < 6) {
          spawnEnemy();
          eng.spawnTimer = eng.spawnInterval;
        }
      }

      for (let i = eng.enemies.length - 1; i >= 0; i--) {
        const e = eng.enemies[i];
        e.bobPhase += dt * 2.8;
        if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt * 5);
        if (e.shakeTimer > 0) e.shakeTimer = Math.max(0, e.shakeTimer - dt);

        if (e.isFalling) {
          e.vy -= 14.5 * dt;
          e.y += e.vy * dt;
          e.z += e.vz * dt;
          e.x += 1.2 * dt;
          e.rotationZ += e.rotSpeed * dt;
          e.rotationX += e.rotSpeed * 0.65 * dt;
          if (e.y < -12) {
            eng.enemies.splice(i, 1);
          }
          continue;
        }

        e.x -= e.speed * dt;
        e.y = e.baseY + Math.sin(e.bobPhase) * 0.28;
        e.z = e.baseZ + Math.cos(e.bobPhase * 0.7) * 0.18;

        // Collision threshold near player hero (x = -8.6)
        if (e.x - e.radius <= PLAYER_COLLISION_X) {
          if (eng.activeEnemyId === e.id) {
            eng.activeEnemyId = null;
            eng.activeWordLabel = 'Awas!';
          }

          if (eng.chainSlots[e.chainIndex]) {
            eng.chainSlots[e.chainIndex].status = 'missed';
          }
          eng.chainCombo = 0;
          refreshNextExpectedChainIndex();
          if (eng.chainSlots[eng.nextExpectedChainIndex]) {
            eng.chainSlots[eng.nextExpectedChainIndex].status = 'active';
          }

          const hitY = e.y;
          const hitZ = e.z;
          eng.enemies.splice(i, 1);
          eng.lives--;

          sceneEngineRef.current?.triggerScreenShake(1.1);
          sceneEngineRef.current?.spawnBurstParticles(-7.0, hitY, hitZ, '#ef4444', 24);
          sceneEngineRef.current?.spawnFloatingScore(
            -6.8,
            hitY + 1.1,
            hitZ,
            '-1 Nyawa!',
            '#fb7185'
          );
          SoundFX.hitPlayer();
          syncHud();

          if (eng.lives <= 0) {
            finishGame(false);
            return;
          }

          eng.enemiesDefeatedInLevel++;
          if (eng.enemiesDefeatedInLevel >= eng.enemiesToSpawnInLevel && eng.lives > 0) {
            scheduleLevelAdvance(450);
          }
        }
      }
    },
    [
      finishGame,
      refreshNextExpectedChainIndex,
      scheduleLevelAdvance,
      spawnEnemy,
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
      eng.chainCombo = 0;
      eng.maxChainCombo = 0;
      eng.startTime = performance.now();
      eng.pausedTimeAccum = 0;
      eng.status = 'playing';

      syncStoryChallenge(null);
      setIsVictory(false);
      setProjectedLabels([]);
      setFloatingScores([]);
      setStatus('playing');

      if ('ontouchstart' in window || window.innerWidth < 768) {
        setShowVirtualKeyboard(true);
      }

      setupLevel(startLv);
      showToast(`Level ${startLv} · Ketik 2 Kata Terhubung!`);
    },
    [clearPendingTimers, mode, playerName, setupLevel, showToast, syncStoryChallenge]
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
        mode: eng.mode === 'sea' ? 'Nelayan 4D (Laut)' : 'Angkasa 4D',
        level: eng.level,
        score: eng.score,
        accuracy: snap.accuracy,
        kpm: snap.kpm,
      });
      setHistory(updatedHistory);
    }

    eng.status = 'menu';
    syncStoryChallenge(null);
    setProjectedLabels([]);
    setFloatingScores([]);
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

  const handleCameraPresetChange = useCallback((preset: CameraPreset) => {
    setCameraPreset(preset);
    sceneEngineRef.current?.setCameraPreset(preset);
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

  // Mount & manage the 4D Three.js WebGL Engine inside its isolated container
  const isInGameView = status !== 'menu';
  useEffect(() => {
    if (!isInGameView) return;
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    const sceneEngine = new Scene4DEngine(mountEl);
    sceneEngine.setMode(engineRef.current.mode, engineRef.current.level);
    sceneEngine.setCameraPreset(cameraPreset);
    sceneEngineRef.current = sceneEngine;

    const handleResize = () => sceneEngine.resize();
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(handleResize);
      ro.observe(mountEl);
    }
    window.addEventListener('resize', handleResize);

    // Software-WebGL-safe continuous loop with fenceSync afterDraw pacing
    let frameId = 0;
    let disposed = false;
    let lastTimestamp = performance.now();

    const afterDraw = (cb: () => void) => {
      const gl = sceneEngine.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (sync && state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastTimestamp) / 1000, 0.05);
      lastTimestamp = now;

      const eng = engineRef.current;
      const playing = eng.status === 'playing';
      if (playing) {
        updateGame(dt);
      }

      const { labels, scores } = sceneEngine.updateAndRender(
        dt,
        eng.enemies,
        eng.activeEnemyId,
        eng.nextExpectedChainIndex,
        eng.chainCombo,
        playing
      );

      setProjectedLabels(labels);
      setFloatingScores(scores);

      if (sceneEngine.isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    frameId = window.requestAnimationFrame(tick);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      if (ro) ro.disconnect();
      sceneEngine.dispose();
      sceneEngineRef.current = null;
    };
    // Mount once per gameplay session; mode/level/camera updates flow via refs & methods
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isInGameView]);

  // Sync camera preset changes cleanly into active engine
  useEffect(() => {
    sceneEngineRef.current?.setCameraPreset(cameraPreset);
  }, [cameraPreset]);

  // Trigger resize when virtual keyboard toggles
  useEffect(() => {
    if (isInGameView) {
      const id = window.setTimeout(() => sceneEngineRef.current?.resize(), 30);
      return () => window.clearTimeout(id);
    }
  }, [showVirtualKeyboard, isInGameView]);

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

          <main
            onPointerMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
              const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
              sceneEngineRef.current?.setPointerOffset(nx, ny);
            }}
            onPointerLeave={() => {
              sceneEngineRef.current?.setPointerOffset(0, 0);
            }}
            className="flex-1 relative w-full overflow-hidden bg-slate-950"
          >
            {/* Dedicated isolated WebGL canvas mount container */}
            <div ref={canvasMountRef} className="absolute inset-0 w-full h-full" />

            {/* Crisp 3D-projected semantic DOM word badges & score popups */}
            <WordOverlay4D labels={projectedLabels} floatingScores={floatingScores} />

            {/* Floating Toast Notification */}
            <div
              aria-live="polite"
              className={`pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 px-5 py-2 rounded-2xl bg-amber-400 text-slate-950 font-display font-bold text-sm sm:text-base shadow-lg transition-opacity duration-200 z-30 max-w-[92vw] text-center ${
                toastMsg ? 'opacity-100' : 'opacity-0'
              }`}
            >
              {toastMsg ?? ''}
            </div>

            {/* Collapsible Connected Sentence Ribbon & 4D Camera Dock */}
            <ChainSentenceRibbon
              slots={hud.chainSlots}
              chainCombo={hud.chainCombo}
              atmosphereLabel={hud.atmosphereLabel}
              cameraPreset={cameraPreset}
              onCameraPresetChange={handleCameraPresetChange}
            />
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
