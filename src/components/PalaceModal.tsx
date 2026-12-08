import { CheckCircle2, ScrollText, Sparkles, X } from 'lucide-react';
import { useState } from 'react';
import { EventBus, GAME_EVENTS } from '../game/EventBus';
import { AudioEngine } from '../game/systems/AudioEngine';
import { PalaceManager } from '../game/systems/PalaceManager';
import { WorldManager } from '../game/systems/WorldManager';
import { GameState } from '../game/types';

interface PalaceModalProps {
  mode: 'palace_puzzle' | 'inscription';
  dataId: string;
  gameState: GameState;
  onClose: () => void;
}

export function PalaceModal({ mode, dataId, gameState, onClose }: PalaceModalProps) {
  const [sequence, setSequence] = useState<string[]>([]);

  if (mode === 'inscription') {
    const ins = PalaceManager.getInscription(dataId);
    if (!ins) return null;
    return (
      <div className="fixed inset-0 z-40 bg-[#2B1E16]/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
        <div className="watercolor-card rounded-2xl w-full max-w-2xl overflow-hidden flex flex-col">
          <div className="relative h-44 w-full overflow-hidden">
            <img
              src="/src/assets/images/palace_courtyard_art_1796699309710.jpg"
              alt="15th-century sandstone courtyard"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#2B1E16]/80 via-[#2B1E16]/25 to-transparent" />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="absolute top-3 right-3 p-2 rounded-lg bg-[#F5EFE2]/90 text-[#2B1E16] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="absolute bottom-3 left-5 right-5 text-[#FAF6ED]">
              <p className="text-xs opacity-90">{ins.era}</p>
              <h2 className="font-display text-2xl font-bold">{ins.title}</h2>
            </div>
          </div>

          <div className="p-6 flex flex-col gap-4">
            <div className="rounded-xl bg-[#EAE0CC]/70 p-4 border border-[#4A3525]/15">
              <p className="font-display text-base italic text-[#2B1E16] leading-relaxed">
                “{ins.text}”
              </p>
            </div>
            <div className="flex items-start gap-2.5 text-sm text-[#4A3525]">
              <ScrollText className="w-4 h-4 text-[#C85A32] shrink-0 mt-1" />
              <p>{ins.historicalNote}</p>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-lg bg-[#C85A32] text-[#FAF6ED] text-sm font-semibold hover:bg-[#B24C27] cursor-pointer"
              >
                Record in Sketchbook
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const puzzle = PalaceManager.getPuzzle(dataId);
  if (!puzzle) return null;
  const alreadySolved = gameState.solvedPuzzles.includes(puzzle.id);

  const toggleOption = (opt: string) => {
    AudioEngine.playClick();
    if (sequence.includes(opt)) {
      setSequence(sequence.filter((o) => o !== opt));
    } else if (sequence.length < puzzle.correctSequence.length) {
      setSequence([...sequence, opt]);
    }
  };

  const handleSubmit = () => {
    const state = WorldManager.getState();
    const res = PalaceManager.attemptPuzzle(state, puzzle.id, sequence);
    WorldManager.notify();
    EventBus.emit(GAME_EVENTS.SHOW_TOAST, {
      message: res.message,
      tone: res.solved ? 'success' : 'warning',
    });
    if (res.solved) {
      onClose();
    } else {
      setSequence([]);
    }
  };

  return (
    <div className="fixed inset-0 z-40 bg-[#2B1E16]/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
      <div className="watercolor-card rounded-2xl w-full max-w-2xl p-6 flex flex-col gap-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#C85A32]">15th-Century Palace Mechanism</p>
            <h2 className="font-display text-2xl font-bold text-[#2B1E16]">{puzzle.title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-2 rounded-lg hover:bg-[#EAE0CC] text-[#6A584A] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-sm text-[#2B1E16] leading-relaxed">{puzzle.prompt}</p>

        <div className="rounded-xl bg-[#EAE0CC]/70 p-4 border border-[#4A3525]/15 flex flex-col gap-1.5">
          <p className="text-xs font-semibold text-[#6A584A]">Stone Clues</p>
          {puzzle.clues.map((clue, idx) => (
            <p key={idx} className="text-xs text-[#2B1E16]">
              • {clue}
            </p>
          ))}
        </div>

        {alreadySolved ? (
          <div className="rounded-xl bg-[#4E7A58]/15 p-4 flex items-center gap-2.5 text-sm font-medium text-[#4E7A58]">
            <CheckCircle2 className="w-5 h-5" />
            <span>
              Mechanism solved!
              {puzzle.unlocksAreaName ? ` Passage to ${puzzle.unlocksAreaName} is open.` : ''}
            </span>
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-2">
              <p className="text-xs font-semibold text-[#6A584A]">
                Select {puzzle.correctSequence.length} elements in order ({sequence.length}/
                {puzzle.correctSequence.length})
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                {puzzle.options.map((opt) => {
                  const orderIdx = sequence.indexOf(opt);
                  const selected = orderIdx !== -1;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => toggleOption(opt)}
                      className={`px-3.5 py-2.5 rounded-xl border text-left text-xs sm:text-sm font-medium flex items-center justify-between cursor-pointer transition-colors ${
                        selected
                          ? 'bg-[#C85A32] text-[#FAF6ED] border-[#C85A32]'
                          : 'bg-[#F5EFE2] text-[#2B1E16] border-[#4A3525]/15 hover:bg-[#EAE0CC]'
                      }`}
                    >
                      <span>{opt}</span>
                      {selected && (
                        <span className="font-mono-tabular text-xs font-bold">#{orderIdx + 1}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => setSequence([])}
                className="px-4 py-2 rounded-lg bg-[#EAE0CC] text-xs font-medium text-[#2B1E16] cursor-pointer"
              >
                Reset Sequence
              </button>
              <button
                type="button"
                disabled={sequence.length !== puzzle.correctSequence.length}
                onClick={handleSubmit}
                className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
                  sequence.length === puzzle.correctSequence.length
                    ? 'bg-[#C85A32] text-[#FAF6ED] hover:bg-[#B24C27] cursor-pointer'
                    : 'bg-[#6A584A]/25 text-[#6A584A] cursor-not-allowed'
                }`}
              >
                <Sparkles className="w-4 h-4" />
                Align Mechanism
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
