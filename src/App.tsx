import { useCallback, useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar } from '@capacitor/status-bar';
import { WifiOff } from 'lucide-react';
import { CharacterSelect } from './components/CharacterSelect';
import { CommandListModal } from './components/CommandListModal';
import { FighterHUD } from './components/FighterHUD';
import { PrivacyPolicyModal } from './components/PrivacyPolicyModal';
import { RewardedAdModal } from './components/RewardedAdModal';
import { RewardsAchievementsModal } from './components/RewardsAchievementsModal';
import { SettingsModal } from './components/SettingsModal';
import { SplashScreenOverlay } from './components/SplashScreenOverlay';
import { StoreModal } from './components/StoreModal';
import { TitleScreen } from './components/TitleScreen';
import { adMobService } from './game/admob';
import { CosmeticSlot } from './game/catalog';
import {
  BattleHudSnapshot,
  Difficulty,
  FightingGameEngine,
  GameScreenMode,
  PlayMode,
} from './game/engine';
import { FIGHTERS, STAGES, StageId } from './game/fighters';
import { soundEngine } from './game/sound';
import {
  GameSettings,
  SaveData,
  applyMatchOutcome,
  claimAchievementReward,
  claimDailyReward,
  equipCosmeticForFighter,
  getEquippedCosmetics,
  loadSaveData,
  persistSaveData,
  purchaseCosmetic,
  purchaseFighter,
  resetAllSaveData,
} from './game/storage';
import { useOnlineStatus, usePWAInstall } from './hooks/usePWAInstall';

interface TournamentBout {
  fighterId: string;
  stageId: StageId;
}

const INITIAL_HUD: BattleHudSnapshot = {
  roundNumber: 1,
  timer: 60,
  phase: 'intro',
  bannerText: '',
  bannerSubtext: '',
  winnerSide: 0,
  isMatchOver: false,
  paused: false,
  hitFlash: 0,
  playMode: 'arcade',
  stageId: STAGES[0].id,
  stageName: STAGES[0].name,
  fps: 60,
  qualityTier: 'high',
  matchGoldCollected: 0,
  matchPointsCollected: 0,
  matchXpCollected: 0,
  matchItemsCollected: 0,
  matchThrowsLanded: 0,
  pickupToast: '',
  p1: {
    id: FIGHTERS[0].id,
    name: FIGHTERS[0].name,
    title: FIGHTERS[0].title,
    styleLabel: FIGHTERS[0].styleLabel,
    hp: 100,
    maxHp: 100,
    trailHp: 100,
    roundsWon: 0,
    comboCount: 0,
    maxCombo: 0,
    hitsLanded: 0,
    lastMoveName: '',
    hitCallout: '',
    guarding: false,
    rageReady: false,
    rageMeter: 0,
    accentColor: FIGHTERS[0].palette.primary,
  },
  p2: {
    id: FIGHTERS[1].id,
    name: FIGHTERS[1].name,
    title: FIGHTERS[1].title,
    styleLabel: FIGHTERS[1].styleLabel,
    hp: 100,
    maxHp: 100,
    trailHp: 100,
    roundsWon: 0,
    comboCount: 0,
    maxCombo: 0,
    hitsLanded: 0,
    lastMoveName: '',
    hitCallout: '',
    guarding: false,
    rageReady: false,
    rageMeter: 0,
    accentColor: FIGHTERS[1].palette.primary,
  },
};

function buildTournamentLadder(playerId: string, startingStage: StageId): TournamentBout[] {
  const rivals = FIGHTERS.filter((f) => f.id !== playerId);
  const orderedRivals = [
    ...rivals.filter((f) => f.id !== 'kane' && f.id !== 'eltigre'),
    ...rivals.filter((f) => f.id === 'eltigre' || f.id === 'kane'),
  ];
  const finalRivals = orderedRivals.length >= 4 ? orderedRivals.slice(0, 4) : FIGHTERS.slice(0, 4);

  const otherStages = STAGES.filter((s) => s.id !== startingStage).map((s) => s.id);
  const stageOrder: StageId[] = [startingStage, ...otherStages.slice(0, 3)];

  return stageOrder.map((st, idx) => ({
    fighterId: finalRivals[idx % finalRivals.length].id,
    stageId: st,
  }));
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<FightingGameEngine | null>(null);
  const matchOutcomeRecordedRef = useRef(false);

  const [saveData, setSaveData] = useState<SaveData>(() => loadSaveData());
  const saveDataRef = useRef<SaveData>(saveData);
  saveDataRef.current = saveData;

  const [screen, setScreen] = useState<GameScreenMode>('title');
  const [playMode, setPlayMode] = useState<PlayMode>('arcade');
  const [difficulty, setDifficulty] = useState<Difficulty>(() => loadSaveData().settings.difficulty);
  const [p1Id, setP1Id] = useState<string>(() => loadSaveData().settings.lastP1Id);
  const [p2Id, setP2Id] = useState<string>(() => loadSaveData().settings.lastP2Id);
  const [stageId, setStageId] = useState<StageId>(() => loadSaveData().settings.lastStageId);
  const [useRageBoost, setUseRageBoost] = useState(false);

  const [tournamentStep, setTournamentStep] = useState(0);
  const [tournamentLadder, setTournamentLadder] = useState<TournamentBout[]>([]);

  const [hud, setHud] = useState<BattleHudSnapshot>(INITIAL_HUD);
  const [showSplash, setShowSplash] = useState(true);
  const [showMoves, setShowMoves] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [showStore, setShowStore] = useState(false);
  const [showRewards, setShowRewards] = useState(false);
  const [showPad, setShowPad] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);

  const [earnedCoinsThisMatch, setEarnedCoinsThisMatch] = useState(0);
  const [earnedPointsThisMatch, setEarnedPointsThisMatch] = useState(0);
  const [earnedXpThisMatch, setEarnedXpThisMatch] = useState(0);
  const [levelsGainedThisMatch, setLevelsGainedThisMatch] = useState(0);
  const [doubleRewardClaimed, setDoubleRewardClaimed] = useState(false);
  const [webAdState, setWebAdState] = useState<{
    rewardLabel: string;
    resolve: (ok: boolean) => void;
  } | null>(null);

  const { isInstallable, isInstalled, install } = usePWAInstall();
  const isOnline = useOnlineStatus();
  const isNativeAndroid = Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';

  useEffect(() => {
    const checkTouch = () => {
      const hasTouch =
        window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
      setIsTouchDevice(hasTouch);
    };
    checkTouch();
    window.addEventListener('resize', checkTouch);
    return () => window.removeEventListener('resize', checkTouch);
  }, []);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;
    const engine = new FightingGameEngine(
      mount,
      (snapshot) => setHud(snapshot),
      (lost) => setContextLost(lost),
    );
    engineRef.current = engine;

    const initial = loadSaveData();
    engine.setGraphicsQuality(initial.settings.graphicsQuality);
    engine.setStage(initial.settings.lastStageId);
    engine.setFighters(
      initial.settings.lastP1Id,
      initial.settings.lastP2Id,
      getEquippedCosmetics(initial.progress, initial.settings.lastP1Id),
      getEquippedCosmetics(initial.progress, initial.settings.lastP2Id),
    );

    soundEngine.setMuted(initial.settings.muted);
    soundEngine.setSfxVolume(initial.settings.sfxVolume);
    soundEngine.setMusicVolume(initial.settings.musicVolume);
    soundEngine.setVibrationEnabled(initial.settings.vibration);
    soundEngine.setMusicTrack('menu');

    adMobService.initialize().catch(() => {});
    if (Capacitor.isNativePlatform()) {
      SplashScreen.hide().catch(() => {});
      StatusBar.hide().catch(() => {});
    }

    return () => {
      engine.dispose();
      engineRef.current = null;
      soundEngine.setMusicTrack('none');
    };
  }, []);

  // Manage AdMob bottom banner visibility (shown on Menu/Select/MatchEnd, hidden during active combat)
  useEffect(() => {
    const bannerAllowed =
      screen === 'title' || screen === 'select' || (screen === 'playing' && hud.isMatchOver);
    if (bannerAllowed) {
      adMobService.showBanner().catch(() => {});
    } else {
      adMobService.hideBanner().catch(() => {});
    }
  }, [screen, hud.isMatchOver]);

  // Manage Dynamic Stage-Specific Background Music
  useEffect(() => {
    if (screen === 'title' || screen === 'select') {
      soundEngine.setMusicTrack('menu');
    } else if (screen === 'playing') {
      if (hud.isMatchOver) {
        soundEngine.setMusicTrack('victory');
      } else if (!hud.paused) {
        soundEngine.setMusicTrack('combat', hud.stageId);
      }
    }
  }, [screen, hud.isMatchOver, hud.paused, hud.stageId]);

  // Record match progress locally once when match ends
  useEffect(() => {
    if (screen === 'playing' && hud.isMatchOver && !matchOutcomeRecordedRef.current) {
      matchOutcomeRecordedRef.current = true;
      const won = hud.winnerSide === 1;
      const outcome = applyMatchOutcome(saveDataRef.current, {
        won,
        fighterId: p1Id,
        stageId: hud.stageId,
        maxCombo: hud.p1.maxCombo,
        playMode,
        difficulty,
        stageGoldCollected: hud.matchGoldCollected,
        stagePointsCollected: hud.matchPointsCollected,
        stageXpCollected: hud.matchXpCollected,
        itemsCollectedCount: hud.matchItemsCollected,
        throwsLanded: hud.matchThrowsLanded,
        tournamentGrandWin: playMode === 'tournament' && won && tournamentStep === 3,
      });
      setSaveData(outcome.next);
      setEarnedCoinsThisMatch(outcome.earnedCoins);
      setEarnedPointsThisMatch(outcome.earnedPoints);
      setEarnedXpThisMatch(outcome.earnedXp);
      setLevelsGainedThisMatch(outcome.levelsGained);
    }
  }, [
    screen,
    hud.isMatchOver,
    hud.winnerSide,
    hud.p1.maxCombo,
    hud.stageId,
    hud.matchGoldCollected,
    hud.matchPointsCollected,
    hud.matchXpCollected,
    hud.matchItemsCollected,
    hud.matchThrowsLanded,
    p1Id,
    playMode,
    difficulty,
    tournamentStep,
  ]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        screen === 'title' &&
        !showMoves &&
        !showSettings &&
        !showPrivacy &&
        !showStore &&
        !showRewards &&
        !showSplash &&
        (e.code === 'Enter' || e.code === 'Space')
      ) {
        e.preventDefault();
        soundEngine.unlock();
        soundEngine.playMenuConfirm();
        setScreen('select');
        engineRef.current?.setScreenMode('select');
      } else if (screen === 'playing' && e.code === 'KeyM' && !showStore && !showRewards) {
        setShowMoves((prev) => {
          const next = !prev;
          engineRef.current?.setPaused(next);
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen, showMoves, showSettings, showPrivacy, showStore, showRewards, showSplash]);

  const updateSettings = useCallback((partial: Partial<GameSettings>) => {
    setSaveData((prev) => {
      const nextSettings: GameSettings = { ...prev.settings, ...partial };
      const next: SaveData = { ...prev, settings: nextSettings };
      persistSaveData(next);

      soundEngine.setMuted(nextSettings.muted);
      soundEngine.setSfxVolume(nextSettings.sfxVolume);
      soundEngine.setMusicVolume(nextSettings.musicVolume);
      soundEngine.setVibrationEnabled(nextSettings.vibration);

      if (partial.graphicsQuality !== undefined) {
        engineRef.current?.setGraphicsQuality(partial.graphicsQuality);
      }
      return next;
    });
  }, []);

  const handleResetProgress = () => {
    const fresh = resetAllSaveData();
    setSaveData(fresh);
    setP1Id(fresh.settings.lastP1Id);
    setP2Id(fresh.settings.lastP2Id);
    setStageId(fresh.settings.lastStageId);
    setDifficulty(fresh.settings.difficulty);
    soundEngine.setMuted(fresh.settings.muted);
    soundEngine.setSfxVolume(fresh.settings.sfxVolume);
    soundEngine.setMusicVolume(fresh.settings.musicVolume);
    soundEngine.setVibrationEnabled(fresh.settings.vibration);
    engineRef.current?.setGraphicsQuality(fresh.settings.graphicsQuality);
    engineRef.current?.setStage(fresh.settings.lastStageId);
    engineRef.current?.setFighters(fresh.settings.lastP1Id, fresh.settings.lastP2Id, {}, {});
  };

  const requestWebAdModal = (rewardLabel: string) =>
    new Promise<boolean>((resolve) => {
      setWebAdState({ rewardLabel, resolve });
    });

  const handleWatchTitleRewardedAd = async () => {
    soundEngine.unlock();
    const res = await adMobService.showRewardedAd(() =>
      requestWebAdModal('+150 Arena Gold & +1 Rage Start Charge'),
    );
    if (res.rewarded) {
      soundEngine.playVictory();
      const cur = saveDataRef.current;
      const next: SaveData = {
        ...cur,
        progress: {
          ...cur.progress,
          coins: cur.progress.coins + 150,
          rageBoostCharges: cur.progress.rageBoostCharges + 1,
        },
      };
      persistSaveData(next);
      setSaveData(next);
    }
  };

  const handleDoubleRewardAd = async () => {
    if (doubleRewardClaimed || earnedCoinsThisMatch <= 0) return;
    const bonus = earnedCoinsThisMatch;
    const res = await adMobService.showRewardedAd(() =>
      requestWebAdModal(`+${bonus} Bonus Match Gold`),
    );
    if (res.rewarded) {
      soundEngine.playVictory();
      setDoubleRewardClaimed(true);
      setEarnedCoinsThisMatch((c) => c + bonus);
      const cur = saveDataRef.current;
      const next: SaveData = {
        ...cur,
        progress: {
          ...cur.progress,
          coins: cur.progress.coins + bonus,
        },
      };
      persistSaveData(next);
      setSaveData(next);
    }
  };

  const handleEnterSelect = () => {
    soundEngine.unlock();
    soundEngine.playMenuConfirm();
    setScreen('select');
    engineRef.current?.setScreenMode('select');
  };

  const handleSelectP1 = (id: string) => {
    soundEngine.unlock();
    soundEngine.playMenuMove();
    setP1Id(id);
    updateSettings({ lastP1Id: id });
    const p = saveDataRef.current.progress;
    engineRef.current?.setFighters(
      id,
      p2Id,
      getEquippedCosmetics(p, id),
      getEquippedCosmetics(p, p2Id),
    );
  };

  const handleSelectP2 = (id: string) => {
    soundEngine.unlock();
    soundEngine.playMenuMove();
    setP2Id(id);
    updateSettings({ lastP2Id: id });
    const p = saveDataRef.current.progress;
    engineRef.current?.setFighters(
      p1Id,
      id,
      getEquippedCosmetics(p, p1Id),
      getEquippedCosmetics(p, id),
    );
  };

  const handleSelectStage = (id: StageId) => {
    soundEngine.unlock();
    soundEngine.playMenuMove();
    setStageId(id);
    updateSettings({ lastStageId: id });
    engineRef.current?.setStage(id);
  };

  const handleToggleRageBoost = () => {
    if (useRageBoost) {
      setUseRageBoost(false);
      return;
    }
    if (saveData.progress.rageBoostCharges > 0 || saveData.progress.coins >= 50) {
      soundEngine.playMenuConfirm();
      setUseRageBoost(true);
    }
  };

  const consumeRageBoostIfActive = (): boolean => {
    if (!useRageBoost) return false;
    const cur = saveDataRef.current;
    let startingWithRage = false;
    if (cur.progress.rageBoostCharges > 0) {
      startingWithRage = true;
      const next: SaveData = {
        ...cur,
        progress: {
          ...cur.progress,
          rageBoostCharges: Math.max(0, cur.progress.rageBoostCharges - 1),
        },
      };
      persistSaveData(next);
      setSaveData(next);
    } else if (cur.progress.coins >= 50) {
      startingWithRage = true;
      const next: SaveData = {
        ...cur,
        progress: {
          ...cur.progress,
          coins: cur.progress.coins - 50,
        },
      };
      persistSaveData(next);
      setSaveData(next);
    }
    setUseRageBoost(false);
    return startingWithRage;
  };

  const resetMatchUiCounters = () => {
    matchOutcomeRecordedRef.current = false;
    setEarnedCoinsThisMatch(0);
    setEarnedPointsThisMatch(0);
    setEarnedXpThisMatch(0);
    setLevelsGainedThisMatch(0);
    setDoubleRewardClaimed(false);
    setScreen('playing');
    setShowMoves(false);
    setShowSettings(false);
  };

  const handleStartFight = () => {
    soundEngine.unlock();
    soundEngine.playMenuConfirm();

    const startingWithRage = consumeRageBoostIfActive();
    resetMatchUiCounters();

    const p = saveDataRef.current.progress;
    if (playMode === 'tournament') {
      const ladder = buildTournamentLadder(p1Id, stageId);
      setTournamentLadder(ladder);
      setTournamentStep(0);
      const first = ladder[0];
      setP2Id(first.fighterId);
      setStageId(first.stageId);
      engineRef.current?.startMatch(
        'tournament',
        difficulty,
        p1Id,
        first.fighterId,
        first.stageId,
        startingWithRage,
        getEquippedCosmetics(p, p1Id),
        getEquippedCosmetics(p, first.fighterId),
      );
      return;
    }

    engineRef.current?.startMatch(
      playMode,
      difficulty,
      p1Id,
      p2Id,
      stageId,
      startingWithRage,
      getEquippedCosmetics(p, p1Id),
      getEquippedCosmetics(p, p2Id),
    );
  };

  const handleNextTournamentMatch = () => {
    soundEngine.unlock();
    soundEngine.playMenuConfirm();
    const nextStep = Math.min(3, tournamentStep + 1);
    const bout = tournamentLadder[nextStep] || { fighterId: p2Id, stageId };
    resetMatchUiCounters();
    setTournamentStep(nextStep);
    setP2Id(bout.fighterId);
    setStageId(bout.stageId);

    const p = saveDataRef.current.progress;
    engineRef.current?.startMatch(
      'tournament',
      difficulty,
      p1Id,
      bout.fighterId,
      bout.stageId,
      false,
      getEquippedCosmetics(p, p1Id),
      getEquippedCosmetics(p, bout.fighterId),
    );
  };

  const handleRematch = () => {
    if (
      playMode === 'tournament' &&
      !(hud.winnerSide === 1 && tournamentStep === 3) &&
      tournamentLadder[tournamentStep]
    ) {
      soundEngine.unlock();
      soundEngine.playMenuConfirm();
      const bout = tournamentLadder[tournamentStep];
      resetMatchUiCounters();
      const p = saveDataRef.current.progress;
      engineRef.current?.startMatch(
        'tournament',
        difficulty,
        p1Id,
        bout.fighterId,
        bout.stageId,
        false,
        getEquippedCosmetics(p, p1Id),
        getEquippedCosmetics(p, bout.fighterId),
      );
      return;
    }
    handleStartFight();
  };

  const handleBackToTitle = () => {
    soundEngine.playMenuMove();
    setScreen('title');
    setShowMoves(false);
    setShowSettings(false);
    engineRef.current?.setScreenMode('title');
  };

  const handleGoToSelect = () => {
    soundEngine.playMenuMove();
    setScreen('select');
    setShowMoves(false);
    setShowSettings(false);
    engineRef.current?.setScreenMode('select');
  };

  const handleBuyFighter = (fighterId: string, currency: 'gold' | 'points') => {
    const res = purchaseFighter(saveDataRef.current, fighterId, currency);
    if (res.success) {
      soundEngine.playPurchase();
      setSaveData(res.next);
      setP1Id(fighterId);
      updateSettings({ lastP1Id: fighterId });
      engineRef.current?.setFighters(
        fighterId,
        p2Id,
        getEquippedCosmetics(res.next.progress, fighterId),
        getEquippedCosmetics(res.next.progress, p2Id),
      );
    }
  };

  const handleBuyCosmetic = (itemId: string, currency: 'gold' | 'points') => {
    const res = purchaseCosmetic(saveDataRef.current, itemId, currency);
    if (res.success) {
      soundEngine.playPurchase();
      setSaveData(res.next);
    }
  };

  const handleEquipCosmetic = (fighterId: string, slot: CosmeticSlot, itemId: string) => {
    soundEngine.playMenuConfirm();
    const next = equipCosmeticForFighter(saveDataRef.current, fighterId, slot, itemId);
    setSaveData(next);
    engineRef.current?.setFighters(
      p1Id,
      p2Id,
      getEquippedCosmetics(next.progress, p1Id),
      getEquippedCosmetics(next.progress, p2Id),
    );
  };

  const handleClaimDaily = () => {
    const res = claimDailyReward(saveDataRef.current);
    if (res.claimedStep) {
      soundEngine.playPurchase();
      setSaveData(res.next);
    }
  };

  const handleClaimAchievement = (id: string) => {
    const res = claimAchievementReward(saveDataRef.current, id);
    if (res.claimed) {
      soundEngine.playPurchase();
      setSaveData(res.next);
    }
  };

  const showTouchControls =
    saveData.settings.touchControlsMode === 'always' ||
    (saveData.settings.touchControlsMode === 'auto' && isTouchDevice);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#07080d]">
      {/* Isolated empty WebGL mount container */}
      <div ref={canvasMountRef} className="absolute inset-0 w-full h-full" />

      {showSplash && <SplashScreenOverlay onDone={() => setShowSplash(false)} />}

      {!isOnline && (
        <div className="fixed top-2 left-1/2 -translate-x-1/2 z-40 flex items-center gap-1.5 rounded-md bg-amber-600/95 px-3 py-1 text-[11px] font-semibold text-white shadow-lg">
          <WifiOff className="w-3.5 h-3.5" />
          <span>Offline Mode · Playing Local Build</span>
        </div>
      )}

      {contextLost && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#07080d]/95 text-center p-6">
          <div className="max-w-sm">
            <h2 className="font-display text-2xl font-bold text-white mb-2">
              Graphics Context Restoring
            </h2>
            <p className="text-sm text-stone-400">
              WebGL rendering was interrupted. Waiting for GPU recovery.
            </p>
          </div>
        </div>
      )}

      {screen === 'title' && (
        <TitleScreen
          playMode={playMode}
          onSelectMode={(m) => {
            soundEngine.unlock();
            soundEngine.playMenuMove();
            setPlayMode(m);
          }}
          onEnterSelect={handleEnterSelect}
          onOpenStore={() => {
            soundEngine.unlock();
            soundEngine.playMenuConfirm();
            setShowStore(true);
          }}
          onOpenRewards={() => {
            soundEngine.unlock();
            soundEngine.playMenuConfirm();
            setShowRewards(true);
          }}
          onOpenMoves={() => {
            soundEngine.unlock();
            soundEngine.playMenuMove();
            setShowMoves(true);
          }}
          onOpenSettings={() => {
            soundEngine.unlock();
            soundEngine.playMenuMove();
            setShowSettings(true);
          }}
          onOpenPrivacy={() => {
            soundEngine.unlock();
            soundEngine.playMenuMove();
            setShowPrivacy(true);
          }}
          onWatchRewardedAd={handleWatchTitleRewardedAd}
          progress={saveData.progress}
          muted={saveData.settings.muted}
          onToggleMute={() => updateSettings({ muted: !saveData.settings.muted })}
          canInstallPwa={isInstallable && !isInstalled}
          onInstallPwa={() => {
            install().catch(() => {});
          }}
          isNativeAndroid={isNativeAndroid}
        />
      )}

      {screen === 'select' && (
        <CharacterSelect
          playMode={playMode}
          difficulty={difficulty}
          onChangeDifficulty={(d) => {
            soundEngine.playMenuMove();
            setDifficulty(d);
            updateSettings({ difficulty: d });
          }}
          p1Id={p1Id}
          p2Id={p2Id}
          stageId={stageId}
          progress={saveData.progress}
          rageBoostCharges={saveData.progress.rageBoostCharges}
          useRageBoost={useRageBoost}
          onToggleRageBoost={handleToggleRageBoost}
          onSelectP1={handleSelectP1}
          onSelectP2={handleSelectP2}
          onSelectStage={handleSelectStage}
          onOpenStore={() => {
            soundEngine.unlock();
            soundEngine.playMenuConfirm();
            setShowStore(true);
          }}
          onBack={handleBackToTitle}
          onStartFight={handleStartFight}
          isNativeAndroid={isNativeAndroid}
        />
      )}

      {screen === 'playing' && (
        <FighterHUD
          hud={hud}
          muted={saveData.settings.muted}
          showPad={showPad}
          showTouchControls={showTouchControls}
          showFps={saveData.settings.showFps}
          earnedCoinsThisMatch={earnedCoinsThisMatch}
          earnedPointsThisMatch={earnedPointsThisMatch}
          earnedXpThisMatch={earnedXpThisMatch}
          levelsGainedThisMatch={levelsGainedThisMatch}
          tournamentStep={tournamentStep}
          doubleRewardClaimed={doubleRewardClaimed}
          onTogglePad={() => setShowPad((p) => !p)}
          onToggleMute={() => updateSettings({ muted: !saveData.settings.muted })}
          onTogglePause={() => engineRef.current?.setPaused(!hud.paused)}
          onOpenMoves={() => {
            setShowMoves(true);
            engineRef.current?.setPaused(true);
          }}
          onOpenSettings={() => {
            setShowSettings(true);
            engineRef.current?.setPaused(true);
          }}
          onRematch={handleRematch}
          onNextTournamentMatch={handleNextTournamentMatch}
          onDoubleRewardAd={handleDoubleRewardAd}
          onCharacterSelect={handleGoToSelect}
          onQuitTitle={handleBackToTitle}
          onTouchMoveState={(state) =>
            engineRef.current?.setTouchMoveState(state.moveX, state.crouch, state.guard)
          }
          onTouchSidestep={(dir) => engineRef.current?.triggerTouchSidestep(dir)}
          onTouchAction={(act) => engineRef.current?.triggerTouchAction(1, act)}
        />
      )}

      {showStore && (
        <StoreModal
          progress={saveData.progress}
          activeFighterId={p1Id}
          onSelectActiveFighter={handleSelectP1}
          onBuyFighter={handleBuyFighter}
          onBuyCosmetic={handleBuyCosmetic}
          onEquipCosmetic={handleEquipCosmetic}
          onWatchRewardedAd={handleWatchTitleRewardedAd}
          onClose={() => setShowStore(false)}
        />
      )}

      {showRewards && (
        <RewardsAchievementsModal
          progress={saveData.progress}
          onClaimDaily={handleClaimDaily}
          onClaimAchievement={handleClaimAchievement}
          onClose={() => setShowRewards(false)}
        />
      )}

      {showMoves && (
        <CommandListModal
          p1Id={p1Id}
          p2Id={p2Id}
          onClose={() => {
            setShowMoves(false);
            if (screen === 'playing' && !showSettings) {
              engineRef.current?.setPaused(false);
            }
          }}
        />
      )}

      {showSettings && (
        <SettingsModal
          settings={saveData.settings}
          progress={saveData.progress}
          onUpdateSettings={updateSettings}
          onResetProgress={handleResetProgress}
          onOpenPrivacy={() => setShowPrivacy(true)}
          canInstallPwa={isInstallable && !isInstalled}
          onInstallPwa={() => {
            install().catch(() => {});
          }}
          onClose={() => {
            setShowSettings(false);
            if (screen === 'playing' && !showMoves) {
              engineRef.current?.setPaused(false);
            }
          }}
        />
      )}

      {showPrivacy && <PrivacyPolicyModal onClose={() => setShowPrivacy(false)} />}

      {webAdState && (
        <RewardedAdModal
          rewardLabel={webAdState.rewardLabel}
          onComplete={() => {
            const done = webAdState.resolve;
            setWebAdState(null);
            done(true);
          }}
          onCancel={() => {
            const done = webAdState.resolve;
            setWebAdState(null);
            done(false);
          }}
        />
      )}
    </main>
  );
}
