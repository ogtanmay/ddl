import { Award, X } from 'lucide-react';
import { GameState } from '../game/types';

interface EndingModalProps {
  gameState: GameState;
  onContinueExploring: () => void;
}

export function EndingModal({ gameState, onContinueExploring }: EndingModalProps) {
  const ending = gameState.endingReached;
  if (!ending) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#2B1E16]/65 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="watercolor-card rounded-2xl w-full max-w-2xl overflow-hidden flex flex-col">
        <div className="relative h-52 w-full">
          <img
            src="/src/assets/images/title_palace_hill_1796699307502.jpg"
            alt="Devgarh and the hilltop palace"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#2B1E16]/85 via-[#2B1E16]/30 to-transparent" />
          <button
            type="button"
            onClick={onContinueExploring}
            aria-label="Close"
            className="absolute top-3 right-3 p-2 rounded-lg bg-[#F5EFE2]/90 text-[#2B1E16] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="absolute bottom-4 left-6 right-6 text-[#FAF6ED]">
            <p className="text-xs uppercase tracking-wider opacity-90">{ending.subtitle}</p>
            <h2 className="font-display text-3xl font-bold mt-0.5">{ending.title}</h2>
          </div>
        </div>

        <div className="p-6 flex flex-col gap-4">
          <p className="text-sm sm:text-base text-[#2B1E16] leading-relaxed">{ending.epilogue}</p>

          <div className="rounded-xl bg-[#EAE0CC]/70 p-4 grid grid-cols-3 gap-3 text-center">
            <div>
              <p className="text-xs text-[#6A584A]">Paintings</p>
              <p className="font-mono-tabular text-lg font-bold text-[#2B1E16]">
                {gameState.completedPaintings.length}/6
              </p>
            </div>
            <div>
              <p className="text-xs text-[#6A584A]">Palace Puzzles</p>
              <p className="font-mono-tabular text-lg font-bold text-[#2B1E16]">
                {gameState.solvedPuzzles.length}/8
              </p>
            </div>
            <div>
              <p className="text-xs text-[#6A584A]">Tea Orders Served</p>
              <p className="font-mono-tabular text-lg font-bold text-[#2B1E16]">
                {gameState.teaShop.totalServed}
              </p>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={onContinueExploring}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#C85A32] text-[#FAF6ED] text-sm font-semibold hover:bg-[#B24C27] cursor-pointer"
            >
              <Award className="w-4 h-4" />
              Continue Free-Roam in Devgarh
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
