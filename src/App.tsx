import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar } from '@capacitor/status-bar';
import { WifiOff } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SplashScreenOverlay } from './components/SplashScreenOverlay';
import { TitleScreen } from './components/TitleScreen';

const CharacterSelect = lazy(() =>
  import('./components/CharacterSelect').then((m) => ({ default: m.CharacterSelect })),
);
const FighterHUD = lazy(() =>
  import('./components/FighterHUD').then((m) => ({ default: m.FighterHUD })),
);
const StageLadderModal = lazy(() =>
  import('./components/StageLadderModal').then((m) => ({ default: m.StageLadderModal })),
);
const SocialMultiplayerModal = lazy(() =>
  import('./components/SocialMultiplayerModal').then((m) => ({
    default: m.SocialMultiplayerModal,
  })),
);
const CommandListModal = lazy(() =>
  import('./components/CommandListModal').then((m) => ({ default: m.CommandListModal })),
);
const LeaderboardModal = lazy(() =>
  import('./components/LeaderboardModal').then((m) => ({ default: m.LeaderboardModal })),
);
const LuckyWheelModal = lazy(() =>
  import('./components/LuckyWheelModal').then((m) => ({ default: m.LuckyWheelModal })),
);
const PrivacyPolicyModal = lazy(() =>
  import('./components/PrivacyPolicyModal').then((m) => ({ default: m.PrivacyPolicyModal })),
);
const RewardedAdModal = lazy(() =>
  import('./components/RewardedAdModal').then((m) => ({ default: m.RewardedAdModal })),
);
const RewardsAchievementsModal = lazy(() =>
  import('./components/RewardsAchievementsModal').then((m) => ({
    default: m.RewardsAchievementsModal,
  })),
);
const SettingsModal = lazy(() =>
  import('./components/SettingsModal').then((m) => ({ default: m.SettingsModal })),
);
const StoreModal = lazy(() =>
  import('./components/StoreModal').then((m) => ({ default: m.StoreModal })),
);
const UpgradeDojoModal = lazy(() =>
  import('./components/UpgradeDojoModal').then((m) => ({ default: m.UpgradeDojoModal })),
);

import { auth } from './firebase';
import { adMobService } from './game/admob';
import { COSMETIC_ITEMS, CosmeticSlot } from './game/catalog';
import type {
  BattleHudSnapshot,
  Difficulty,
  FightingGameEngine,
  GameScreenMode,
  PlayMode,
} from './game/engine';
import {
  FIGHTERS,
  STAGES,
  STORY_STAGES_100,
  StageId,
  type StoryStageDef,
  TOURNAMENTS,
} from './game/fighters';
import {
  AuthUserInfo,
  checkAuthRedirectResult,
  loadCloudSave,
  signInAsGuest,
  signInWithFacebook,
  signInWithGoogle,
  signOutAccount,
  subscribeAuthState,
  syncPlayerToCloud,
} from './game/leaderboard';
import {
  type MatchRoomRecord,
  WebRtcSessionManager,
  ensurePublicProfile,
  updateRoomStatus,
} from './game/multiplayer';
import { soundEngine } from './game/sound';
import {
  FighterUpgradeStat,
  GameSettings,
  type PlayerProgress,
  SaveData,
  applyMatchOutcome,
  claimAchievementReward,
  claimBattlePassTier,
  claimDailyReward,
  claimEventTierReward,
  claimMissionReward,
  claimWeeklyMission,
  computeFighterCombatStats,
  equipCosmeticForFighter,
  getEquippedCosmetics,
  loadSaveData,
  mergeCloudSave,
  persistSaveData,
  purchaseCosmetic,
  purchaseCurrencyOffer,
  purchaseFighter,
  purchaseStage,
  purchaseTournament,
  resetAllSaveData,
  spinLuckyWheel,
  unlockBattlePassPremium,
  unlockSkillNode,
  upgradeFighterStat,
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
  playMode: 'career',
  stageId: STAGES[0].id,
  stageName: STAGES[0].name,
  fps: 60,
  qualityTier: 'high',
  matchGoldCollected: 0,
  matchGemsCollected: 0,
  matchPointsCollected: 0,
  matchXpCollected: 0,
  matchItemsCollected: 0,
  matchThrowsLanded: 0,
  matchCountersLanded: 0,
  matchFinishersLanded: 0,
  pickupToast: '',
  survivalWave: 1,
  p1: {
    id: FIGHTERS[0].id,
    name: FIGHTERS[0].name,
    title: FIGHTERS[0].title,
    styleLabel: FIGHTERS[0].styleLabel,
    hp: 240,
    maxHp: 240,
    trailHp: 240,
    stamina: 100,
    maxStamina: 100,
    exhausted: false,
    roundsWon: 0,
    comboCount: 0,
    maxCombo: 0,
    hitsLanded: 0,
    lastMoveName: '',
    hitCallout: '',
    guarding: false,
    rageReady: false,
    finisherReady: false,
    rageMeter: 0,
    accentColor: FIGHTERS[0].palette.primary,
  },
  p2: {
    id: FIGHTERS[1].id,
    name: FIGHTERS[1].name,
    title: FIGHTERS[1].title,
    styleLabel: FIGHTERS[1].styleLabel,
    hp: 240,
    maxHp: 240,
    trailHp: 240,
    stamina: 100,
    maxStamina: 100,
    exhausted: false,
    roundsWon: 0,
    comboCount: 0,
    maxCombo: 0,
    hitsLanded: 0,
    lastMoveName: '',
    hitCallout: '',
    guarding: false,
    rageReady: false,
    finisherReady: false,
    rageMeter: 0,
    accentColor: FIGHTERS[1].palette.primary,
  },
};

function buildTournamentLadder(playerId: string, tournamentId: string): TournamentBout[] {
  const tour = TOURNAMENTS.find((t) => t.id === tournamentId) || TOURNAMENTS[0];
  const pool = tour.rivalPool.filter((id) => id !== playerId);
  const extra = FIGHTERS.map((f) => f.id).filter(
    (id) => id !== playerId && !pool.includes(id),
  );
  const combinedRivals = [...pool, ...extra];

  return tour.stageIds.map((st, idx) => ({
    fighterId: combinedRivals[idx % combinedRivals.length] || FIGHTERS[0].id,
    stageId: st,
  }));
}

function buildStoryBossModifiers(stageDef: StoryStageDef) {
  const ratio = stageDef.stageNumber / 100;
  return {
    maxHpBonus: Math.round(((stageDef.hpMultiplier - 1) * 240) / 2),
    damageMult: stageDef.damageScale,
    speedMult: 1 + ratio * 0.14,
    defenseMult: Math.max(0.82, 1 - ratio * 0.18),
    specialMult: 1 + ratio * 0.2,
    powerRating: Math.round(1050 + stageDef.stageNumber * 18),
  };
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<FightingGameEngine | null>(null);
  const rtcRef = useRef<WebRtcSessionManager | null>(null);
  const matchOutcomeRecordedRef = useRef(false);

  const [saveData, setSaveData] = useState<SaveData>(() => loadSaveData());
  const saveDataRef = useRef<SaveData>(saveData);
  saveDataRef.current = saveData;

  const [screen, setScreen] = useState<GameScreenMode>('title');
  const screenRef = useRef<GameScreenMode>(screen);
  screenRef.current = screen;
  const [playMode, setPlayMode] = useState<PlayMode>('career');
  const [difficulty, setDifficulty] = useState<Difficulty>(() => loadSaveData().settings.difficulty);
  const [customVsCpu, setCustomVsCpu] = useState(true);
  const [p1Id, setP1Id] = useState<string>(() => loadSaveData().settings.lastP1Id);
  const [p2Id, setP2Id] = useState<string>(() => loadSaveData().settings.lastP2Id);
  const [stageId, setStageId] = useState<StageId>(() => loadSaveData().settings.lastStageId);
  const [tournamentId, setTournamentId] = useState<string>(
    () => loadSaveData().settings.lastTournamentId || 'world_open',
  );
  const [useRageBoost, setUseRageBoost] = useState(false);

  const [tournamentStep, setTournamentStep] = useState(0);
  const [tournamentLadder, setTournamentLadder] = useState<TournamentBout[]>([]);
  const [storyStageNumber, setStoryStageNumber] = useState<number | null>(null);
  const [survivalWave, setSurvivalWave] = useState(1);

  // Real-time WebRTC Multiplayer & Voice state
  const [activeRoom, setActiveRoom] = useState<MatchRoomRecord | null>(null);
  const [roomRole, setRoomRole] = useState<'host' | 'guest'>('host');
  const [isOnlineMatch, setIsOnlineMatch] = useState(false);
  const [voiceActive, setVoiceActive] = useState(false);
  const [rtcState, setRtcState] = useState('');

  const [hud, setHud] = useState<BattleHudSnapshot>(INITIAL_HUD);
  const [showSplash, setShowSplash] = useState(true);
  const [showStoryLadder, setShowStoryLadder] = useState(false);
  const [showSocialHub, setShowSocialHub] = useState(false);
  const [showMoves, setShowMoves] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [showStore, setShowStore] = useState(false);
  const [showUpgrades, setShowUpgrades] = useState(false);
  const [showWheel, setShowWheel] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [showRewards, setShowRewards] = useState(false);
  const [showPad, setShowPad] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [authUser, setAuthUser] = useState<AuthUserInfo | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');

  const [earnedCoinsThisMatch, setEarnedCoinsThisMatch] = useState(0);
  const [earnedGemsThisMatch, setEarnedGemsThisMatch] = useState(0);
  const [earnedPointsThisMatch, setEarnedPointsThisMatch] = useState(0);
  const [earnedXpThisMatch, setEarnedXpThisMatch] = useState(0);
  const [levelsGainedThisMatch, setLevelsGainedThisMatch] = useState(0);
  const [levelUpGoldThisMatch, setLevelUpGoldThisMatch] = useState(0);
  const [baseCoinsThisMatch, setBaseCoinsThisMatch] = useState(0);
  const [comboBonusCoinsThisMatch, setComboBonusCoinsThisMatch] = useState(0);
  const [stageCoinsThisMatch, setStageCoinsThisMatch] = useState(0);
  const [stageGemsThisMatch, setStageGemsThisMatch] = useState(0);
  const [unlockedStoryFighterName, setUnlockedStoryFighterName] = useState('');
  const [unlockedStoryCosmeticName, setUnlockedStoryCosmeticName] = useState('');
  const [doubleRewardClaimed, setDoubleRewardClaimed] = useState(false);
  const [webAdState, setWebAdState] = useState<{
    rewardLabel: string;
    resolve: (ok: boolean) => void;
  } | null>(null);

  const { isInstallable, isInstalled, install } = usePWAInstall();
  const isOnline = useOnlineStatus();
  const isNativeAndroid = Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';

  const syncCloudIfSignedIn = useCallback(
    (prog: PlayerProgress, favFighterId: string) => {
      if (!auth.currentUser) return;
      syncPlayerToCloud(prog, favFighterId).catch(() => {});
      ensurePublicProfile(prog, favFighterId).catch(() => {});
    },
    [],
  );

  useEffect(() => {
    void checkAuthRedirectResult();
    return subscribeAuthState((u) => {
      setAuthUser(u);
      setAuthReady(true);
      if (u) {
        setAuthError('');
        const baseSave = saveDataRef.current;
        const shouldAdoptName =
          baseSave.progress.playerHandle === 'Contender' &&
          u.displayName &&
          u.displayName !== 'Contender' &&
          u.displayName !== 'Guest Fighter';
        const seededSave: SaveData = shouldAdoptName
          ? {
              ...baseSave,
              progress: {
                ...baseSave.progress,
                playerHandle: u.displayName.slice(0, 40),
              },
            }
          : baseSave;
        if (shouldAdoptName) {
          persistSaveData(seededSave);
          setSaveData(seededSave);
        }

        const favFighter = seededSave.settings.lastP1Id || 'renji';
        loadCloudSave()
          .then((cloud) => {
            if (cloud) {
              const merged = mergeCloudSave(seededSave, { progress: cloud });
              setSaveData(merged);
              return syncPlayerToCloud(merged.progress, merged.settings.lastP1Id || favFighter).then(
                () => ensurePublicProfile(merged.progress, merged.settings.lastP1Id || favFighter),
              );
            }
            // Brand-new account: create users/{uid}, leaderboard/{uid}, and publicProfiles/{uid} immediately
            return syncPlayerToCloud(seededSave.progress, favFighter).then(() =>
              ensurePublicProfile(seededSave.progress, favFighter),
            );
          })
          .catch((err) => {
            const msg = err instanceof Error ? err.message : '';
            if (msg && !msg.includes('permission-denied')) {
              setAuthError('Cloud sync paused: check network connection.');
            }
          });
      }
    });
  }, []);

  const handleGoogleSignIn = useCallback(async () => {
    soundEngine.unlock();
    soundEngine.playMenuConfirm();
    setAuthError('');
    setAuthBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google Sign-In failed.');
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const handleFacebookSignIn = useCallback(async () => {
    soundEngine.unlock();
    soundEngine.playMenuConfirm();
    setAuthError('');
    setAuthBusy(true);
    try {
      await signInWithFacebook();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Facebook Sign-In failed.');
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const handleGuestSignIn = useCallback(async () => {
    soundEngine.unlock();
    soundEngine.playMenuConfirm();
    setAuthError('');
    setAuthBusy(true);
    try {
      await signInAsGuest();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Guest login failed.');
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    soundEngine.playMenuMove();
    setAuthError('');
    setAuthBusy(true);
    try {
      await signOutAccount();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign out failed.');
    } finally {
      setAuthBusy(false);
    }
  }, []);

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
    let cancelled = false;
    let localEngine: FightingGameEngine | null = null;

    const initial = loadSaveData();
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

    import('./game/engine').then(({ FightingGameEngine: EngineCtor }) => {
      if (cancelled || !canvasMountRef.current) return;
      const engine = new EngineCtor(
        canvasMountRef.current,
        (snapshot) => setHud(snapshot),
        (lost) => setContextLost(lost),
      );
      localEngine = engine;
      engineRef.current = engine;

      const latest = saveDataRef.current;
      engine.setScreenMode(screenRef.current);
      engine.setGraphicsQuality(latest.settings.graphicsQuality);
      engine.setTargetFpsMode(latest.settings.targetFpsMode);
      engine.setStage(latest.settings.lastStageId);
      engine.setFighters(
        latest.settings.lastP1Id,
        latest.settings.lastP2Id,
        getEquippedCosmetics(latest.progress, latest.settings.lastP1Id),
        getEquippedCosmetics(latest.progress, latest.settings.lastP2Id),
        computeFighterCombatStats(latest.progress, latest.settings.lastP1Id),
      );
    });

    return () => {
      cancelled = true;
      rtcRef.current?.dispose();
      rtcRef.current = null;
      localEngine?.dispose();
      engineRef.current = null;
      soundEngine.setMusicTrack('none');
    };
  }, []);

  // Manage AdMob bottom banner visibility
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

  const activeTournament = TOURNAMENTS.find((t) => t.id === tournamentId) || TOURNAMENTS[0];
  const tournamentTotalSteps = tournamentLadder.length || activeTournament.stageIds.length || 4;

  // Record match progress locally & sync cloud leaderboard when signed in
  useEffect(() => {
    if (screen === 'playing' && hud.isMatchOver && !matchOutcomeRecordedRef.current) {
      matchOutcomeRecordedRef.current = true;
      const won = hud.winnerSide === 1;
      const tour = TOURNAMENTS.find((t) => t.id === tournamentId) || TOURNAMENTS[0];
      const totalSteps = tournamentLadder.length || tour.stageIds.length;
      const tournamentGrandWin =
        playMode === 'tournament' && won && tournamentStep === totalSteps - 1;

      const outcome = applyMatchOutcome(saveDataRef.current, {
        won,
        fighterId: p1Id,
        stageId: hud.stageId,
        maxCombo: hud.p1.maxCombo,
        playMode,
        difficulty,
        stageGoldCollected: hud.matchGoldCollected,
        stageGemsCollected: hud.matchGemsCollected,
        stagePointsCollected: hud.matchPointsCollected,
        stageXpCollected: hud.matchXpCollected,
        itemsCollectedCount: hud.matchItemsCollected,
        throwsLanded: hud.matchThrowsLanded,
        countersLanded: hud.matchCountersLanded,
        finishersLanded: hud.matchFinishersLanded,
        storyStageNumber: playMode === 'story' ? (storyStageNumber ?? undefined) : undefined,
        survivalWaveReached: playMode === 'survival' ? survivalWave : undefined,
        tournamentGrandWin,
        tournamentRewardGold: tour.rewardGold,
        tournamentRewardGems: tour.rewardGems,
        tournamentRewardPoints: tour.rewardPoints,
      });
      setSaveData(outcome.next);
      setEarnedCoinsThisMatch(outcome.earnedCoins);
      setEarnedGemsThisMatch(outcome.earnedGems);
      setEarnedPointsThisMatch(outcome.earnedPoints);
      setEarnedXpThisMatch(outcome.earnedXp);
      setLevelsGainedThisMatch(outcome.levelsGained);
      setLevelUpGoldThisMatch(outcome.levelUpGold);
      setBaseCoinsThisMatch(outcome.baseCoins);
      setComboBonusCoinsThisMatch(outcome.comboBonusCoins);
      setStageCoinsThisMatch(outcome.stageCoins);
      setStageGemsThisMatch(outcome.stageGems);
      setUnlockedStoryFighterName(
        outcome.unlockedFighterId
          ? FIGHTERS.find((f) => f.id === outcome.unlockedFighterId)?.name || outcome.unlockedFighterId
          : '',
      );
      setUnlockedStoryCosmeticName(
        outcome.unlockedCosmeticId
          ? COSMETIC_ITEMS.find((c) => c.id === outcome.unlockedCosmeticId)?.name ||
              outcome.unlockedCosmeticId
          : '',
      );

      if (isOnlineMatch && activeRoom && roomRole === 'host') {
        const winUid = won ? activeRoom.hostUid : activeRoom.guestUid;
        updateRoomStatus(activeRoom.roomId, 'finished', winUid).catch(() => {});
      }

      syncCloudIfSignedIn(outcome.next.progress, p1Id);
    }
  }, [
    screen,
    hud.isMatchOver,
    hud.winnerSide,
    hud.p1.maxCombo,
    hud.stageId,
    hud.matchGoldCollected,
    hud.matchGemsCollected,
    hud.matchPointsCollected,
    hud.matchXpCollected,
    hud.matchItemsCollected,
    hud.matchThrowsLanded,
    hud.matchCountersLanded,
    hud.matchFinishersLanded,
    p1Id,
    playMode,
    difficulty,
    tournamentStep,
    tournamentId,
    tournamentLadder.length,
    storyStageNumber,
    survivalWave,
    isOnlineMatch,
    activeRoom,
    roomRole,
    syncCloudIfSignedIn,
  ]);

  useEffect(() => {
    const anyModalOpen =
      showMoves ||
      showSettings ||
      showPrivacy ||
      showStore ||
      showUpgrades ||
      showWheel ||
      showLeaderboard ||
      showRewards ||
      showStoryLadder ||
      showSocialHub ||
      showSplash;

    const onKey = (e: KeyboardEvent) => {
      if (
        screen === 'title' &&
        !anyModalOpen &&
        (e.code === 'Enter' || e.code === 'Space')
      ) {
        e.preventDefault();
        soundEngine.unlock();
        soundEngine.playMenuConfirm();
        if (playMode === 'story') {
          setShowStoryLadder(true);
        } else {
          setScreen('select');
          engineRef.current?.setScreenMode('select');
        }
      } else if (
        screen === 'playing' &&
        e.code === 'KeyM' &&
        !showStore &&
        !showRewards &&
        !showUpgrades &&
        !showWheel &&
        !showLeaderboard &&
        !showStoryLadder &&
        !showSocialHub
      ) {
        setShowMoves((prev) => {
          const next = !prev;
          engineRef.current?.setPaused(next);
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    screen,
    playMode,
    showMoves,
    showSettings,
    showPrivacy,
    showStore,
    showUpgrades,
    showWheel,
    showLeaderboard,
    showRewards,
    showStoryLadder,
    showSocialHub,
    showSplash,
  ]);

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
      if (partial.targetFpsMode !== undefined) {
        engineRef.current?.setTargetFpsMode(partial.targetFpsMode);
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
    setTournamentId(fresh.settings.lastTournamentId);
    setDifficulty(fresh.settings.difficulty);
    soundEngine.setMuted(fresh.settings.muted);
    soundEngine.setSfxVolume(fresh.settings.sfxVolume);
    soundEngine.setMusicVolume(fresh.settings.musicVolume);
    soundEngine.setVibrationEnabled(fresh.settings.vibration);
    engineRef.current?.setGraphicsQuality(fresh.settings.graphicsQuality);
    engineRef.current?.setTargetFpsMode(fresh.settings.targetFpsMode);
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
      requestWebAdModal('+150 Arena Gold, +2 Gems & +1 Rage Start Charge'),
    );
    if (res.rewarded) {
      soundEngine.playVictory();
      const cur = saveDataRef.current;
      const next: SaveData = {
        ...cur,
        progress: {
          ...cur.progress,
          coins: cur.progress.coins + 150,
          gems: cur.progress.gems + 2,
          rageBoostCharges: cur.progress.rageBoostCharges + 1,
        },
      };
      persistSaveData(next);
      setSaveData(next);
      syncCloudIfSignedIn(next.progress, p1Id);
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
      syncCloudIfSignedIn(next.progress, p1Id);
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
      computeFighterCombatStats(p, id, playMode === 'ranked'),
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
      computeFighterCombatStats(p, p1Id, playMode === 'ranked'),
    );
  };

  const handleSelectStage = (id: StageId) => {
    soundEngine.unlock();
    soundEngine.playMenuMove();
    setStageId(id);
    updateSettings({ lastStageId: id });
    engineRef.current?.setStage(id);
  };

  const handleSelectTournament = (id: string) => {
    soundEngine.unlock();
    soundEngine.playMenuMove();
    setTournamentId(id);
    updateSettings({ lastTournamentId: id });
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

  const teardownOnlineSession = () => {
    rtcRef.current?.dispose();
    rtcRef.current = null;
    setIsOnlineMatch(false);
    setVoiceActive(false);
    setRtcState('');
  };

  const resetMatchUiCounters = () => {
    matchOutcomeRecordedRef.current = false;
    setEarnedCoinsThisMatch(0);
    setEarnedGemsThisMatch(0);
    setEarnedPointsThisMatch(0);
    setEarnedXpThisMatch(0);
    setLevelsGainedThisMatch(0);
    setLevelUpGoldThisMatch(0);
    setBaseCoinsThisMatch(0);
    setComboBonusCoinsThisMatch(0);
    setStageCoinsThisMatch(0);
    setStageGemsThisMatch(0);
    setUnlockedStoryFighterName('');
    setUnlockedStoryCosmeticName('');
    setDoubleRewardClaimed(false);
    setScreen('playing');
    setShowMoves(false);
    setShowSettings(false);
    setShowStoryLadder(false);
    setShowSocialHub(false);
  };

  const handleStartFight = () => {
    soundEngine.unlock();
    soundEngine.playMenuConfirm();
    teardownOnlineSession();

    const startingWithRage = consumeRageBoostIfActive();
    resetMatchUiCounters();

    const p = saveDataRef.current.progress;
    const fairPlay = playMode === 'ranked';
    const p1Mods = computeFighterCombatStats(p, p1Id, fairPlay);

    if (playMode === 'story') {
      const stageDef = STORY_STAGES_100[Math.min(99, p.storyStageCleared)];
      setStoryStageNumber(stageDef.stageNumber);
      setP2Id(stageDef.opponentId);
      setStageId(stageDef.stageId);
      engineRef.current?.startMatch(
        'story',
        difficulty,
        p1Id,
        stageDef.opponentId,
        stageDef.stageId,
        startingWithRage,
        getEquippedCosmetics(p, p1Id),
        {},
        p1Mods,
        buildStoryBossModifiers(stageDef),
        {
          overrideTimerSeconds: stageDef.timerSeconds,
          aiAggressionScale: stageDef.aiAggression,
          matchSubtitle: stageDef.environmentTitle,
          stageVisualOverride: stageDef.visualOverride,
        },
      );
      return;
    }

    if (playMode === 'survival') {
      setStoryStageNumber(null);
      setSurvivalWave(1);
      engineRef.current?.startMatch(
        'survival',
        difficulty,
        p1Id,
        p2Id,
        stageId,
        startingWithRage,
        getEquippedCosmetics(p, p1Id),
        getEquippedCosmetics(p, p2Id),
        p1Mods,
        undefined,
        { survivalWave: 1, matchSubtitle: 'ENDLESS SURVIVAL · WAVE 1' },
      );
      return;
    }

    setStoryStageNumber(null);

    if (playMode === 'tournament') {
      const ladder = buildTournamentLadder(p1Id, tournamentId);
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
        p1Mods,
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
      p1Mods,
      undefined,
      {
        customVsCpu: playMode === 'custom' ? customVsCpu : true,
        matchSubtitle: fairPlay ? 'RANKED FAIR-PLAY MATCH' : undefined,
      },
    );
  };

  const handleStartStoryStage = (stageDef: StoryStageDef) => {
    soundEngine.unlock();
    soundEngine.playMenuConfirm();
    teardownOnlineSession();
    setPlayMode('story');
    setStoryStageNumber(stageDef.stageNumber);
    setP2Id(stageDef.opponentId);
    setStageId(stageDef.stageId);
    resetMatchUiCounters();

    const p = saveDataRef.current.progress;
    engineRef.current?.startMatch(
      'story',
      difficulty,
      p1Id,
      stageDef.opponentId,
      stageDef.stageId,
      false,
      getEquippedCosmetics(p, p1Id),
      {},
      computeFighterCombatStats(p, p1Id, false),
      buildStoryBossModifiers(stageDef),
      {
        overrideTimerSeconds: stageDef.timerSeconds,
        aiAggressionScale: stageDef.aiAggression,
        matchSubtitle: `STAGE ${stageDef.stageNumber}/100 · ${stageDef.environmentTitle}`,
        stageVisualOverride: stageDef.visualOverride,
      },
    );
  };

  const handleNextStoryStage = () => {
    if (!storyStageNumber || storyStageNumber >= 100) return;
    const nextDef = STORY_STAGES_100[storyStageNumber];
    if (nextDef) {
      handleStartStoryStage(nextDef);
    }
  };

  const handleNextSurvivalWave = () => {
    soundEngine.unlock();
    soundEngine.playMenuConfirm();
    matchOutcomeRecordedRef.current = false;
    setEarnedCoinsThisMatch(0);
    setEarnedGemsThisMatch(0);
    setEarnedPointsThisMatch(0);
    setEarnedXpThisMatch(0);
    setLevelsGainedThisMatch(0);
    setLevelUpGoldThisMatch(0);
    setDoubleRewardClaimed(false);

    const nextWave = survivalWave + 1;
    setSurvivalWave(nextWave);
    const rivals = FIGHTERS.filter((f) => f.id !== p1Id);
    const nextOpp = rivals[(nextWave * 7) % rivals.length] || FIGHTERS[1];
    const nextArena = STAGES[(nextWave * 3) % STAGES.length] || STAGES[0];
    setP2Id(nextOpp.id);
    setStageId(nextArena.id);

    const p = saveDataRef.current.progress;
    engineRef.current?.advanceSurvivalWave(
      nextOpp.id,
      nextArena.id,
      nextWave,
      computeFighterCombatStats(p, p1Id, false),
      getEquippedCosmetics(p, p1Id),
    );
  };

  const handleNextTournamentMatch = () => {
    soundEngine.unlock();
    soundEngine.playMenuConfirm();
    const maxIdx = Math.max(0, tournamentTotalSteps - 1);
    const nextStep = Math.min(maxIdx, tournamentStep + 1);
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
      computeFighterCombatStats(p, p1Id, false),
    );
  };

  const handleLaunchRoomMatch = (room: MatchRoomRecord, role: 'host' | 'guest') => {
    soundEngine.unlock();
    soundEngine.playMenuConfirm();
    teardownOnlineSession();

    const rtc = new WebRtcSessionManager(room.roomId, role, {
      onStateFrame: (frame) => {
        if (role === 'guest') {
          engineRef.current?.applyNetFrame(frame);
        }
      },
      onGuestInput: (pkt) => {
        if (role === 'host') {
          if (pkt.type === 'move') {
            engineRef.current?.applyRemoteMoveState(pkt.moveX, pkt.crouch, pkt.guard);
          } else if (pkt.type === 'action') {
            engineRef.current?.triggerTouchAction(
              2,
              pkt.action as Parameters<FightingGameEngine['triggerTouchAction']>[1],
            );
          }
        }
      },
      onConnectionState: (state) => setRtcState(state),
      onVoiceStatus: (active) => setVoiceActive(active),
    });

    rtcRef.current = rtc;
    void rtc.connect();
    void updateRoomStatus(room.roomId, 'playing');

    setRoomRole(role);
    setIsOnlineMatch(true);
    setPlayMode('ranked');
    setStoryStageNumber(null);

    const hostFighter = room.hostFighterId || p1Id;
    const guestFighter = room.guestFighterId || p2Id;
    const localId = role === 'host' ? hostFighter : guestFighter;
    const remoteId = role === 'host' ? guestFighter : hostFighter;
    setP1Id(localId);
    setP2Id(remoteId);
    setStageId(room.stageId);
    resetMatchUiCounters();

    const p = saveDataRef.current.progress;
    engineRef.current?.startMatch(
      'ranked',
      'normal',
      hostFighter,
      guestFighter,
      room.stageId,
      false,
      getEquippedCosmetics(p, hostFighter),
      {},
      computeFighterCombatStats(p, hostFighter, true),
      computeFighterCombatStats(p, guestFighter, true),
      {
        customVsCpu: false,
        onlineRole: role,
        matchSubtitle:
          room.matchFormat === 'teamBattle'
            ? `LIVE ONLINE ${room.teamSize}v${room.teamSize} TEAM`
            : 'LIVE ONLINE FAIR-PLAY DUEL',
        onOnlineStateSync: (frame) => rtc.sendFrame(frame),
        onGuestInputSync: (pkt) => rtc.sendGuestInput(pkt),
      },
    );
  };

  const handleToggleVoiceChat = () => {
    if (!rtcRef.current) return;
    void rtcRef.current.toggleVoiceChat().then((active) => setVoiceActive(active));
  };

  const handleRematch = () => {
    if (playMode === 'story' && storyStageNumber) {
      const def = STORY_STAGES_100[storyStageNumber - 1];
      if (def) {
        handleStartStoryStage(def);
        return;
      }
    }
    if (
      playMode === 'tournament' &&
      !(hud.winnerSide === 1 && tournamentStep === tournamentTotalSteps - 1) &&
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
        computeFighterCombatStats(p, p1Id, false),
      );
      return;
    }
    handleStartFight();
  };

  const handleBackToTitle = () => {
    soundEngine.playMenuMove();
    teardownOnlineSession();
    setScreen('title');
    setShowMoves(false);
    setShowSettings(false);
    engineRef.current?.setScreenMode('title');
  };

  const handleGoToSelect = () => {
    soundEngine.playMenuMove();
    teardownOnlineSession();
    setScreen('select');
    setShowMoves(false);
    setShowSettings(false);
    engineRef.current?.setScreenMode('select');
  };

  const handleBuyFighter = (fighterId: string, currency: 'gold' | 'points' | 'gems') => {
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
        computeFighterCombatStats(res.next.progress, fighterId, playMode === 'ranked'),
      );
      syncCloudIfSignedIn(res.next.progress, fighterId);
    }
  };

  const handleBuyCosmetic = (itemId: string, currency: 'gold' | 'points' | 'gems') => {
    const res = purchaseCosmetic(saveDataRef.current, itemId, currency);
    if (res.success) {
      soundEngine.playPurchase();
      setSaveData(res.next);
      syncCloudIfSignedIn(res.next.progress, p1Id);
    }
  };

  const handleBuyStage = (targetStageId: StageId, currency: 'gold' | 'gems') => {
    const res = purchaseStage(saveDataRef.current, targetStageId, currency);
    if (res.success) {
      soundEngine.playPurchase();
      setSaveData(res.next);
      handleSelectStage(targetStageId);
      syncCloudIfSignedIn(res.next.progress, p1Id);
    }
  };

  const handleBuyTournament = (targetTourId: string, currency: 'gold' | 'gems') => {
    const res = purchaseTournament(saveDataRef.current, targetTourId, currency);
    if (res.success) {
      soundEngine.playPurchase();
      setSaveData(res.next);
      handleSelectTournament(targetTourId);
      syncCloudIfSignedIn(res.next.progress, p1Id);
    }
  };

  const handleBuyCurrencyOffer = (offerId: string) => {
    const res = purchaseCurrencyOffer(saveDataRef.current, offerId);
    if (res.success) {
      soundEngine.playPurchase();
      setSaveData(res.next);
      syncCloudIfSignedIn(res.next.progress, p1Id);
    }
  };

  const handleUpgradeStat = (
    fighterId: string,
    stat: FighterUpgradeStat,
    currency: 'gold' | 'gems',
  ) => {
    const res = upgradeFighterStat(saveDataRef.current, fighterId, stat, currency);
    if (res.success) {
      soundEngine.playPurchase();
      setSaveData(res.next);
      engineRef.current?.setFighters(
        p1Id,
        p2Id,
        getEquippedCosmetics(res.next.progress, p1Id),
        getEquippedCosmetics(res.next.progress, p2Id),
        computeFighterCombatStats(res.next.progress, p1Id, playMode === 'ranked'),
      );
      syncCloudIfSignedIn(res.next.progress, p1Id);
    }
  };

  const handleUnlockSkillNode = (fighterId: string, nodeId: string) => {
    const res = unlockSkillNode(saveDataRef.current, fighterId, nodeId);
    if (res.success) {
      soundEngine.playPurchase();
      setSaveData(res.next);
      engineRef.current?.setFighters(
        p1Id,
        p2Id,
        getEquippedCosmetics(res.next.progress, p1Id),
        getEquippedCosmetics(res.next.progress, p2Id),
        computeFighterCombatStats(res.next.progress, p1Id, playMode === 'ranked'),
      );
      syncCloudIfSignedIn(res.next.progress, p1Id);
    }
  };

  const handleSpinWheel = (mode: 'free' | 'ticket' | 'gems') => {
    const res = spinLuckyWheel(saveDataRef.current, mode);
    if (res.prize) {
      soundEngine.playPurchase();
      setSaveData(res.next);
      syncCloudIfSignedIn(res.next.progress, p1Id);
    }
    return {
      sliceIndex: res.sliceIndex,
      prize: res.prize,
      reason: res.reason,
    };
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
      computeFighterCombatStats(next.progress, p1Id, playMode === 'ranked'),
    );
    syncCloudIfSignedIn(next.progress, p1Id);
  };

  const handleClaimDaily = () => {
    const res = claimDailyReward(saveDataRef.current);
    if (res.claimedStep) {
      soundEngine.playPurchase();
      setSaveData(res.next);
      syncCloudIfSignedIn(res.next.progress, p1Id);
    }
  };

  const handleClaimMission = (id: string) => {
    const res = claimMissionReward(saveDataRef.current, id);
    if (res.claimed) {
      soundEngine.playPurchase();
      setSaveData(res.next);
      syncCloudIfSignedIn(res.next.progress, p1Id);
    }
  };

  const handleClaimWeeklyMission = (id: string) => {
    const res = claimWeeklyMission(saveDataRef.current, id);
    if (res.claimed) {
      soundEngine.playPurchase();
      setSaveData(res.next);
      syncCloudIfSignedIn(res.next.progress, p1Id);
    }
  };

  const handleUnlockBattlePassPremium = () => {
    const res = unlockBattlePassPremium(saveDataRef.current);
    if (res.success) {
      soundEngine.playPurchase();
      setSaveData(res.next);
      syncCloudIfSignedIn(res.next.progress, p1Id);
    }
  };

  const handleClaimBattlePassTier = (tier: number, track: 'free' | 'paid') => {
    const res = claimBattlePassTier(saveDataRef.current, tier, track);
    if (res.success) {
      soundEngine.playPurchase();
      setSaveData(res.next);
      syncCloudIfSignedIn(res.next.progress, p1Id);
    }
  };

  const handleClaimEventTier = (id: string) => {
    const res = claimEventTierReward(saveDataRef.current, id);
    if (res.claimed) {
      soundEngine.playPurchase();
      setSaveData(res.next);
      syncCloudIfSignedIn(res.next.progress, p1Id);
    }
  };

  const handleClaimAchievement = (id: string) => {
    const res = claimAchievementReward(saveDataRef.current, id);
    if (res.claimed) {
      soundEngine.playPurchase();
      setSaveData(res.next);
      syncCloudIfSignedIn(res.next.progress, p1Id);
    }
  };

  const handleUpdatePlayerHandle = (handle: string) => {
    const cur = saveDataRef.current;
    const next: SaveData = {
      ...cur,
      progress: {
        ...cur.progress,
        playerHandle: handle,
      },
    };
    persistSaveData(next);
    setSaveData(next);
    syncCloudIfSignedIn(next.progress, p1Id);
  };

  const handleApplyCloudMerge = (cloud: Partial<PlayerProgress>) => {
    const merged = mergeCloudSave(saveDataRef.current, { progress: cloud });
    setSaveData(merged);
  };

  const showTouchControls =
    saveData.settings.touchControlsMode === 'always' ||
    (saveData.settings.touchControlsMode === 'auto' && isTouchDevice);

  return (
    <ErrorBoundary>
    <main className="relative w-full h-[100dvh] max-w-full overflow-hidden bg-[#07080d]">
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
          authUser={authUser}
          authReady={authReady}
          authBusy={authBusy}
          authError={authError}
          onGoogleSignIn={() => void handleGoogleSignIn()}
          onFacebookSignIn={() => void handleFacebookSignIn()}
          onGuestSignIn={() => void handleGuestSignIn()}
          onSignOut={() => void handleSignOut()}
          onDismissAuthError={() => setAuthError('')}
          onSelectMode={(m) => {
            soundEngine.unlock();
            soundEngine.playMenuMove();
            setPlayMode(m);
          }}
          onEnterSelect={handleEnterSelect}
          onOpenStoryLadder={() => {
            soundEngine.unlock();
            soundEngine.playMenuConfirm();
            setShowStoryLadder(true);
          }}
          onOpenSocialHub={() => {
            soundEngine.unlock();
            soundEngine.playMenuConfirm();
            setShowSocialHub(true);
          }}
          onOpenStore={() => {
            soundEngine.unlock();
            soundEngine.playMenuConfirm();
            setShowStore(true);
          }}
          onOpenUpgrades={() => {
            soundEngine.unlock();
            soundEngine.playMenuConfirm();
            setShowUpgrades(true);
          }}
          onOpenWheel={() => {
            soundEngine.unlock();
            soundEngine.playMenuConfirm();
            setShowWheel(true);
          }}
          onOpenLeaderboard={() => {
            soundEngine.unlock();
            soundEngine.playMenuConfirm();
            setShowLeaderboard(true);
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

      <Suspense fallback={null}>
        {screen === 'select' && (
          <CharacterSelect
            playMode={playMode}
            difficulty={difficulty}
            onChangeDifficulty={(d) => {
              soundEngine.playMenuMove();
              setDifficulty(d);
              updateSettings({ difficulty: d });
            }}
            customVsCpu={customVsCpu}
            onToggleCustomVsCpu={setCustomVsCpu}
            p1Id={p1Id}
            p2Id={p2Id}
            stageId={stageId}
            tournamentId={tournamentId}
            progress={saveData.progress}
            rageBoostCharges={saveData.progress.rageBoostCharges}
            useRageBoost={useRageBoost}
            onToggleRageBoost={handleToggleRageBoost}
            onSelectP1={handleSelectP1}
            onSelectP2={handleSelectP2}
            onSelectStage={handleSelectStage}
            onSelectTournament={handleSelectTournament}
            onOpenStore={() => {
              soundEngine.unlock();
              soundEngine.playMenuConfirm();
              setShowStore(true);
            }}
            onOpenUpgrades={() => {
              soundEngine.unlock();
              soundEngine.playMenuConfirm();
              setShowUpgrades(true);
            }}
            onOpenStoryLadder={() => {
              soundEngine.unlock();
              soundEngine.playMenuConfirm();
              setShowStoryLadder(true);
            }}
            onOpenSocialHub={() => {
              soundEngine.unlock();
              soundEngine.playMenuConfirm();
              setShowSocialHub(true);
            }}
            onBack={handleBackToTitle}
            onStartFight={handleStartFight}
            isNativeAndroid={isNativeAndroid}
          />
        )}

        {screen === 'playing' && (
          <FighterHUD
            hud={hud}
            progress={saveData.progress}
            muted={saveData.settings.muted}
            showPad={showPad}
            showTouchControls={showTouchControls}
            showFps={saveData.settings.showFps}
            earnedCoinsThisMatch={earnedCoinsThisMatch}
            earnedGemsThisMatch={earnedGemsThisMatch}
            earnedPointsThisMatch={earnedPointsThisMatch}
            earnedXpThisMatch={earnedXpThisMatch}
            levelsGainedThisMatch={levelsGainedThisMatch}
            levelUpGoldThisMatch={levelUpGoldThisMatch}
            baseCoinsThisMatch={baseCoinsThisMatch}
            comboBonusCoinsThisMatch={comboBonusCoinsThisMatch}
            stageCoinsThisMatch={stageCoinsThisMatch}
            stageGemsThisMatch={stageGemsThisMatch}
            unlockedStoryFighterName={unlockedStoryFighterName}
            unlockedStoryCosmeticName={unlockedStoryCosmeticName}
            tournamentStep={tournamentStep}
            tournamentTotalSteps={tournamentTotalSteps}
            storyStageNumber={storyStageNumber}
            survivalWave={survivalWave}
            isOnlineMatch={isOnlineMatch}
            voiceActive={voiceActive}
            doubleRewardClaimed={doubleRewardClaimed}
            onTogglePad={() => setShowPad((p) => !p)}
            onToggleMute={() => updateSettings({ muted: !saveData.settings.muted })}
            onToggleVoiceChat={handleToggleVoiceChat}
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
            onNextStoryStage={handleNextStoryStage}
            onNextSurvivalWave={handleNextSurvivalWave}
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

        {showStoryLadder && (
          <StageLadderModal
            progress={saveData.progress}
            onStartStoryStage={handleStartStoryStage}
            onClose={() => setShowStoryLadder(false)}
          />
        )}

        {showSocialHub && (
          <SocialMultiplayerModal
            authUser={authUser}
            progress={saveData.progress}
            favoriteFighterId={p1Id}
            selectedStageId={stageId}
            activeRoom={activeRoom}
            voiceActive={voiceActive}
            rtcState={rtcState}
            onSetActiveRoom={(room, role) => {
              setActiveRoom(room);
              setRoomRole(role);
            }}
            onLaunchRoomMatch={handleLaunchRoomMatch}
            onToggleVoiceChat={handleToggleVoiceChat}
            onApplyCloudMerge={handleApplyCloudMerge}
            onUpdatePlayerHandle={handleUpdatePlayerHandle}
            onClose={() => setShowSocialHub(false)}
          />
        )}

        {showStore && (
          <StoreModal
            progress={saveData.progress}
            activeFighterId={p1Id}
            onSelectActiveFighter={handleSelectP1}
            onBuyFighter={handleBuyFighter}
            onBuyCosmetic={handleBuyCosmetic}
            onBuyStage={handleBuyStage}
            onBuyTournament={handleBuyTournament}
            onBuyCurrencyOffer={handleBuyCurrencyOffer}
            onEquipCosmetic={handleEquipCosmetic}
            onWatchRewardedAd={handleWatchTitleRewardedAd}
            onClose={() => setShowStore(false)}
          />
        )}

        {showUpgrades && (
          <UpgradeDojoModal
            progress={saveData.progress}
            activeFighterId={p1Id}
            onSelectActiveFighter={handleSelectP1}
            onUpgradeStat={handleUpgradeStat}
            onUnlockSkillNode={handleUnlockSkillNode}
            onClose={() => setShowUpgrades(false)}
          />
        )}

        {showWheel && (
          <LuckyWheelModal
            progress={saveData.progress}
            onSpin={handleSpinWheel}
            onClose={() => setShowWheel(false)}
          />
        )}

        {showLeaderboard && (
          <LeaderboardModal
            progress={saveData.progress}
            favoriteFighterId={p1Id}
            authUser={authUser}
            onApplyCloudMerge={handleApplyCloudMerge}
            onUpdatePlayerHandle={handleUpdatePlayerHandle}
            onClose={() => setShowLeaderboard(false)}
          />
        )}

        {showRewards && (
          <RewardsAchievementsModal
            progress={saveData.progress}
            onClaimDaily={handleClaimDaily}
            onClaimMission={handleClaimMission}
            onClaimWeeklyMission={handleClaimWeeklyMission}
            onUnlockBattlePassPremium={handleUnlockBattlePassPremium}
            onClaimBattlePassTier={handleClaimBattlePassTier}
            onClaimEventTier={handleClaimEventTier}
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
      </Suspense>
    </main>
    </ErrorBoundary>
  );
}
