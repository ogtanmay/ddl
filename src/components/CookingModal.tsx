import { Flame, Utensils, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { EventBus, GAME_EVENTS } from '../game/EventBus';
import { AudioEngine } from '../game/systems/AudioEngine';
import { CookingSystem } from '../game/systems/CookingSystem';
import { InventorySystem } from '../game/systems/InventorySystem';
import { WorldManager } from '../game/systems/WorldManager';
import { GameState } from '../game/types';

interface CookingModalProps {
  gameState: GameState;
  onClose: () => void;
}

export function CookingModal({ gameState, onClose }: CookingModalProps) {
  const recipes = CookingSystem.getAllRecipes();
  const [selectedId, setSelectedId] = useState(recipes[0].id);
  const [cookingActive, setCookingActive] = useState(false);
  const [progress, setProgress] = useState(0);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);

  const selected = CookingSystem.getRecipe(selectedId) ?? recipes[0];
  const canCook = CookingSystem.canCook(gameState, selected.id);

  useEffect(() => {
    if (!cookingActive) return;
    startRef.current = performance.now();
    const durationMs = selected.cookSeconds * 1000;

    const tick = (now: number) => {
      const elapsed = now - startRef.current;
      const pct = Math.min(1, elapsed / durationMs);
      setProgress(pct);
      if (pct < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        finishCook(1);
      }
    };
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [cookingActive, selected.id]);

  const startCook = () => {
    if (!canCook) return;
    AudioEngine.playSizzle();
    setProgress(0);
    setCookingActive(true);
  };

  const finishCook = (finalProgress = progress) => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    setCookingActive(false);
    const state = WorldManager.getState();
    const res = CookingSystem.finishCooking(state, selected.id, finalProgress);
    WorldManager.notify();
    EventBus.emit(GAME_EVENTS.SHOW_TOAST, {
      message: res.ok ? `${res.message} (Sells for ₹${res.sellPrice})` : res.message,
      tone: res.ok ? 'success' : 'warning',
    });
  };

  return (
    <div className="fixed inset-0 z-40 bg-[#2B1E16]/45 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
      <div className="watercolor-card rounded-2xl w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#4A3525]/15">
          <div className="flex items-center gap-3">
            <Flame className="w-5 h-5 text-[#C85A32]" />
            <div>
              <h2 className="font-display text-2xl font-bold text-[#2B1E16]">Meera’s Clay Chulha</h2>
              <p className="text-xs text-[#6A584A]">
                Prepare Indian dishes · Stop the simmer inside the golden zone for Masterpiece quality
              </p>
            </div>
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

        <div className="p-6 overflow-y-auto watercolor-scroll grid grid-cols-1 md:grid-cols-5 gap-6">
          <div className="md:col-span-2 flex flex-col gap-2">
            {recipes.map((r) => {
              const ready = CookingSystem.canCook(gameState, r.id);
              const active = r.id === selected.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  disabled={cookingActive}
                  onClick={() => setSelectedId(r.id)}
                  className={`px-3.5 py-2.5 rounded-xl border text-left flex items-center justify-between transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#C85A32] text-[#FAF6ED] border-[#C85A32]'
                      : 'bg-[#F5EFE2] text-[#2B1E16] border-[#4A3525]/15 hover:bg-[#EAE0CC]'
                  }`}
                >
                  <span className="text-sm font-semibold">{r.name}</span>
                  <span className={`text-xs font-mono-tabular ${active ? 'text-[#FAF6ED]' : ready ? 'text-[#4E7A58]' : 'text-[#6A584A]'}`}>
                    {ready ? 'Ready' : `₹${r.baseSellPrice}`}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="md:col-span-3 bg-[#EAE0CC]/65 rounded-xl p-5 border border-[#4A3525]/12 flex flex-col justify-between gap-5">
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-2xl font-bold text-[#2B1E16]">{selected.name}</h3>
                <span className="font-mono-tabular text-xs font-semibold text-[#C85A32]">
                  Base Value ₹{selected.baseSellPrice}
                </span>
              </div>
              <p className="text-sm text-[#4A3525] leading-relaxed">{selected.description}</p>

              <div className="pt-2">
                <p className="text-xs font-semibold text-[#6A584A] mb-2">Required Ingredients</p>
                <div className="flex flex-col gap-1.5">
                  {selected.ingredients.map((ing) => {
                    const def = InventorySystem.getItemDef(ing.itemId);
                    const owned = InventorySystem.getCount(gameState, ing.itemId);
                    const enough = owned >= ing.quantity;
                    return (
                      <div key={ing.itemId} className="flex items-center justify-between text-xs bg-[#F5EFE2] px-3 py-2 rounded-lg border border-[#4A3525]/10">
                        <span className="font-medium text-[#2B1E16]">{def?.name ?? ing.itemId}</span>
                        <span className={`font-mono-tabular font-semibold ${enough ? 'text-[#4E7A58]' : 'text-[#C85A32]'}`}>
                          {owned} / {ing.quantity}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Simmering Bar */}
            <div className="flex flex-col gap-3">
              <div className="relative h-6 rounded-full bg-[#F5EFE2] border border-[#4A3525]/25 overflow-hidden">
                <div
                  style={{
                    left: `${selected.idealWindowStart * 100}%`,
                    width: `${(selected.idealWindowEnd - selected.idealWindowStart) * 100}%`,
                  }}
                  className="absolute inset-y-0 bg-[#D99B26]/45 border-x border-[#D99B26]"
                />
                <div
                  style={{ width: `${progress * 100}%` }}
                  className="h-full bg-[#C85A32] transition-none"
                />
              </div>

              {cookingActive ? (
                <button
                  type="button"
                  onClick={() => finishCook(progress)}
                  className="w-full py-3 rounded-xl bg-[#4E7A58] text-[#FAF6ED] font-semibold text-sm hover:bg-[#3E6346] cursor-pointer"
                >
                  Take Off Flame Now!
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!canCook}
                  onClick={startCook}
                  className={`w-full py-3 rounded-xl font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors ${
                    canCook
                      ? 'bg-[#C85A32] text-[#FAF6ED] hover:bg-[#B24C27] cursor-pointer'
                      : 'bg-[#6A584A]/25 text-[#6A584A] cursor-not-allowed'
                  }`}
                >
                  <Utensils className="w-4 h-4" />
                  {canCook ? `Start Cooking ${selected.name}` : 'Gather Missing Ingredients'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
