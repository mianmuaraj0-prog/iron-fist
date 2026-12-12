import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { OperationType, auth, db, handleFirestoreError } from '../firebase';
import type { StageId } from './fighters';
import type { NetCombatFrame } from './engine';
import { computeTournamentRank, type PlayerProgress } from './storage';

export interface PublicPlayerProfile {
  uid: string;
  playerId: string;
  displayName: string;
  rankTitle: string;
  level: number;
  wins: number;
  rankedMmr: number;
  favoriteFighterId: string;
  clanId: string;
  clanTag: string;
}

export interface FriendRequestRecord {
  id: string;
  fromUid: string;
  fromPlayerId: string;
  fromName: string;
  toUid: string;
  toPlayerId: string;
  toName: string;
  status: 'pending' | 'accepted' | 'declined';
}

export interface ClanRecord {
  clanId: string;
  name: string;
  tag: string;
  ownerUid: string;
  ownerName: string;
  description: string;
  memberCount: number;
}

export interface ChatMessageRecord {
  id: string;
  senderUid: string;
  senderName: string;
  senderRank?: string;
  text: string;
  createdAtMs: number;
}

export interface MatchRoomRecord {
  roomId: string;
  roomCode: string;
  hostUid: string;
  hostName: string;
  hostFighterId: string;
  guestUid: string;
  guestName: string;
  guestFighterId: string;
  stageId: StageId;
  matchFormat: '1v1' | 'teamBattle';
  teamSize: number;
  hostTeamIds: string[];
  guestTeamIds: string[];
  isPrivate: boolean;
  status: 'open' | 'ready' | 'playing' | 'finished';
  winnerUid: string;
}

export type GuestInputPacket =
  | { type: 'move'; moveX: number; crouch: boolean; guard: boolean }
  | { type: 'action'; action: string };

function sanitizeId(raw: string, fallback = 'renji'): string {
  const clean = raw.trim().replace(/[^a-zA-Z0-9_\-]/g, '');
  return clean.length >= 2 && clean.length <= 32 ? clean : fallback;
}

function makeRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

export async function ensurePublicProfile(
  progress: PlayerProgress,
  favoriteFighterId: string,
  clanId = '',
  clanTag = '',
): Promise<PublicPlayerProfile | null> {
  const user = auth.currentUser;
  if (!user) return null;
  const uid = user.uid;
  const path = `publicProfiles/${uid}`;
  const ref = doc(db, 'publicProfiles', uid);
  const displayName = (progress.playerHandle || user.displayName || 'Contender').trim().slice(0, 40) || 'Contender';
  const playerId = /^IF-[A-Z0-9]{4,10}$/.test(progress.playerId) ? progress.playerId : 'IF-000001';
  const rankTitle = computeTournamentRank(progress.totalWins, progress.level).slice(0, 40);
  const safeFighter = sanitizeId(favoriteFighterId);
  const level = Math.max(1, Math.min(99, Math.floor(progress.level)));
  const wins = Math.max(0, Math.min(100000, Math.floor(progress.totalWins)));
  const rankedMmr = Math.max(0, Math.min(10000, Math.floor(progress.rankedMmr)));

  let existsDoc = false;
  try {
    const snap = await getDoc(ref);
    existsDoc = snap.exists();
    if (existsDoc && !clanId) {
      const existingData = snap.data();
      if (existingData) {
        if (typeof existingData.clanId === 'string') clanId = existingData.clanId;
        if (typeof existingData.clanTag === 'string') clanTag = existingData.clanTag;
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  try {
    const payload = {
      displayName,
      playerId,
      rankTitle,
      level,
      wins,
      rankedMmr,
      favoriteFighterId: safeFighter,
      clanId: clanId.slice(0, 64),
      clanTag: clanTag.slice(0, 6),
      updatedAt: serverTimestamp(),
    };
    if (existsDoc) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, {
        uid,
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
    return {
      uid,
      playerId,
      displayName,
      rankTitle,
      level,
      wins,
      rankedMmr,
      favoriteFighterId: safeFighter,
      clanId,
      clanTag,
    };
  } catch (error) {
    handleFirestoreError(error, existsDoc ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function searchPlayerByPlayerId(playerIdInput: string): Promise<PublicPlayerProfile | null> {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in first to search contenders by ID.');
  const normalized = playerIdInput.trim().toUpperCase();
  if (!/^IF-[A-Z0-9]{4,10}$/.test(normalized)) {
    throw new Error('Enter a valid Player ID (example: IF-48K9M2).');
  }
  try {
    const q = query(
      collection(db, 'publicProfiles'),
      where('playerId', '==', normalized),
      limit(1),
    );
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const d = snap.docs[0].data();
    return {
      uid: String(d.uid ?? snap.docs[0].id),
      playerId: String(d.playerId ?? normalized),
      displayName: String(d.displayName ?? 'Contender'),
      rankTitle: String(d.rankTitle ?? 'Initiate'),
      level: Number(d.level ?? 1),
      wins: Number(d.wins ?? 0),
      rankedMmr: Number(d.rankedMmr ?? 1000),
      favoriteFighterId: String(d.favoriteFighterId ?? 'renji'),
      clanId: String(d.clanId ?? ''),
      clanTag: String(d.clanTag ?? ''),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'publicProfiles');
  }
}

export async function sendFriendRequest(
  myProfile: { playerId: string; displayName: string },
  target: PublicPlayerProfile,
): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in first to add friends.');
  if (target.uid === user.uid) throw new Error('You cannot send a friend request to yourself.');
  const reqId = `${user.uid}__${target.uid}`;
  const path = `friendRequests/${reqId}`;
  try {
    await setDoc(doc(db, 'friendRequests', reqId), {
      fromUid: user.uid,
      fromPlayerId: myProfile.playerId,
      fromName: myProfile.displayName.slice(0, 40),
      toUid: target.uid,
      toPlayerId: target.playerId,
      toName: target.displayName.slice(0, 40),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function respondFriendRequest(
  reqId: string,
  status: 'accepted' | 'declined',
): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const path = `friendRequests/${reqId}`;
  try {
    await updateDoc(doc(db, 'friendRequests', reqId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeFriendRequest(reqId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  try {
    await deleteDoc(doc(db, 'friendRequests', reqId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `friendRequests/${reqId}`);
  }
}

export function subscribeMyFriendRequests(
  onUpdate: (items: FriendRequestRecord[]) => void,
): Unsubscribe {
  const uid = auth.currentUser?.uid;
  if (!uid) return () => {};
  const mapA = new Map<string, FriendRequestRecord>();
  const mapB = new Map<string, FriendRequestRecord>();

  const emitMerged = () => {
    const merged = new Map<string, FriendRequestRecord>([...mapA, ...mapB]);
    onUpdate([...merged.values()]);
  };

  const toRecord = (id: string, d: Record<string, unknown>): FriendRequestRecord => ({
    id,
    fromUid: String(d.fromUid ?? ''),
    fromPlayerId: String(d.fromPlayerId ?? 'IF-000001'),
    fromName: String(d.fromName ?? 'Contender'),
    toUid: String(d.toUid ?? ''),
    toPlayerId: String(d.toPlayerId ?? 'IF-000001'),
    toName: String(d.toName ?? 'Contender'),
    status: d.status === 'accepted' ? 'accepted' : d.status === 'declined' ? 'declined' : 'pending',
  });

  const qFrom = query(collection(db, 'friendRequests'), where('fromUid', '==', uid), limit(30));
  const qTo = query(collection(db, 'friendRequests'), where('toUid', '==', uid), limit(30));

  const u1 = onSnapshot(
    qFrom,
    (snap) => {
      mapA.clear();
      snap.forEach((d) => mapA.set(d.id, toRecord(d.id, d.data())));
      emitMerged();
    },
    (error) => handleFirestoreError(error, OperationType.LIST, 'friendRequests'),
  );
  const u2 = onSnapshot(
    qTo,
    (snap) => {
      mapB.clear();
      snap.forEach((d) => mapB.set(d.id, toRecord(d.id, d.data())));
      emitMerged();
    },
    (error) => handleFirestoreError(error, OperationType.LIST, 'friendRequests'),
  );
  return () => {
    u1();
    u2();
  };
}

export async function listClans(): Promise<ClanRecord[]> {
  if (!auth.currentUser) return [];
  try {
    const q = query(
      collection(db, 'clans'),
      where('memberCount', '>=', 1),
      orderBy('memberCount', 'desc'),
      limit(20),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        clanId: d.id,
        name: String(data.name ?? 'Clan'),
        tag: String(data.tag ?? 'IF'),
        ownerUid: String(data.ownerUid ?? ''),
        ownerName: String(data.ownerName ?? 'Leader'),
        description: String(data.description ?? ''),
        memberCount: Number(data.memberCount ?? 1),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'clans');
  }
}

export async function createClan(
  name: string,
  tag: string,
  description: string,
  myProfile: { playerId: string; displayName: string },
): Promise<ClanRecord> {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in first to found a Clan.');
  const cleanName = name.trim().slice(0, 32);
  const cleanTag = tag.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
  if (cleanName.length < 3) throw new Error('Clan name must be at least 3 characters.');
  if (cleanTag.length < 2) throw new Error('Clan tag must be 2-5 letters/numbers.');

  const clanRef = doc(collection(db, 'clans'));
  const clanId = clanRef.id;
  try {
    const batch = writeBatch(db);
    batch.set(clanRef, {
      clanId,
      name: cleanName,
      tag: cleanTag,
      ownerUid: user.uid,
      ownerName: myProfile.displayName.slice(0, 40),
      description: description.trim().slice(0, 140) || 'Competitive Iron Fist martial alliance.',
      memberCount: 1,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'clans', clanId, 'members', user.uid), {
      uid: user.uid,
      playerId: myProfile.playerId,
      displayName: myProfile.displayName.slice(0, 40),
      role: 'leader',
      joinedAt: serverTimestamp(),
    });
    await batch.commit();
    const pubRef = doc(db, 'publicProfiles', user.uid);
    const pubSnap = await getDoc(pubRef);
    if (pubSnap.exists()) {
      await updateDoc(pubRef, { clanId, clanTag: cleanTag, updatedAt: serverTimestamp() });
    }
    return {
      clanId,
      name: cleanName,
      tag: cleanTag,
      ownerUid: user.uid,
      ownerName: myProfile.displayName,
      description,
      memberCount: 1,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `clans/${clanId}`);
  }
}

export async function joinClan(
  clan: ClanRecord,
  myProfile: { playerId: string; displayName: string },
): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in first to join a Clan.');
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'clans', clan.clanId, 'members', user.uid), {
      uid: user.uid,
      playerId: myProfile.playerId,
      displayName: myProfile.displayName.slice(0, 40),
      role: 'member',
      joinedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'clans', clan.clanId), {
      memberCount: increment(1),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    const pubRef = doc(db, 'publicProfiles', user.uid);
    const pubSnap = await getDoc(pubRef);
    if (pubSnap.exists()) {
      await updateDoc(pubRef, {
        clanId: clan.clanId,
        clanTag: clan.tag.slice(0, 6),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `clans/${clan.clanId}`);
  }
}

export async function sendClanMessage(
  clanId: string,
  senderName: string,
  text: string,
): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const clean = text.trim().slice(0, 240);
  if (!clean) return;
  try {
    await addDoc(collection(db, 'clans', clanId, 'messages'), {
      senderUid: user.uid,
      senderName: senderName.slice(0, 40),
      text: clean,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `clans/${clanId}/messages`);
  }
}

export function subscribeClanMessages(
  clanId: string,
  onMsgs: (msgs: ChatMessageRecord[]) => void,
): Unsubscribe {
  if (!auth.currentUser || !clanId) return () => {};
  const q = query(
    collection(db, 'clans', clanId, 'messages'),
    orderBy('createdAt', 'desc'),
    limit(40),
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => {
          const data = d.data();
          const ts = data.createdAt?.toMillis ? data.createdAt.toMillis() : Date.now();
          return {
            id: d.id,
            senderUid: String(data.senderUid ?? ''),
            senderName: String(data.senderName ?? 'Member'),
            text: String(data.text ?? ''),
            createdAtMs: ts,
          };
        })
        .reverse();
      onMsgs(list);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, `clans/${clanId}/messages`),
  );
}

export async function sendGlobalChatMessage(
  senderName: string,
  senderRank: string,
  text: string,
): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in first to chat.');
  const clean = text.trim().slice(0, 240);
  if (!clean) return;
  try {
    await addDoc(collection(db, 'globalChat'), {
      senderUid: user.uid,
      senderName: senderName.slice(0, 40),
      senderRank: senderRank.slice(0, 32),
      text: clean,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'globalChat');
  }
}

export function subscribeGlobalChat(onMsgs: (msgs: ChatMessageRecord[]) => void): Unsubscribe {
  if (!auth.currentUser) return () => {};
  const q = query(collection(db, 'globalChat'), orderBy('createdAt', 'desc'), limit(40));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => {
          const data = d.data();
          const ts = data.createdAt?.toMillis ? data.createdAt.toMillis() : Date.now();
          return {
            id: d.id,
            senderUid: String(data.senderUid ?? ''),
            senderName: String(data.senderName ?? 'Contender'),
            senderRank: String(data.senderRank ?? 'Initiate'),
            text: String(data.text ?? ''),
            createdAtMs: ts,
          };
        })
        .reverse();
      onMsgs(list);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, 'globalChat'),
  );
}

function mapRoom(id: string, d: Record<string, unknown>): MatchRoomRecord {
  return {
    roomId: id,
    roomCode: String(d.roomCode ?? '000000'),
    hostUid: String(d.hostUid ?? ''),
    hostName: String(d.hostName ?? 'Host'),
    hostFighterId: String(d.hostFighterId ?? 'renji'),
    guestUid: String(d.guestUid ?? ''),
    guestName: String(d.guestName ?? ''),
    guestFighterId: String(d.guestFighterId ?? 'jin'),
    stageId: String(d.stageId ?? 'dojo') as StageId,
    matchFormat: d.matchFormat === 'teamBattle' ? 'teamBattle' : '1v1',
    teamSize: Number(d.teamSize ?? 1),
    hostTeamIds: Array.isArray(d.hostTeamIds) ? (d.hostTeamIds as string[]) : ['renji'],
    guestTeamIds: Array.isArray(d.guestTeamIds) ? (d.guestTeamIds as string[]) : ['jin'],
    isPrivate: Boolean(d.isPrivate),
    status:
      d.status === 'ready' || d.status === 'playing' || d.status === 'finished' ? d.status : 'open',
    winnerUid: String(d.winnerUid ?? ''),
  };
}

export async function createMatchRoom(opts: {
  hostName: string;
  hostFighterId: string;
  stageId: StageId;
  matchFormat: '1v1' | 'teamBattle';
  teamSize: 1 | 2 | 3;
  hostTeamIds: string[];
  isPrivate: boolean;
}): Promise<MatchRoomRecord> {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in first to host a live room.');
  const roomRef = doc(collection(db, 'rooms'));
  const roomId = roomRef.id;
  const roomCode = makeRoomCode();
  const payload = {
    roomId,
    roomCode,
    hostUid: user.uid,
    hostName: opts.hostName.slice(0, 40) || 'Host',
    hostFighterId: sanitizeId(opts.hostFighterId),
    guestUid: '',
    guestName: '',
    guestFighterId: 'jin',
    stageId: opts.stageId,
    matchFormat: opts.matchFormat,
    teamSize: opts.teamSize,
    hostTeamIds: opts.hostTeamIds.slice(0, 3).map((id) => sanitizeId(id)),
    guestTeamIds: [],
    isPrivate: opts.isPrivate,
    status: 'open',
    winnerUid: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(roomRef, payload);
    return mapRoom(roomId, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `rooms/${roomId}`);
  }
}

export async function listOpenRooms(): Promise<MatchRoomRecord[]> {
  if (!auth.currentUser) return [];
  try {
    const q = query(
      collection(db, 'rooms'),
      where('isPrivate', '==', false),
      where('status', '==', 'open'),
      limit(20),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapRoom(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'rooms');
  }
}

export async function joinRoomByCodeOrId(opts: {
  roomCode?: string;
  roomId?: string;
  guestName: string;
  guestFighterId: string;
  guestTeamIds: string[];
}): Promise<MatchRoomRecord> {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in first to join a live room.');

  let target: MatchRoomRecord | null = null;
  if (opts.roomId) {
    try {
      const snap = await getDoc(doc(db, 'rooms', opts.roomId));
      if (snap.exists()) target = mapRoom(snap.id, snap.data());
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `rooms/${opts.roomId}`);
    }
  } else if (opts.roomCode) {
    const cleanCode = opts.roomCode.trim().toUpperCase();
    try {
      const q = query(
        collection(db, 'rooms'),
        where('roomCode', '==', cleanCode),
        where('status', '==', 'open'),
        limit(1),
      );
      const snap = await getDocs(q);
      if (!snap.empty) target = mapRoom(snap.docs[0].id, snap.docs[0].data());
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'rooms');
    }
  }

  if (!target) throw new Error('No open room found with that Room Code.');
  if (target.hostUid === user.uid) return target;
  if (target.guestUid && target.guestUid !== user.uid) {
    throw new Error('This match room already has 2 contenders.');
  }

  try {
    await updateDoc(doc(db, 'rooms', target.roomId), {
      guestUid: user.uid,
      guestName: opts.guestName.slice(0, 40) || 'Challenger',
      guestFighterId: sanitizeId(opts.guestFighterId),
      guestTeamIds: opts.guestTeamIds.slice(0, 3).map((id) => sanitizeId(id)),
      status: 'ready',
      updatedAt: serverTimestamp(),
    });
    return {
      ...target,
      guestUid: user.uid,
      guestName: opts.guestName,
      guestFighterId: opts.guestFighterId,
      guestTeamIds: opts.guestTeamIds,
      status: 'ready',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `rooms/${target.roomId}`);
  }
}

export async function updateRoomStatus(
  roomId: string,
  status: 'playing' | 'finished',
  winnerUid = '',
): Promise<void> {
  if (!auth.currentUser) return;
  try {
    await updateDoc(doc(db, 'rooms', roomId), {
      status,
      winnerUid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `rooms/${roomId}`);
  }
}

export function subscribeRoom(
  roomId: string,
  onRoom: (room: MatchRoomRecord | null) => void,
): Unsubscribe {
  if (!auth.currentUser || !roomId) return () => {};
  return onSnapshot(
    doc(db, 'rooms', roomId),
    (snap) => {
      onRoom(snap.exists() ? mapRoom(snap.id, snap.data()) : null);
    },
    (error) => handleFirestoreError(error, OperationType.GET, `rooms/${roomId}`),
  );
}

export async function sendRoomMessage(
  roomId: string,
  senderName: string,
  text: string,
): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const clean = text.trim().slice(0, 240);
  if (!clean) return;
  try {
    await addDoc(collection(db, 'rooms', roomId, 'messages'), {
      senderUid: user.uid,
      senderName: senderName.slice(0, 40),
      text: clean,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `rooms/${roomId}/messages`);
  }
}

export function subscribeRoomMessages(
  roomId: string,
  onMsgs: (msgs: ChatMessageRecord[]) => void,
): Unsubscribe {
  if (!auth.currentUser || !roomId) return () => {};
  const q = query(
    collection(db, 'rooms', roomId, 'messages'),
    orderBy('createdAt', 'desc'),
    limit(40),
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => {
          const data = d.data();
          const ts = data.createdAt?.toMillis ? data.createdAt.toMillis() : Date.now();
          return {
            id: d.id,
            senderUid: String(data.senderUid ?? ''),
            senderName: String(data.senderName ?? 'Player'),
            text: String(data.text ?? ''),
            createdAtMs: ts,
          };
        })
        .reverse();
      onMsgs(list);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, `rooms/${roomId}/messages`),
  );
}

/**
 * Real Peer-to-Peer WebRTC DataChannel + Optional Voice Chat Audio Manager
 * Uses Firebase Firestore subcollection `/rooms/{roomId}/signals` for SDP/ICE exchange.
 */
export class WebRtcSessionManager {
  private pc: RTCPeerConnection;
  private dc: RTCDataChannel | null = null;
  private localAudioStream: MediaStream | null = null;
  private remoteAudioEl: HTMLAudioElement | null = null;
  private unsubSignals: Unsubscribe | null = null;
  private seenSignals = new Set<string>();
  public readonly roomId: string;
  public readonly role: 'host' | 'guest';
  public voiceActive = false;

  constructor(
    roomId: string,
    role: 'host' | 'guest',
    private callbacks: {
      onStateFrame?: (frame: NetCombatFrame) => void;
      onGuestInput?: (pkt: GuestInputPacket) => void;
      onConnectionState?: (state: string) => void;
      onVoiceStatus?: (active: boolean) => void;
    },
  ) {
    this.roomId = roomId;
    this.role = role;
    this.pc = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
    });

    this.pc.onconnectionstatechange = () => {
      this.callbacks.onConnectionState?.(this.pc.connectionState);
    };

    this.pc.onicecandidate = (ev) => {
      if (ev.candidate) {
        void this.pushSignal('ice', JSON.stringify(ev.candidate.toJSON()));
      }
    };

    this.pc.ontrack = (ev) => {
      if (ev.streams[0]) {
        if (!this.remoteAudioEl) {
          this.remoteAudioEl = document.createElement('audio');
          this.remoteAudioEl.autoplay = true;
        }
        this.remoteAudioEl.srcObject = ev.streams[0];
        this.callbacks.onVoiceStatus?.(true);
      }
    };

    if (role === 'host') {
      const ch = this.pc.createDataChannel('combat', { ordered: false, maxRetransmits: 0 });
      this.attachChannel(ch);
    } else {
      this.pc.ondatachannel = (ev) => {
        this.attachChannel(ev.channel);
      };
    }
  }

  private attachChannel(ch: RTCDataChannel) {
    this.dc = ch;
    ch.onopen = () => this.callbacks.onConnectionState?.('connected');
    ch.onmessage = (ev) => {
      try {
        const msg = JSON.parse(String(ev.data)) as Record<string, unknown>;
        if (msg.k === 'frame' && msg.frame) {
          this.callbacks.onStateFrame?.(msg.frame as NetCombatFrame);
        } else if (msg.k === 'input' && msg.pkt) {
          this.callbacks.onGuestInput?.(msg.pkt as GuestInputPacket);
        }
      } catch {
        // Ignore malformed datachannel frame
      }
    };
  }

  private async pushSignal(kind: 'offer' | 'answer' | 'ice', payload: string) {
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    try {
      await addDoc(collection(db, 'rooms', this.roomId, 'signals'), {
        fromUid: uid,
        kind,
        payload,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `rooms/${this.roomId}/signals`);
    }
  }

  public async connect(): Promise<void> {
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    const q = query(
      collection(db, 'rooms', this.roomId, 'signals'),
      orderBy('createdAt', 'asc'),
      limit(60),
    );
    this.unsubSignals = onSnapshot(
      q,
      async (snap) => {
        for (const d of snap.docs) {
          if (this.seenSignals.has(d.id)) continue;
          this.seenSignals.add(d.id);
          const data = d.data();
          if (data.fromUid === uid) continue;
          const kind = String(data.kind ?? '');
          const payload = String(data.payload ?? '');
          try {
            if (kind === 'offer' && this.role === 'guest') {
              await this.pc.setRemoteDescription(JSON.parse(payload) as RTCSessionDescriptionInit);
              const answer = await this.pc.createAnswer();
              await this.pc.setLocalDescription(answer);
              await this.pushSignal('answer', JSON.stringify(answer));
            } else if (kind === 'answer' && this.role === 'host') {
              await this.pc.setRemoteDescription(JSON.parse(payload) as RTCSessionDescriptionInit);
            } else if (kind === 'ice') {
              await this.pc.addIceCandidate(new RTCIceCandidate(JSON.parse(payload) as RTCIceCandidateInit));
            }
          } catch {
            // Ignore race ICE before remoteDescription ready
          }
        }
      },
      (error) => handleFirestoreError(error, OperationType.LIST, `rooms/${this.roomId}/signals`),
    );

    if (this.role === 'host') {
      const offer = await this.pc.createOffer();
      await this.pc.setLocalDescription(offer);
      await this.pushSignal('offer', JSON.stringify(offer));
    }
  }

  public async toggleVoiceChat(): Promise<boolean> {
    if (this.voiceActive && this.localAudioStream) {
      for (const t of this.localAudioStream.getTracks()) {
        t.enabled = !t.enabled;
      }
      const next = this.localAudioStream.getTracks().some((t) => t.enabled);
      this.voiceActive = next;
      this.callbacks.onVoiceStatus?.(next);
      return next;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.localAudioStream = stream;
      for (const track of stream.getTracks()) {
        this.pc.addTrack(track, stream);
      }
      // Renegotiate offer/answer when adding mic track
      if (this.pc.signalingState === 'stable') {
        const offer = await this.pc.createOffer();
        await this.pc.setLocalDescription(offer);
        await this.pushSignal('offer', JSON.stringify(offer));
      }
      this.voiceActive = true;
      this.callbacks.onVoiceStatus?.(true);
      return true;
    } catch {
      this.voiceActive = false;
      this.callbacks.onVoiceStatus?.(false);
      return false;
    }
  }

  public sendFrame(frame: NetCombatFrame) {
    if (this.dc && this.dc.readyState === 'open') {
      this.dc.send(JSON.stringify({ k: 'frame', frame }));
    }
  }

  public sendGuestInput(pkt: GuestInputPacket) {
    if (this.dc && this.dc.readyState === 'open') {
      this.dc.send(JSON.stringify({ k: 'input', pkt }));
    }
  }

  public dispose() {
    this.unsubSignals?.();
    this.unsubSignals = null;
    if (this.dc) {
      this.dc.close();
      this.dc = null;
    }
    if (this.localAudioStream) {
      for (const t of this.localAudioStream.getTracks()) t.stop();
      this.localAudioStream = null;
    }
    if (this.remoteAudioEl) {
      this.remoteAudioEl.srcObject = null;
      this.remoteAudioEl = null;
    }
    this.pc.close();
  }
}
