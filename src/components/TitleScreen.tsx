import { BookOpen, Play, RotateCcw, Settings } from 'lucide-react';
import { AudioEngine } from '../game/systems/AudioEngine';
import { SaveLoadManager } from '../game/systems/SaveLoadManager';

interface TitleScreenProps {
  onNewGame: () => void;
  onContinue: () => void;
  onOpenLoad: () => void;
  onOpenSettings: () => void;
}

export function TitleScreen({
  onNewGame,
  onContinue,
  onOpenLoad,
  onOpenSettings,
}: TitleScreenProps) {
  const hasSave = SaveLoadManager.hasAnySave();

  const handleAction = (fn: () => void) => {
    AudioEngine.unlock();
    AudioEngine.playClick();
    fn();
  };

  return (
    <div className="relative w-full h-full flex items-center justify-between overflow-hidden bg-[#F5EFE2]">
      {/* Background Watercolor Vista */}
      <img
        src="/src/assets/images/title_palace_hill_1796699307502.jpg"
        alt="Devgarh Village and the distant hilltop palace at golden hour"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover"
      />
      {/* Measured contrast scrim for legibility */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#F5EFE2]/95 via-[#F5EFE2]/78 to-transparent" />

      <div className="relative z-10 max-w-xl px-8 sm:px-14 py-10 flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <p className="text-xs font-medium tracking-wider uppercase text-[#6A584A]">
            Rural India · 1996 · Watercolor Adventure
          </p>
          <h1 className="font-display text-4xl sm:text-6xl font-bold text-[#2B1E16] leading-[1.06] text-balance">
            Beyond the Palace
          </h1>
          <p className="text-base sm:text-lg text-[#4A3525] leading-relaxed max-w-md mt-2">
            Step into sixteen-year-old Aarav’s summer in Devgarh—tend crops, brew masala chai,
            sketch sun-washed ruins, and uncover a forgotten 15th-century guild on the hill.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-2">
          {hasSave && (
            <button
              type="button"
              onClick={() => handleAction(onContinue)}
              className="inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-lg bg-[#C85A32] text-[#FAF6ED] font-semibold text-sm hover:bg-[#B24C27] transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
            >
              <Play className="w-4 h-4" />
              Continue Journey
            </button>
          )}

          <button
            type="button"
            onClick={() => handleAction(onNewGame)}
            className={`inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-lg font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              hasSave
                ? 'bg-[#EAE0CC] text-[#2B1E16] border border-[#2B1E16]/20 hover:bg-[#DFD2BA]'
                : 'bg-[#C85A32] text-[#FAF6ED] hover:bg-[#B24C27] shadow-sm'
            }`}
          >
            <RotateCcw className="w-4 h-4" />
            New Game
          </button>

          <button
            type="button"
            onClick={() => handleAction(onOpenLoad)}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#F5EFE2]/90 text-[#2B1E16] border border-[#2B1E16]/20 hover:bg-[#EAE0CC] text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookOpen className="w-4 h-4" />
            Load Save
          </button>

          <button
            type="button"
            onClick={() => handleAction(onOpenSettings)}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#F5EFE2]/90 text-[#2B1E16] border border-[#2B1E16]/20 hover:bg-[#EAE0CC] text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Settings className="w-4 h-4" />
            Settings
          </button>
        </div>

        <p className="text-xs text-[#6A584A] pt-2">
          Move with WASD or Arrow Keys · Hold Shift to Run · Press E or Space to Interact
        </p>
      </div>
    </div>
  );
}
