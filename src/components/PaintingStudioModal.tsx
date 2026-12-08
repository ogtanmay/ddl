import { Brush, CheckCircle2, Lock, X } from 'lucide-react';
import { useState } from 'react';
import { EventBus, GAME_EVENTS } from '../game/EventBus';
import { InventorySystem } from '../game/systems/InventorySystem';
import { PaintingSystem } from '../game/systems/PaintingSystem';
import { WorldManager } from '../game/systems/WorldManager';
import { GameState, PaintingDef } from '../game/types';

interface PaintingStudioModalProps {
  gameState: GameState;
  onClose: () => void;
}

function PaintingPreviewCanvas({ painting, completed }: { painting: PaintingDef; completed: boolean }) {
  const [c1, c2, c3, c4] = painting.paletteColors;
  return (
    <svg viewBox="0 0 320 180" className="w-full h-44 rounded-xl border border-[#4A3525]/20 bg-[#FAF6ED]">
      <defs>
        <linearGradient id={`sky_${painting.id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={c1} stopOpacity={completed ? 0.8 : 0.35} />
          <stop offset="100%" stopColor="#FAF6ED" />
        </linearGradient>
      </defs>
      <rect width="320" height="180" fill={`url(#sky_${painting.id})`} />
      {/* Distant hills */}
      <path d="M0,120 Q80,72 170,104 T320,92 L320,180 L0,180 Z" fill={c2} opacity={completed ? 0.65 : 0.25} />
      {/* Motif silhouette */}
      {painting.motif === 'palace_silhouette' || painting.motif === 'royal_observatory' ? (
        <g fill={c3} stroke={c4} strokeWidth="1.5" opacity={completed ? 0.95 : 0.3}>
          <rect x="112" y="54" width="96" height="44" rx="2" />
          <path d="M138,54 Q160,26 182,54 Z" />
          <circle cx="122" cy="48" r="10" />
          <circle cx="198" cy="48" r="10" />
        </g>
      ) : painting.motif === 'river_boats' ? (
        <g opacity={completed ? 0.92 : 0.3}>
          <rect x="0" y="118" width="320" height="62" fill={c4} opacity="0.45" />
          <path d="M90,136 Q135,154 180,136 Z" fill={c2} stroke={c4} strokeWidth="1.5" />
          <circle cx="240" cy="48" r="16" fill={c3} />
        </g>
      ) : (
        <g opacity={completed ? 0.92 : 0.3}>
          <circle cx="160" cy="78" r="36" fill={c2} />
          <rect x="152" y="88" width="16" height="54" fill={c4} />
          <circle cx="240" cy="42" r="14" fill={c3} />
        </g>
      )}
      {!completed && (
        <text x="160" y="164" textAnchor="middle" fontSize="11" fill="#6A584A">
          Pencil Underdrawing · Ready for Watercolor Wash
        </text>
      )}
    </svg>
  );
}

export function PaintingStudioModal({ gameState, onClose }: PaintingStudioModalProps) {
  const paintings = PaintingSystem.getAllPaintings();
  const [selectedId, setSelectedId] = useState(paintings[0].id);
  const [washPasses, setWashPasses] = useState(0);

  const selected = PaintingSystem.getPainting(selectedId) ?? paintings[0];
  const unlocked = PaintingSystem.isUnlocked(gameState, selected);
  const completed = gameState.completedPaintings.includes(selected.id);
  const hasPigments = PaintingSystem.hasPigments(gameState, selected);

  const handleBrushWash = () => {
    if (!unlocked || completed || !hasPigments) return;
    if (washPasses < 2) {
      setWashPasses((p) => p + 1);
      return;
    }
    const state = WorldManager.getState();
    const res = PaintingSystem.completePainting(state, selected.id);
    setWashPasses(0);
    WorldManager.notify();
    EventBus.emit(GAME_EVENTS.SHOW_TOAST, {
      message: res.message,
      tone: res.ok ? 'success' : 'warning',
    });
  };

  return (
    <div className="fixed inset-0 z-40 bg-[#2B1E16]/45 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
      <div className="watercolor-card rounded-2xl w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#4A3525]/15">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#2B1E16]">
              Aarav’s Watercolor Studio
            </h2>
            <p className="text-xs text-[#6A584A]">
              Completed Works: {gameState.completedPaintings.length} / {paintings.length} · Natural Pigment Gallery
            </p>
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
            {paintings.map((p) => {
              const isDone = gameState.completedPaintings.includes(p.id);
              const isOpen = PaintingSystem.isUnlocked(gameState, p);
              const active = p.id === selected.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(p.id);
                    setWashPasses(0);
                  }}
                  className={`px-3.5 py-2.5 rounded-xl border text-left flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#C85A32] text-[#FAF6ED] border-[#C85A32]'
                      : 'bg-[#F5EFE2] text-[#2B1E16] border-[#4A3525]/15 hover:bg-[#EAE0CC]'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{p.title}</p>
                    <p className={`text-[11px] truncate ${active ? 'text-[#FAF6ED]/85' : 'text-[#6A584A]'}`}>
                      {p.locationHint}
                    </p>
                  </div>
                  {isDone ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  ) : !isOpen ? (
                    <Lock className="w-4 h-4 shrink-0 opacity-65" />
                  ) : null}
                </button>
              );
            })}
          </div>

          <div className="md:col-span-3 bg-[#EAE0CC]/65 rounded-xl p-5 border border-[#4A3525]/12 flex flex-col justify-between gap-4">
            <div className="flex flex-col gap-3">
              <PaintingPreviewCanvas painting={selected} completed={completed || washPasses > 0} />

              <div className="flex items-center justify-between">
                <h3 className="font-display text-xl font-bold text-[#2B1E16]">{selected.title}</h3>
                <span className="text-xs text-[#6A584A]">Chapter {selected.chapterUnlock}+</span>
              </div>

              <p className="text-sm text-[#4A3525] leading-relaxed">
                {completed
                  ? selected.historicalInsight
                  : unlocked
                    ? `Reference study from ${selected.locationHint}. Blend the natural pigments below to complete three watercolor layers.`
                    : `Explore ${selected.locationHint} and advance to Chapter ${selected.chapterUnlock} to unlock this reference.`}
              </p>

              {!completed && (
                <div className="flex flex-col gap-1.5 pt-1">
                  <p className="text-xs font-semibold text-[#6A584A]">Required Natural Pigments</p>
                  {selected.requiredPigments.map((req) => {
                    const def = InventorySystem.getItemDef(req.itemId);
                    const owned = InventorySystem.getCount(gameState, req.itemId);
                    const ok = owned >= req.quantity;
                    return (
                      <div key={req.itemId} className="flex items-center justify-between text-xs bg-[#F5EFE2] px-3 py-1.5 rounded-lg border border-[#4A3525]/10">
                        <span className="font-medium text-[#2B1E16]">{def?.name ?? req.itemId}</span>
                        <span className={`font-mono-tabular font-semibold ${ok ? 'text-[#4E7A58]' : 'text-[#C85A32]'}`}>
                          {owned} / {req.quantity}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {completed ? (
              <div className="rounded-lg bg-[#4E7A58]/15 px-4 py-2.5 text-xs font-semibold text-[#4E7A58] text-center">
                Exhibited in Aarav’s Watercolor Collection
              </div>
            ) : (
              <button
                type="button"
                disabled={!unlocked || !hasPigments}
                onClick={handleBrushWash}
                className={`w-full py-3 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors ${
                  unlocked && hasPigments
                    ? 'bg-[#C85A32] text-[#FAF6ED] hover:bg-[#B24C27] cursor-pointer'
                    : 'bg-[#6A584A]/25 text-[#6A584A] cursor-not-allowed'
                }`}
              >
                <Brush className="w-4 h-4" />
                {!unlocked
                  ? 'Reference Locked'
                  : !hasPigments
                    ? 'Gather Required Pigments'
                    : washPasses === 0
                      ? 'Apply Base Ochre Wash (1/3)'
                      : washPasses === 1
                        ? 'Layer Midtone Color (2/3)'
                        : 'Finish Ink & Highlights (3/3)'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
