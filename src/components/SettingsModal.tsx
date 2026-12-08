import { Volume2, VolumeX, X } from 'lucide-react';
import { AudioEngine } from '../game/systems/AudioEngine';
import { GameSettings } from '../game/types';

interface SettingsModalProps {
  settings: GameSettings;
  onUpdate: (next: GameSettings) => void;
  onClose: () => void;
}

export function SettingsModal({ settings, onUpdate, onClose }: SettingsModalProps) {
  const update = (patch: Partial<GameSettings>) => {
    const next = { ...settings, ...patch };
    AudioEngine.updateSettings(next);
    onUpdate(next);
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#2B1E16]/45 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
      <div className="watercolor-card rounded-2xl w-full max-w-lg p-6 flex flex-col gap-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold text-[#2B1E16]">Settings</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-2 rounded-lg hover:bg-[#EAE0CC] text-[#6A584A] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-[#2B1E16]">Audio Playback</span>
            <button
              type="button"
              onClick={() => update({ muted: !settings.muted })}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#EAE0CC] text-xs font-semibold text-[#2B1E16] cursor-pointer"
            >
              {settings.muted ? <VolumeX className="w-4 h-4 text-[#C85A32]" /> : <Volume2 className="w-4 h-4 text-[#4E7A58]" />}
              {settings.muted ? 'Muted' : 'Sound On'}
            </button>
          </div>

          <label className="flex flex-col gap-1.5 text-sm text-[#2B1E16]">
            <div className="flex justify-between">
              <span>Raga Music & Ambience</span>
              <span className="font-mono-tabular text-xs text-[#6A584A]">
                {Math.round(settings.musicVolume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.musicVolume}
              onChange={(e) => update({ musicVolume: Number(e.target.value) })}
              className="accent-[#C85A32]"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-sm text-[#2B1E16]">
            <div className="flex justify-between">
              <span>Sound Effects</span>
              <span className="font-mono-tabular text-xs text-[#6A584A]">
                {Math.round(settings.sfxVolume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.sfxVolume}
              onChange={(e) => update({ sfxVolume: Number(e.target.value) })}
              className="accent-[#C85A32]"
            />
          </label>

          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-[#2B1E16]">
              Mobile Virtual Joystick & Touch Buttons
            </span>
            <div className="grid grid-cols-3 gap-2">
              {([
                { id: 'auto', label: 'Auto-Detect' },
                { id: 'always', label: 'Always On' },
                { id: 'off', label: 'Desktop Only' },
              ] as const).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => update({ mobileControlsMode: opt.id })}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                    settings.mobileControlsMode === opt.id
                      ? 'bg-[#C85A32] text-[#FAF6ED]'
                      : 'bg-[#EAE0CC] text-[#2B1E16] hover:bg-[#DFD2BA]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
