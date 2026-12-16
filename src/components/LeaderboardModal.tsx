import React, { useCallback, useEffect, useState } from 'react';
import {
  Check,
  CloudUpload,
  Copy,
  Globe,
  LogIn,
  LogOut,
  RefreshCw,
  Trophy,
  UserCheck,
  X,
} from 'lucide-react';
import { FIGHTERS } from '../game/fighters';
import {
  AuthUserInfo,
  LeaderboardRow,
  fetchGlobalLeaderboard,
  getCurrentAuthHost,
  loadCloudSave,
  signInAsGuest,
  signInWithFacebook,
  signInWithGoogle,
  signOutAccount,
  syncPlayerToCloud,
} from '../game/leaderboard';
import { PlayerProgress, computeTournamentRank } from '../game/storage';

interface LeaderboardModalProps {
  progress: PlayerProgress;
  favoriteFighterId: string;
  authUser: AuthUserInfo | null;
  onApplyCloudMerge: (cloud: Partial<PlayerProgress>) => void;
  onUpdatePlayerHandle: (handle: string) => void;
  onClose: () => void;
}

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({
  progress,
  favoriteFighterId,
  authUser,
  onApplyCloudMerge,
  onUpdatePlayerHandle,
  onClose,
}) => {
  const [rows, setRows] = useState<LeaderboardRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [copiedHost, setCopiedHost] = useState(false);
  const [handleInput, setHandleInput] = useState(progress.playerHandle || 'Contender');

  useEffect(() => {
    if (progress.playerHandle) {
      setHandleInput(progress.playerHandle);
    }
  }, [progress.playerHandle]);

  const loadRows = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const list = await fetchGlobalLeaderboard(25);
      setRows(list);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? 'Could not reach online leaderboard right now. Check connection and try Refresh.'
          : 'Failed to load global rankings.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRows();
  }, [loadRows]);

  const handleAuth = async (fn: () => Promise<AuthUserInfo>) => {
    setErrorMsg('');
    setStatusMsg('');
    try {
      const user = await fn();
      const cloud = await loadCloudSave();
      if (cloud) {
        onApplyCloudMerge(cloud);
        setStatusMsg(`Signed in via ${user.providerLabel} & restored Cloud Save for ${user.displayName}!`);
      } else {
        await syncPlayerToCloud(progress, favoriteFighterId);
        setStatusMsg(`Signed in via ${user.providerLabel} as ${user.displayName} & synced!`);
      }
      await loadRows();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Sign-in was cancelled or blocked.');
    }
  };

  const authHost = getCurrentAuthHost();
  const isDomainErr =
    errorMsg.includes('Authorized domains') || errorMsg.includes('unauthorized');
  const handleCopyHost = () => {
    navigator.clipboard?.writeText(authHost).catch(() => {});
    setCopiedHost(true);
    window.setTimeout(() => setCopiedHost(false), 1800);
  };

  const handleSignOut = async () => {
    setErrorMsg('');
    setStatusMsg('');
    try {
      await signOutAccount();
      setStatusMsg('Signed out.');
    } catch {
      setErrorMsg('Unable to sign out right now.');
    }
  };

  const handleSync = async () => {
    setErrorMsg('');
    setStatusMsg('');
    const trimmed = handleInput.trim().slice(0, 40) || 'Contender';
    if (trimmed !== progress.playerHandle) {
      onUpdatePlayerHandle(trimmed);
    }
    setSyncing(true);
    try {
      await syncPlayerToCloud(
        { ...progress, playerHandle: trimmed },
        favoriteFighterId,
      );
      setStatusMsg('Rankings & score synced to global leaderboard!');
      await loadRows();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Score sync failed.');
    } finally {
      setSyncing(false);
    }
  };

  const localRank = computeTournamentRank(progress.totalWins, progress.level);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-2.5 sm:p-5 bg-black/82">
      <div className="w-full max-w-4xl bg-[#0b0e17] border border-sky-400/35 rounded-xl p-3.5 sm:p-6 shadow-2xl max-h-[90vh] flex flex-col animate-modal-enter overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-sky-500/20 border border-sky-400/50 flex items-center justify-center">
              <Globe className="w-5 h-5 text-sky-400" />
            </div>
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white tracking-wide">
                WORLD CHAMPIONSHIP LEADERBOARD
              </h2>
              <p className="text-xs text-stone-400">
                Live Firebase rankings across global contenders · Top 25 by Rank Points &amp; MMR
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void loadRows()}
              disabled={loading}
              className="min-h-[36px] px-3 rounded-md bg-white/5 hover:bg-white/15 border border-white/10 text-xs font-semibold text-stone-200 flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Leaderboard"
              className="p-2 rounded-md bg-white/5 hover:bg-white/15 text-stone-300 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Account & Sync Bar */}
        <div className="my-3 rounded-xl bg-[#121625] border border-white/12 p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {authUser ? (
              <>
                <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-emerald-500/15 border border-emerald-400/40 text-xs text-emerald-300">
                  <UserCheck className="w-4 h-4" />
                  <span className="font-semibold">
                    {authUser.providerLabel}: {authUser.displayName}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  className="min-h-[34px] px-2.5 rounded-md bg-white/5 hover:bg-white/15 text-xs text-stone-300 flex items-center gap-1 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </>
            ) : (
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void handleAuth(signInWithGoogle)}
                  className="min-h-[36px] px-3 rounded-md bg-sky-500 hover:bg-sky-400 text-stone-950 font-bold text-xs flex items-center gap-1 cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Google</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleAuth(signInWithFacebook)}
                  className="min-h-[36px] px-3 rounded-md bg-[#1877F2] hover:brightness-110 text-white font-bold text-xs flex items-center gap-1 cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Facebook</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleAuth(signInAsGuest)}
                  className="min-h-[36px] px-3 rounded-md bg-white/10 hover:bg-white/20 text-stone-200 font-semibold text-xs flex items-center gap-1 cursor-pointer"
                >
                  <span>Guest</span>
                </button>
              </div>
            )}

            <div className="text-xs text-stone-400">
              ID <span className="text-white font-mono-num">{progress.playerId}</span> ·{' '}
              <span className="text-amber-300 font-semibold">
                {localRank} · {progress.rankedMmr} MMR · {progress.points} Pts
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={handleInput}
              maxLength={40}
              onChange={(e) => setHandleInput(e.target.value)}
              onBlur={() => onUpdatePlayerHandle(handleInput.trim().slice(0, 40) || 'Contender')}
              placeholder="Fighter Handle"
              aria-label="Leaderboard Display Handle"
              className="min-h-[36px] w-44 px-3 rounded-md bg-[#090b12] border border-white/15 text-xs text-white focus:outline-none focus:border-amber-400"
            />
            <button
              type="button"
              disabled={!authUser || syncing}
              onClick={() => void handleSync()}
              className="min-h-[36px] px-3.5 rounded-md bg-gradient-to-r from-amber-500 to-orange-500 hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed text-stone-950 font-display font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
            >
              <CloudUpload className="w-4 h-4" />
              <span>{syncing ? 'Syncing...' : 'Sync Score'}</span>
            </button>
          </div>
        </div>

        {statusMsg && (
          <div className="mb-2 px-3 py-2 rounded-md bg-emerald-500/15 border border-emerald-400/40 text-xs text-emerald-300">
            {statusMsg}
          </div>
        )}
        {errorMsg && (
          <div className="mb-2 px-3 py-2 rounded-md bg-rose-500/15 border border-rose-400/40 text-xs text-rose-300 flex flex-wrap items-center justify-between gap-2">
            <span className="flex-1 min-w-[200px]">{errorMsg}</span>
            {isDomainErr && (
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleCopyHost}
                  className="px-2 py-1 rounded bg-white/15 hover:bg-white/25 text-white font-semibold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                >
                  {copiedHost ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedHost ? 'Copied' : 'Copy Domain'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleAuth(signInAsGuest)}
                  className="px-2 py-1 rounded bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-[11px] cursor-pointer"
                >
                  Guest Cloud Save
                </button>
              </div>
            )}
          </div>
        )}

        {/* Leaderboard Table */}
        <div className="flex-1 overflow-y-auto rounded-lg border border-white/10 bg-[#0d101b]">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#14192b] text-stone-400 font-display uppercase tracking-wider sticky top-0">
              <tr>
                <th className="py-2.5 px-3 w-10">#</th>
                <th className="py-2.5 px-3">Player</th>
                <th className="py-2.5 px-3 hidden sm:table-cell">Main Fighter</th>
                <th className="py-2.5 px-3 hidden md:table-cell">Rank Title</th>
                <th className="py-2.5 px-3 text-right">LV</th>
                <th className="py-2.5 px-3 text-right hidden sm:table-cell">MMR</th>
                <th className="py-2.5 px-3 text-right">Wins</th>
                <th className="py-2.5 px-3 text-right">Points</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-stone-400">
                    Loading global championship standings...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-stone-400">
                    No contenders posted yet. Sign in with Google, Facebook, or Guest to claim #1!
                  </td>
                </tr>
              ) : (
                rows.map((row, idx) => {
                  const isMe = authUser?.uid === row.uid;
                  const fighter = FIGHTERS.find((f) => f.id === row.favoriteFighterId);
                  return (
                    <tr
                      key={row.uid}
                      className={
                        isMe
                          ? 'bg-amber-500/15 text-amber-100 font-semibold'
                          : 'hover:bg-white/5 text-stone-200'
                      }
                    >
                      <td className="py-2.5 px-3 font-mono-num font-bold">
                        {idx === 0 ? (
                          <span className="inline-flex items-center gap-1 text-amber-400">
                            <Trophy className="w-3.5 h-3.5" /> 1
                          </span>
                        ) : (
                          idx + 1
                        )}
                      </td>
                      <td className="py-2.5 px-3 truncate max-w-[140px]">
                        {row.displayName} {isMe && <span className="text-amber-400">(You)</span>}
                      </td>
                      <td className="py-2.5 px-3 hidden sm:table-cell text-stone-300">
                        {fighter ? fighter.name : row.favoriteFighterId}
                      </td>
                      <td className="py-2.5 px-3 hidden md:table-cell text-amber-300">
                        {row.rankTitle}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num">{row.level}</td>
                      <td className="py-2.5 px-3 text-right font-mono-num hidden sm:table-cell text-cyan-300">
                        {row.rankedMmr}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num text-emerald-300">
                        {row.wins}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num font-bold text-amber-300">
                        {row.points}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
