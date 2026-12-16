import React, { useEffect, useState } from 'react';
import {
  Check,
  CloudDownload,
  CloudUpload,
  Copy,
  Globe,
  LogIn,
  LogOut,
  MessageSquare,
  Mic,
  MicOff,
  Plus,
  RefreshCw,
  Search,
  Send,
  Shield,
  Swords,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { FIGHTERS, STAGES, type StageId } from '../game/fighters';
import {
  type AuthUserInfo,
  getCurrentAuthHost,
  loadCloudSave,
  signInAsGuest,
  signInWithFacebook,
  signInWithGoogle,
  signOutAccount,
  syncPlayerToCloud,
} from '../game/leaderboard';
import {
  type ChatMessageRecord,
  type ClanRecord,
  type FriendRequestRecord,
  type MatchRoomRecord,
  type PublicPlayerProfile,
  createClan,
  createMatchRoom,
  ensurePublicProfile,
  joinClan,
  joinRoomByCodeOrId,
  listClans,
  listOpenRooms,
  removeFriendRequest,
  respondFriendRequest,
  searchPlayerByPlayerId,
  sendClanMessage,
  sendFriendRequest,
  sendGlobalChatMessage,
  sendRoomMessage,
  subscribeClanMessages,
  subscribeGlobalChat,
  subscribeMyFriendRequests,
  subscribeRoom,
  subscribeRoomMessages,
} from '../game/multiplayer';
import { computeTournamentRank, type PlayerProgress } from '../game/storage';

interface SocialMultiplayerModalProps {
  authUser: AuthUserInfo | null;
  progress: PlayerProgress;
  favoriteFighterId: string;
  selectedStageId: StageId;
  activeRoom: MatchRoomRecord | null;
  voiceActive: boolean;
  rtcState: string;
  onSetActiveRoom: (room: MatchRoomRecord | null, role: 'host' | 'guest') => void;
  onLaunchRoomMatch: (room: MatchRoomRecord, role: 'host' | 'guest') => void;
  onToggleVoiceChat: () => void;
  onApplyCloudMerge: (cloud: Partial<PlayerProgress>) => void;
  onUpdatePlayerHandle: (handle: string) => void;
  onClose: () => void;
}

type HubTab = 'rooms' | 'friends' | 'clans' | 'chat';

export const SocialMultiplayerModal: React.FC<SocialMultiplayerModalProps> = ({
  authUser,
  progress,
  favoriteFighterId,
  selectedStageId,
  activeRoom,
  voiceActive,
  rtcState,
  onSetActiveRoom,
  onLaunchRoomMatch,
  onToggleVoiceChat,
  onApplyCloudMerge,
  onUpdatePlayerHandle,
  onClose,
}) => {
  const [tab, setTab] = useState<HubTab>('rooms');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [copiedId, setCopiedId] = useState(false);
  const [copiedHost, setCopiedHost] = useState(false);
  const [busy, setBusy] = useState(false);

  // Public profile & Clan
  const [myPublic, setMyPublic] = useState<PublicPlayerProfile | null>(null);
  const [handleInput, setHandleInput] = useState(progress.playerHandle || 'Contender');

  useEffect(() => {
    if (progress.playerHandle) {
      setHandleInput(progress.playerHandle);
    }
  }, [progress.playerHandle]);

  // Rooms
  const [openRooms, setOpenRooms] = useState<MatchRoomRecord[]>([]);
  const [joinCode, setJoinCode] = useState('');
  const [roomFormat, setRoomFormat] = useState<'1v1' | 'teamBattle'>('1v1');
  const [teamSize, setTeamSize] = useState<1 | 2 | 3>(2);
  const [isPrivateRoom, setIsPrivateRoom] = useState(false);
  const [roomMessages, setRoomMessages] = useState<ChatMessageRecord[]>([]);
  const [roomChatText, setRoomChatText] = useState('');

  // Friends
  const [searchIdInput, setSearchIdInput] = useState('');
  const [searchResult, setSearchResult] = useState<PublicPlayerProfile | null>(null);
  const [friendRequests, setFriendRequests] = useState<FriendRequestRecord[]>([]);

  // Clans
  const [clans, setClans] = useState<ClanRecord[]>([]);
  const [newClanName, setNewClanName] = useState('');
  const [newClanTag, setNewClanTag] = useState('');
  const [clanDesc, setClanDesc] = useState('');
  const [clanMessages, setClanMessages] = useState<ChatMessageRecord[]>([]);
  const [clanChatText, setClanChatText] = useState('');

  // Global Chat
  const [globalMessages, setGlobalMessages] = useState<ChatMessageRecord[]>([]);
  const [globalChatText, setGlobalChatText] = useState('');

  const uid = authUser?.uid || '';
  const rankTitle = computeTournamentRank(progress.totalWins, progress.level);

  useEffect(() => {
    if (!uid) {
      setMyPublic(null);
      return;
    }
    ensurePublicProfile(progress, favoriteFighterId)
      .then((prof) => setMyPublic(prof))
      .catch(() => {});
  }, [uid, progress.playerId, favoriteFighterId, progress.totalWins, progress.level]);

  useEffect(() => {
    if (!uid) return;
    const unsubFriends = subscribeMyFriendRequests(setFriendRequests);
    const unsubGlobal = subscribeGlobalChat(setGlobalMessages);
    listOpenRooms().then(setOpenRooms).catch(() => {});
    listClans().then(setClans).catch(() => {});
    return () => {
      unsubFriends();
      unsubGlobal();
    };
  }, [uid]);

  useEffect(() => {
    if (!uid || !activeRoom?.roomId) return;
    const unsubRoom = subscribeRoom(activeRoom.roomId, (next) => {
      if (!next) return;
      const role = next.hostUid === uid ? 'host' : 'guest';
      onSetActiveRoom(next, role);
    });
    const unsubMsgs = subscribeRoomMessages(activeRoom.roomId, setRoomMessages);
    return () => {
      unsubRoom();
      unsubMsgs();
    };
  }, [uid, activeRoom?.roomId]);

  useEffect(() => {
    if (!uid || !myPublic?.clanId) return;
    return subscribeClanMessages(myPublic.clanId, setClanMessages);
  }, [uid, myPublic?.clanId]);

  const runAuth = async (fn: () => Promise<AuthUserInfo>) => {
    setErrorMsg('');
    setStatusMsg('');
    setBusy(true);
    try {
      const user = await fn();
      const effectiveProgress: PlayerProgress =
        progress.playerHandle === 'Contender' &&
        user.displayName &&
        user.displayName !== 'Contender' &&
        user.displayName !== 'Guest Fighter'
          ? { ...progress, playerHandle: user.displayName.slice(0, 40) }
          : progress;
      const cloud = await loadCloudSave();
      if (cloud) {
        onApplyCloudMerge(cloud);
        setStatusMsg(`Signed in via ${user.providerLabel} & merged Cloud Save for ${user.displayName}!`);
      } else {
        await syncPlayerToCloud(effectiveProgress, favoriteFighterId);
        await ensurePublicProfile(effectiveProgress, favoriteFighterId);
        setStatusMsg(`Account created & synced via ${user.providerLabel} for ${user.displayName}!`);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleCloudPush = async () => {
    setErrorMsg('');
    setStatusMsg('');
    setBusy(true);
    try {
      const trimmed = handleInput.trim().slice(0, 40) || 'Contender';
      onUpdatePlayerHandle(trimmed);
      await syncPlayerToCloud({ ...progress, playerHandle: trimmed }, favoriteFighterId);
      await ensurePublicProfile({ ...progress, playerHandle: trimmed }, favoriteFighterId);
      setStatusMsg('Progress, fighters, stats & rank saved to Firebase Cloud!');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Cloud sync failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleCloudPull = async () => {
    setErrorMsg('');
    setStatusMsg('');
    setBusy(true);
    try {
      const cloud = await loadCloudSave();
      if (cloud) {
        onApplyCloudMerge(cloud);
        setStatusMsg('Cloud save merged into this device.');
      } else {
        setStatusMsg('No prior cloud save found—use Push Cloud Save to create one.');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to pull cloud save.');
    } finally {
      setBusy(false);
    }
  };

  const copyPlayerId = () => {
    navigator.clipboard?.writeText(progress.playerId).catch(() => {});
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 1800);
  };

  const handleCreateRoom = async () => {
    setErrorMsg('');
    setBusy(true);
    try {
      const size = roomFormat === 'teamBattle' ? teamSize : 1;
      const unlockedPool = progress.unlockedFighters.filter((id) => id !== favoriteFighterId);
      const team = [favoriteFighterId, ...unlockedPool].slice(0, size);
      const created = await createMatchRoom({
        hostName: progress.playerHandle || authUser?.displayName || 'Host',
        hostFighterId: favoriteFighterId,
        stageId: selectedStageId,
        matchFormat: roomFormat,
        teamSize: size,
        hostTeamIds: team,
        isPrivate: isPrivateRoom,
      });
      onSetActiveRoom(created, 'host');
      setStatusMsg(`Room ${created.roomCode} created! Share code with a friend.`);
      listOpenRooms().then(setOpenRooms).catch(() => {});
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to create room.');
    } finally {
      setBusy(false);
    }
  };

  const handleJoinRoom = async (opts: { roomCode?: string; roomId?: string }) => {
    setErrorMsg('');
    setBusy(true);
    try {
      const unlockedPool = progress.unlockedFighters.filter((id) => id !== favoriteFighterId);
      const joined = await joinRoomByCodeOrId({
        ...opts,
        guestName: progress.playerHandle || authUser?.displayName || 'Challenger',
        guestFighterId: favoriteFighterId,
        guestTeamIds: [favoriteFighterId, ...unlockedPool].slice(0, 3),
      });
      const role = joined.hostUid === uid ? 'host' : 'guest';
      onSetActiveRoom(joined, role);
      setStatusMsg(`Joined Room ${joined.roomCode}!`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to join room.');
    } finally {
      setBusy(false);
    }
  };

  const handleSearchId = async () => {
    setErrorMsg('');
    setSearchResult(null);
    setBusy(true);
    try {
      const found = await searchPlayerByPlayerId(searchIdInput);
      if (!found) setErrorMsg('No contender found with that Player ID.');
      else setSearchResult(found);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Search failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateClan = async () => {
    setErrorMsg('');
    setBusy(true);
    try {
      const prof = await ensurePublicProfile(progress, favoriteFighterId);
      const created = await createClan(newClanName, newClanTag, clanDesc, {
        playerId: progress.playerId,
        displayName: prof?.displayName || progress.playerHandle || 'Leader',
      });
      setMyPublic((prev) =>
        prev ? { ...prev, clanId: created.clanId, clanTag: created.tag } : prev,
      );
      setNewClanName('');
      setNewClanTag('');
      setClanDesc('');
      listClans().then(setClans).catch(() => {});
      setStatusMsg(`Clan [${created.tag}] ${created.name} founded!`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not create clan.');
    } finally {
      setBusy(false);
    }
  };

  const handleJoinClan = async (clan: ClanRecord) => {
    setErrorMsg('');
    setBusy(true);
    try {
      const prof = await ensurePublicProfile(progress, favoriteFighterId);
      await joinClan(clan, {
        playerId: progress.playerId,
        displayName: prof?.displayName || progress.playerHandle || 'Member',
      });
      setMyPublic((prev) => (prev ? { ...prev, clanId: clan.clanId, clanTag: clan.tag } : prev));
      listClans().then(setClans).catch(() => {});
      setStatusMsg(`Joined Clan [${clan.tag}] ${clan.name}!`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to join clan.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-2.5 sm:p-5 bg-black/82">
      <div className="w-full max-w-5xl bg-[#0b0e17] border border-sky-400/40 rounded-xl p-3.5 sm:p-6 shadow-2xl max-h-[92vh] flex flex-col animate-modal-enter overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/10">
          <div className="min-w-0">
            <div className="text-[10px] font-display font-bold tracking-[0.2em] text-sky-400 uppercase">
              CROSS-PLATFORM ONLINE HUB · WEBRTC P2P &amp; VOICE CHAT
            </div>
            <h2 className="font-display text-lg sm:text-2xl font-bold text-white truncate">
              MULTIPLAYER, FRIENDS, CLANS &amp; CLOUD SAVE
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Multiplayer Hub"
            className="min-w-[44px] min-h-[44px] rounded-lg bg-white/5 hover:bg-white/15 flex items-center justify-center text-stone-300 hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Auth & Cloud Save Strip */}
        <div className="my-2.5 rounded-xl bg-[#121625] border border-white/12 p-3 space-y-2.5 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <div className="px-2.5 py-1.5 rounded-md bg-amber-500/15 border border-amber-400/40 text-xs font-mono-num text-amber-200 flex items-center gap-1.5">
                <span>ID: {progress.playerId}</span>
                <button
                  type="button"
                  onClick={copyPlayerId}
                  aria-label="Copy Player ID"
                  className="text-amber-300 hover:text-white cursor-pointer"
                >
                  {copiedId ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
              {myPublic?.clanTag && (
                <span className="px-2 py-1 rounded bg-emerald-500/20 border border-emerald-400/40 text-xs font-display font-bold text-emerald-300">
                  [{myPublic.clanTag}]
                </span>
              )}
              {authUser ? (
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded bg-sky-500/20 border border-sky-400/40 text-xs text-sky-200 font-semibold">
                    {authUser.providerLabel}: {authUser.displayName}
                  </span>
                  <button
                    type="button"
                    onClick={() => void signOutAccount()}
                    className="min-h-[34px] px-2.5 rounded bg-white/8 hover:bg-white/15 text-xs text-stone-300 flex items-center gap-1 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void runAuth(signInWithGoogle)}
                    className="min-h-[36px] px-3 rounded-md bg-sky-500 hover:bg-sky-400 text-stone-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Google</span>
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void runAuth(signInWithFacebook)}
                    className="min-h-[36px] px-3 rounded-md bg-[#1877F2] hover:brightness-110 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Facebook</span>
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void runAuth(signInAsGuest)}
                    className="min-h-[36px] px-3 rounded-md bg-white/10 hover:bg-white/20 text-stone-200 font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>Guest</span>
                  </button>
                </div>
              )}
            </div>

            {authUser && (
              <div className="flex flex-wrap items-center gap-1.5">
                <input
                  type="text"
                  maxLength={40}
                  value={handleInput}
                  onChange={(e) => setHandleInput(e.target.value)}
                  placeholder="Player Handle"
                  aria-label="Fighter Handle"
                  className="min-h-[36px] w-32 sm:w-40 px-2.5 rounded bg-[#080a12] border border-white/15 text-xs text-white"
                />
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleCloudPush()}
                  className="min-h-[36px] px-2.5 rounded bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-xs flex items-center gap-1 cursor-pointer"
                >
                  <CloudUpload className="w-3.5 h-3.5" />
                  <span>Push Save</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleCloudPull()}
                  className="min-h-[36px] px-2.5 rounded bg-white/10 hover:bg-white/20 text-stone-200 font-semibold text-xs flex items-center gap-1 cursor-pointer"
                >
                  <CloudDownload className="w-3.5 h-3.5" />
                  <span>Pull Save</span>
                </button>
              </div>
            )}
          </div>
          {statusMsg && <div className="text-xs text-emerald-300">{statusMsg}</div>}
          {errorMsg && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-rose-300">
              <span>{errorMsg}</span>
              {(errorMsg.includes('Authorized domains') || errorMsg.includes('unauthorized')) && (
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(getCurrentAuthHost()).catch(() => {});
                    setCopiedHost(true);
                    window.setTimeout(() => setCopiedHost(false), 1800);
                  }}
                  className="px-2 py-1 rounded bg-white/15 hover:bg-white/25 text-white font-semibold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                >
                  {copiedHost ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedHost ? 'Copied Domain' : 'Copy Domain'}</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Section Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-2 shrink-0">
          {(
            [
              ['rooms', 'Match Rooms & Team', Swords],
              ['friends', 'Friends & Find ID', UserPlus],
              ['clans', 'Clans & Alliance', Shield],
              ['chat', 'Global Lobby Chat', MessageSquare],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`min-h-[38px] px-3 py-1.5 rounded-md text-xs font-display font-bold whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                tab === id
                  ? 'bg-gradient-to-r from-sky-500 to-cyan-400 text-stone-950'
                  : 'bg-[#141826] border border-white/10 text-stone-300 hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {!authUser ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-6 rounded-xl bg-[#0e121f] border border-white/10">
            <Globe className="w-10 h-10 text-sky-400 mb-2" />
            <h3 className="font-display font-bold text-lg text-white">
              Sign In to Enter Live Global Multiplayer
            </h3>
            <p className="text-xs text-stone-400 max-w-md mt-1">
              Use Google, Facebook, or instant Guest Login to host/join real P2P WebRTC matches, use Voice Chat, search friends by Player ID, join Clans, and sync saves across devices.
            </p>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto pr-0.5 space-y-3">
            {/* TAB 1: ROOMS & TEAM BATTLES */}
            {tab === 'rooms' && (
              <div className="space-y-3">
                {activeRoom ? (
                  <div className="rounded-xl bg-[#121625] border border-sky-400/50 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-widest text-sky-400">
                          LIVE ROOM · {activeRoom.matchFormat === 'teamBattle' ? `${activeRoom.teamSize}v${activeRoom.teamSize} TEAM` : '1v1 DUEL'}
                        </span>
                        <h3 className="font-display font-bold text-xl text-white">
                          Room Code: <span className="text-amber-300 font-mono-num">{activeRoom.roomCode}</span>
                        </h3>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={onToggleVoiceChat}
                          className={`min-h-[38px] px-3 rounded-md text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                            voiceActive
                              ? 'bg-emerald-500 text-stone-950'
                              : 'bg-white/10 text-stone-200 hover:bg-white/20'
                          }`}
                        >
                          {voiceActive ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
                          <span>{voiceActive ? 'Voice On' : 'Voice Chat'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onSetActiveRoom(null, 'host')}
                          className="min-h-[38px] px-3 rounded-md bg-white/8 hover:bg-white/15 text-xs text-stone-300 cursor-pointer"
                        >
                          Leave Room
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                      <div className="p-3 rounded-lg bg-[#090c14] border border-sky-400/30">
                        <div className="text-sky-400 font-bold">HOST (P1)</div>
                        <div className="text-sm font-display font-bold text-white mt-0.5">
                          {activeRoom.hostName}
                        </div>
                        <div className="text-stone-400">
                          Fighter:{' '}
                          {FIGHTERS.find((f) => f.id === activeRoom.hostFighterId)?.name || activeRoom.hostFighterId}
                        </div>
                      </div>
                      <div className="p-3 rounded-lg bg-[#090c14] border border-rose-400/30">
                        <div className="text-rose-400 font-bold">CHALLENGER (P2)</div>
                        <div className="text-sm font-display font-bold text-white mt-0.5">
                          {activeRoom.guestUid ? activeRoom.guestName : 'Waiting for real player...'}
                        </div>
                        <div className="text-stone-400">
                          {activeRoom.guestUid
                            ? `Fighter: ${FIGHTERS.find((f) => f.id === activeRoom.guestFighterId)?.name || activeRoom.guestFighterId}`
                            : `Share Room Code ${activeRoom.roomCode}`}
                        </div>
                      </div>
                    </div>

                    <div className="text-[11px] text-stone-400">
                      Arena: <span className="text-amber-300">{STAGES.find((s) => s.id === activeRoom.stageId)?.name || activeRoom.stageId}</span> · P2P Link:{' '}
                      <span className="text-emerald-300 uppercase">{rtcState || 'initializing'}</span>
                    </div>

                    {activeRoom.guestUid && (
                      <button
                        type="button"
                        onClick={() =>
                          onLaunchRoomMatch(
                            activeRoom,
                            activeRoom.hostUid === uid ? 'host' : 'guest',
                          )
                        }
                        className="w-full min-h-[44px] rounded-lg bg-gradient-to-r from-red-600 to-amber-500 text-white font-display font-bold text-sm uppercase tracking-wider cursor-pointer"
                      >
                        Start Live WebRTC Match
                      </button>
                    )}

                    {/* Room Chat */}
                    <div className="rounded-lg bg-[#090c14] border border-white/10 p-2.5 space-y-2">
                      <div className="max-h-32 overflow-y-auto space-y-1 text-xs">
                        {roomMessages.length === 0 ? (
                          <div className="text-stone-500">Room chat ready.</div>
                        ) : (
                          roomMessages.map((m) => (
                            <div key={m.id}>
                              <span className="font-semibold text-amber-300">{m.senderName}: </span>
                              <span className="text-stone-200">{m.text}</span>
                            </div>
                          ))
                        )}
                      </div>
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (!roomChatText.trim()) return;
                          void sendRoomMessage(
                            activeRoom.roomId,
                            progress.playerHandle || authUser.displayName,
                            roomChatText,
                          );
                          setRoomChatText('');
                        }}
                        className="flex gap-1.5"
                      >
                        <input
                          type="text"
                          maxLength={240}
                          value={roomChatText}
                          onChange={(e) => setRoomChatText(e.target.value)}
                          placeholder="Room chat..."
                          className="flex-1 min-h-[36px] px-2.5 rounded bg-[#121625] border border-white/15 text-xs text-white"
                        />
                        <button
                          type="submit"
                          className="min-h-[36px] px-3 rounded bg-sky-500 text-stone-950 font-bold text-xs cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" />
                        </button>
                      </form>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                    {/* Create Room */}
                    <div className="rounded-xl bg-[#121625] border border-white/12 p-4 space-y-3">
                      <h3 className="font-display font-bold text-base text-white flex items-center gap-2">
                        <Plus className="w-4 h-4 text-amber-400" />
                        <span>Host Online Room</span>
                      </h3>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() => setRoomFormat('1v1')}
                          className={`min-h-[38px] rounded font-semibold cursor-pointer ${
                            roomFormat === '1v1'
                              ? 'bg-amber-500 text-stone-950'
                              : 'bg-white/8 text-stone-300'
                          }`}
                        >
                          1v1 Ranked Duel
                        </button>
                        <button
                          type="button"
                          onClick={() => setRoomFormat('teamBattle')}
                          className={`min-h-[38px] rounded font-semibold cursor-pointer ${
                            roomFormat === 'teamBattle'
                              ? 'bg-amber-500 text-stone-950'
                              : 'bg-white/8 text-stone-300'
                          }`}
                        >
                          Team Battle ({teamSize}v{teamSize})
                        </button>
                      </div>
                      {roomFormat === 'teamBattle' && (
                        <div className="flex items-center gap-2 text-xs">
                          <span className="text-stone-400">Team Size:</span>
                          {([2, 3] as const).map((sz) => (
                            <button
                              key={sz}
                              type="button"
                              onClick={() => setTeamSize(sz)}
                              className={`px-3 py-1 rounded font-mono-num font-bold cursor-pointer ${
                                teamSize === sz ? 'bg-sky-500 text-stone-950' : 'bg-white/8 text-stone-300'
                              }`}
                            >
                              {sz}v{sz}
                            </button>
                          ))}
                        </div>
                      )}
                      <label className="flex items-center gap-2 text-xs text-stone-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isPrivateRoom}
                          onChange={(e) => setIsPrivateRoom(e.target.checked)}
                        />
                        <span>Private Room (Invite by 6-Character Code Only)</span>
                      </label>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleCreateRoom()}
                        className="w-full min-h-[42px] rounded-md bg-gradient-to-r from-red-600 to-amber-500 text-white font-display font-bold text-xs uppercase tracking-wider cursor-pointer"
                      >
                        Create Room &amp; Get Code
                      </button>

                      <div className="pt-2 border-t border-white/10 flex gap-2">
                        <input
                          type="text"
                          maxLength={6}
                          value={joinCode}
                          onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                          placeholder="Room Code (e.g. A7K2Q9)"
                          className="flex-1 min-h-[40px] px-3 rounded bg-[#080a12] border border-white/15 text-xs text-white font-mono-num uppercase"
                        />
                        <button
                          type="button"
                          disabled={busy || joinCode.trim().length < 6}
                          onClick={() => void handleJoinRoom({ roomCode: joinCode })}
                          className="min-h-[40px] px-4 rounded bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-stone-950 font-bold text-xs cursor-pointer"
                        >
                          Join Code
                        </button>
                      </div>
                    </div>

                    {/* Open Public Lobbies */}
                    <div className="rounded-xl bg-[#121625] border border-white/12 p-4 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <h3 className="font-display font-bold text-base text-white">
                          Open Global Lobbies
                        </h3>
                        <button
                          type="button"
                          onClick={() => listOpenRooms().then(setOpenRooms).catch(() => {})}
                          className="px-2.5 py-1 rounded bg-white/8 hover:bg-white/15 text-xs text-stone-200 flex items-center gap-1 cursor-pointer"
                        >
                          <RefreshCw className="w-3 h-3" /> Refresh
                        </button>
                      </div>
                      {openRooms.length === 0 ? (
                        <div className="text-xs text-stone-400 py-6 text-center">
                          No open public rooms right now. Host a room or enter a friend&apos;s Room Code.
                        </div>
                      ) : (
                        <div className="space-y-2 max-h-56 overflow-y-auto">
                          {openRooms.map((r) => (
                            <div
                              key={r.roomId}
                              className="p-2.5 rounded-lg bg-[#0a0d16] border border-white/10 flex items-center justify-between gap-2 text-xs"
                            >
                              <div className="min-w-0">
                                <div className="font-display font-bold text-white truncate">
                                  {r.hostName} · <span className="text-amber-300">{r.roomCode}</span>
                                </div>
                                <div className="text-stone-400 text-[11px]">
                                  {r.matchFormat === 'teamBattle' ? `${r.teamSize}v${r.teamSize} Team` : '1v1'} ·{' '}
                                  {STAGES.find((s) => s.id === r.stageId)?.country || r.stageId}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => void handleJoinRoom({ roomId: r.roomId })}
                                className="min-h-[34px] px-3 rounded bg-sky-500 hover:bg-sky-400 text-stone-950 font-bold text-xs cursor-pointer shrink-0"
                              >
                                Join
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: FRIENDS & FIND PLAYER BY ID */}
            {tab === 'friends' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                <div className="rounded-xl bg-[#121625] border border-white/12 p-4 space-y-3">
                  <h3 className="font-display font-bold text-base text-white flex items-center gap-2">
                    <Search className="w-4 h-4 text-amber-400" />
                    <span>Find Contender by Player ID</span>
                  </h3>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={searchIdInput}
                      onChange={(e) => setSearchIdInput(e.target.value.toUpperCase())}
                      placeholder="IF-XXXXXX"
                      maxLength={12}
                      className="flex-1 min-h-[40px] px-3 rounded bg-[#080a12] border border-white/15 text-xs text-white font-mono-num uppercase"
                    />
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleSearchId()}
                      className="min-h-[40px] px-4 rounded bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-xs cursor-pointer"
                    >
                      Search
                    </button>
                  </div>

                  {searchResult && (
                    <div className="p-3 rounded-lg bg-[#090c14] border border-amber-400/40 flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <div className="font-display font-bold text-sm text-white truncate">
                          {searchResult.displayName}{' '}
                          <span className="font-mono-num text-amber-300">({searchResult.playerId})</span>
                        </div>
                        <div className="text-stone-400">
                          {searchResult.rankTitle} · LV.{searchResult.level} · {searchResult.rankedMmr} MMR
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          void sendFriendRequest(
                            {
                              playerId: progress.playerId,
                              displayName: progress.playerHandle || authUser.displayName,
                            },
                            searchResult,
                          ).then(() => setStatusMsg(`Friend request sent to ${searchResult.displayName}!`))
                        }
                        className="min-h-[36px] px-3 rounded bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-bold text-xs flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <UserPlus className="w-3.5 h-3.5" /> Add
                      </button>
                    </div>
                  )}
                </div>

                <div className="rounded-xl bg-[#121625] border border-white/12 p-4 space-y-2.5">
                  <h3 className="font-display font-bold text-base text-white">
                    Friends &amp; Invitations ({friendRequests.length})
                  </h3>
                  {friendRequests.length === 0 ? (
                    <div className="text-xs text-stone-400 py-4">
                      No friends or requests yet. Share your ID <strong className="text-amber-300">{progress.playerId}</strong> or search a friend above!
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-60 overflow-y-auto">
                      {friendRequests.map((fr) => {
                        const incoming = fr.toUid === uid;
                        const peerName = incoming ? fr.fromName : fr.toName;
                        const peerId = incoming ? fr.fromPlayerId : fr.toPlayerId;
                        return (
                          <div
                            key={fr.id}
                            className="p-2.5 rounded-lg bg-[#090c14] border border-white/10 flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0">
                              <div className="font-semibold text-white truncate">
                                {peerName} <span className="font-mono-num text-stone-400">({peerId})</span>
                              </div>
                              <div className="text-[10px] uppercase text-amber-300">{fr.status}</div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {fr.status === 'pending' && incoming && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => void respondFriendRequest(fr.id, 'accepted')}
                                    className="px-2.5 py-1 rounded bg-emerald-500 text-stone-950 font-bold cursor-pointer"
                                  >
                                    Accept
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => void respondFriendRequest(fr.id, 'declined')}
                                    className="px-2.5 py-1 rounded bg-rose-500/20 text-rose-300 cursor-pointer"
                                  >
                                    Decline
                                  </button>
                                </>
                              )}
                              <button
                                type="button"
                                onClick={() => void removeFriendRequest(fr.id)}
                                className="px-2 py-1 rounded bg-white/5 hover:bg-white/15 text-stone-400 cursor-pointer"
                              >
                                Remove
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: CLANS & CLAN CHAT */}
            {tab === 'clans' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                <div className="rounded-xl bg-[#121625] border border-white/12 p-4 space-y-3">
                  <h3 className="font-display font-bold text-base text-white">
                    Found a New Clan
                  </h3>
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="text"
                      maxLength={32}
                      value={newClanName}
                      onChange={(e) => setNewClanName(e.target.value)}
                      placeholder="Clan Name"
                      className="col-span-2 min-h-[38px] px-2.5 rounded bg-[#080a12] border border-white/15 text-xs text-white"
                    />
                    <input
                      type="text"
                      maxLength={5}
                      value={newClanTag}
                      onChange={(e) => setNewClanTag(e.target.value.toUpperCase())}
                      placeholder="TAG"
                      className="min-h-[38px] px-2.5 rounded bg-[#080a12] border border-white/15 text-xs text-white uppercase font-mono-num"
                    />
                  </div>
                  <input
                    type="text"
                    maxLength={140}
                    value={clanDesc}
                    onChange={(e) => setClanDesc(e.target.value)}
                    placeholder="Clan motto or requirements"
                    className="w-full min-h-[38px] px-2.5 rounded bg-[#080a12] border border-white/15 text-xs text-white"
                  />
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleCreateClan()}
                    className="w-full min-h-[40px] rounded bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-xs cursor-pointer"
                  >
                    Create Clan
                  </button>

                  <div className="pt-2 border-t border-white/10 space-y-2">
                    <div className="text-xs font-semibold text-stone-300">Active Clans</div>
                    <div className="space-y-1.5 max-h-40 overflow-y-auto">
                      {clans.map((c) => (
                        <div
                          key={c.clanId}
                          className="p-2 rounded bg-[#090c14] border border-white/10 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="font-bold text-white truncate">
                              [{c.tag}] {c.name}
                            </div>
                            <div className="text-[11px] text-stone-400">{c.memberCount} Members</div>
                          </div>
                          {myPublic?.clanId !== c.clanId && (
                            <button
                              type="button"
                              onClick={() => void handleJoinClan(c)}
                              className="px-2.5 py-1 rounded bg-sky-500 text-stone-950 font-bold cursor-pointer shrink-0"
                            >
                              Join
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="rounded-xl bg-[#121625] border border-white/12 p-4 flex flex-col justify-between gap-2">
                  <h3 className="font-display font-bold text-base text-white">
                    Clan Chat {myPublic?.clanTag ? `[${myPublic.clanTag}]` : ''}
                  </h3>
                  {!myPublic?.clanId ? (
                    <div className="flex-1 flex items-center justify-center text-xs text-stone-400 text-center p-6">
                      Create or join a Clan to unlock your private Clan alliance chat!
                    </div>
                  ) : (
                    <>
                      <div className="flex-1 min-h-[180px] max-h-64 overflow-y-auto bg-[#090c14] border border-white/10 rounded-lg p-2.5 space-y-1.5 text-xs">
                        {clanMessages.map((m) => (
                          <div key={m.id}>
                            <span className="font-semibold text-emerald-300">{m.senderName}: </span>
                            <span className="text-stone-200">{m.text}</span>
                          </div>
                        ))}
                      </div>
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (!clanChatText.trim() || !myPublic.clanId) return;
                          void sendClanMessage(
                            myPublic.clanId,
                            progress.playerHandle || authUser.displayName,
                            clanChatText,
                          );
                          setClanChatText('');
                        }}
                        className="flex gap-1.5"
                      >
                        <input
                          type="text"
                          maxLength={240}
                          value={clanChatText}
                          onChange={(e) => setClanChatText(e.target.value)}
                          placeholder="Message your clan..."
                          className="flex-1 min-h-[38px] px-2.5 rounded bg-[#080a12] border border-white/15 text-xs text-white"
                        />
                        <button
                          type="submit"
                          className="min-h-[38px] px-3.5 rounded bg-emerald-500 text-stone-950 font-bold text-xs cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" />
                        </button>
                      </form>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* TAB 4: GLOBAL LOBBY CHAT */}
            {tab === 'chat' && (
              <div className="rounded-xl bg-[#121625] border border-white/12 p-4 flex flex-col gap-3">
                <div className="h-64 overflow-y-auto bg-[#090c14] border border-white/10 rounded-lg p-3 space-y-2 text-xs">
                  {globalMessages.length === 0 ? (
                    <div className="text-stone-400">No messages in global lobby yet. Say hello!</div>
                  ) : (
                    globalMessages.map((m) => (
                      <div key={m.id}>
                        <span className="text-[10px] font-mono-num text-amber-400 mr-1">
                          [{m.senderRank || 'Contender'}]
                        </span>
                        <span className="font-semibold text-sky-300">{m.senderName}: </span>
                        <span className="text-stone-200">{m.text}</span>
                      </div>
                    ))
                  )}
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!globalChatText.trim()) return;
                    void sendGlobalChatMessage(
                      progress.playerHandle || authUser.displayName,
                      rankTitle,
                      globalChatText,
                    );
                    setGlobalChatText('');
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    maxLength={240}
                    value={globalChatText}
                    onChange={(e) => setGlobalChatText(e.target.value)}
                    placeholder="Send a message to global contenders..."
                    className="flex-1 min-h-[42px] px-3 rounded-md bg-[#080a12] border border-white/15 text-xs text-white"
                  />
                  <button
                    type="submit"
                    className="min-h-[42px] px-4 rounded-md bg-sky-500 hover:bg-sky-400 text-stone-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>Send</span>
                  </button>
                </form>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
