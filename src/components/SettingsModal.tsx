import React, { useState } from 'react';
import {
  X,
  Volume2,
  Sliders,
  Smartphone,
  ShieldCheck,
  Trash2,
  Download,
} from 'lucide-react';
import {
  GameSettings,
  GraphicsQuality,
  PlayerProgress,
  TargetFpsMode,
  TouchControlsMode,
  computeTournamentRank,
} from '../game/storage';

interface SettingsModalProps {
  settings: GameSettings;
  progress: PlayerProgress;
  onUpdateSettings: (partial: Partial<GameSettings>) => void;
  onResetProgress: () => void;
  onOpenPrivacy: () => void;
  canInstallPwa: boolean;
  onInstallPwa: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  progress,
  onUpdateSettings,
  onResetProgress,
  onOpenPrivacy,
  canInstallPwa,
  onInstallPwa,
  onClose,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-6 animate-modal-enter"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[90vh] overflow-y-auto bg-[#0c0e17] border border-white/15 rounded-2xl p-5 sm:p-6 shadow-2xl text-stone-100"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/10">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
              Game Settings &amp; Profile
            </h2>
            <p className="text-xs text-stone-400">
              Preferences and tournament progress are saved automatically on your device.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Settings"
            className="min-w-[44px] min-h-[44px] rounded-lg bg-white/5 hover:bg-white/15 flex items-center justify-center text-stone-300 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="divide-y divide-white/10">
          {/* Audio & Haptics */}
          <section className="py-4 space-y-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-400 uppercase tracking-wider">
              <Volume2 className="w-4 h-4" />
              <span>Audio &amp; Feedback</span>
            </div>

            <div className="flex items-center justify-between gap-4">
              <span className="text-sm text-stone-200">Master Audio</span>
              <button
                type="button"
                onClick={() => onUpdateSettings({ muted: !settings.muted })}
                className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  settings.muted
                    ? 'bg-rose-500/20 border border-rose-400/50 text-rose-200'
                    : 'bg-amber-500 text-stone-950'
                }`}
              >
                {settings.muted ? 'Muted' : 'Enabled'}
              </button>
            </div>

            <label className="block space-y-1.5">
              <div className="flex justify-between text-xs text-stone-300">
                <span>Sound Effects Volume</span>
                <span className="font-mono-num">{Math.round(settings.sfxVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(settings.sfxVolume * 100)}
                onChange={(e) =>
                  onUpdateSettings({ sfxVolume: Number(e.target.value) / 100 })
                }
                className="w-full accent-amber-500 cursor-pointer"
              />
            </label>

            <label className="block space-y-1.5">
              <div className="flex justify-between text-xs text-stone-300">
                <span>Background Music Volume</span>
                <span className="font-mono-num">{Math.round(settings.musicVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(settings.musicVolume * 100)}
                onChange={(e) =>
                  onUpdateSettings({ musicVolume: Number(e.target.value) / 100 })
                }
                className="w-full accent-amber-500 cursor-pointer"
              />
            </label>

            <div className="flex items-center justify-between gap-4 pt-1">
              <div>
                <div className="text-sm text-stone-200">Hit Vibration</div>
                <div className="text-[11px] text-stone-400">
                  Tactile rumble on Android devices during heavy strikes
                </div>
              </div>
              <button
                type="button"
                onClick={() => onUpdateSettings({ vibration: !settings.vibration })}
                className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  settings.vibration
                    ? 'bg-amber-500 text-stone-950'
                    : 'bg-white/10 text-stone-300'
                }`}
              >
                {settings.vibration ? 'On' : 'Off'}
              </button>
            </div>
          </section>

          {/* Graphics Quality & Low-End Optimization */}
          <section className="py-4 space-y-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-400 uppercase tracking-wider">
              <Sliders className="w-4 h-4" />
              <span>Graphics &amp; Performance</span>
            </div>

            <div>
              <div className="text-xs text-stone-300 mb-2">
                Render Preset (Use Low for budget Android GPUs)
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {(['auto', 'low', 'medium', 'high'] as GraphicsQuality[]).map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => onUpdateSettings({ graphicsQuality: q })}
                    className={`min-h-[42px] rounded-lg text-xs font-semibold capitalize transition-colors cursor-pointer ${
                      settings.graphicsQuality === q
                        ? 'bg-amber-500 text-stone-950'
                        : 'bg-white/8 text-stone-300 hover:bg-white/15'
                    }`}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs text-stone-300 mb-2">
                Frame Rate Target (60 FPS Minimum · 120 FPS ProMotion / High-Refresh)
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    ['60', '60 FPS (Battery Saver)'],
                    ['120', '120 FPS (Ultra Smooth)'],
                  ] as Array<[TargetFpsMode, string]>
                ).map(([fpsMode, label]) => (
                  <button
                    key={fpsMode}
                    type="button"
                    onClick={() => onUpdateSettings({ targetFpsMode: fpsMode })}
                    className={`min-h-[42px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      settings.targetFpsMode === fpsMode
                        ? 'bg-cyan-400 text-stone-950'
                        : 'bg-white/8 text-stone-300 hover:bg-white/15'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-sm text-stone-200">Frame Rate Overlay</div>
                <div className="text-[11px] text-stone-400">
                  Display live FPS counter while tuning graphics presets
                </div>
              </div>
              <button
                type="button"
                onClick={() => onUpdateSettings({ showFps: !settings.showFps })}
                className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  settings.showFps
                    ? 'bg-amber-500 text-stone-950'
                    : 'bg-white/10 text-stone-300'
                }`}
              >
                {settings.showFps ? 'Shown' : 'Hidden'}
              </button>
            </div>
          </section>

          {/* Touch Controls */}
          <section className="py-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-400 uppercase tracking-wider">
              <Smartphone className="w-4 h-4" />
              <span>Touch Controls</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  ['auto', 'Auto Detect'],
                  ['always', 'Always On'],
                  ['off', 'Off'],
                ] as Array<[TouchControlsMode, string]>
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onUpdateSettings({ touchControlsMode: mode })}
                  className={`min-h-[42px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    settings.touchControlsMode === mode
                      ? 'bg-amber-500 text-stone-950'
                      : 'bg-white/8 text-stone-300 hover:bg-white/15'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </section>

          {/* Local Save Stats & Legal */}
          <section className="pt-4 space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center bg-[#141724] rounded-xl p-3">
              <div>
                <div className="text-[11px] text-stone-400">Rank</div>
                <div className="text-xs font-bold text-amber-300 truncate mt-0.5">
                  {computeTournamentRank(progress.totalWins, progress.level)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-stone-400">Wins / Matches</div>
                <div className="text-sm font-mono-num font-bold text-white mt-0.5">
                  {progress.totalWins} / {progress.matchesPlayed}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-stone-400">Best Combo</div>
                <div className="text-sm font-mono-num font-bold text-white mt-0.5">
                  {progress.highestCombo} Hits
                </div>
              </div>
              <div>
                <div className="text-[11px] text-stone-400">Arena Gold</div>
                <div className="text-sm font-mono-num font-bold text-amber-400 mt-0.5">
                  {progress.coins}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onOpenPrivacy}
                  className="min-h-[42px] px-3.5 rounded-lg bg-white/8 hover:bg-white/15 text-xs font-semibold text-stone-200 flex items-center gap-1.5 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>Privacy Policy</span>
                </button>
                {canInstallPwa && (
                  <button
                    type="button"
                    onClick={onInstallPwa}
                    className="min-h-[42px] px-3.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-xs font-semibold text-stone-950 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Install App</span>
                  </button>
                )}
              </div>

              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="min-h-[42px] px-3.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-xs font-semibold text-rose-300 flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Reset Save</span>
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onResetProgress();
                      setConfirmReset(false);
                    }}
                    className="min-h-[42px] px-3 rounded-lg bg-rose-600 text-white text-xs font-semibold cursor-pointer"
                  >
                    Confirm Wipe
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="min-h-[42px] px-3 rounded-lg bg-white/10 text-stone-300 text-xs font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
