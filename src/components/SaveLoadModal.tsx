import { FolderOpen, Save, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { EventBus, GAME_EVENTS } from '../game/EventBus';
import { AudioEngine } from '../game/systems/AudioEngine';
import { SaveLoadManager } from '../game/systems/SaveLoadManager';
import { WorldManager } from '../game/systems/WorldManager';

interface SaveLoadModalProps {
  inGame: boolean;
  onLoaded: () => void;
  onClose: () => void;
}

export function SaveLoadModal({ inGame, onLoaded, onClose }: SaveLoadModalProps) {
  const [slots, setSlots] = useState(() => SaveLoadManager.listSlots());

  const refresh = () => setSlots(SaveLoadManager.listSlots());

  const handleSave = (slotKey: 'auto' | 'slot1' | 'slot2' | 'slot3') => {
    AudioEngine.playChime();
    const ok = SaveLoadManager.saveGame(WorldManager.getState(), slotKey);
    refresh();
    EventBus.emit(GAME_EVENTS.SHOW_TOAST, {
      message: ok ? 'Saved your journey to local sketchbook.' : 'Unable to save to storage.',
      tone: ok ? 'success' : 'warning',
    });
  };

  const handleLoad = (slotKey: 'auto' | 'slot1' | 'slot2' | 'slot3') => {
    AudioEngine.unlock();
    AudioEngine.playClick();
    const loaded = SaveLoadManager.loadGame(slotKey);
    if (!loaded) return;
    WorldManager.loadState(loaded);
    onLoaded();
    onClose();
  };

  const handleDelete = (slotKey: 'auto' | 'slot1' | 'slot2' | 'slot3') => {
    AudioEngine.playClick();
    SaveLoadManager.deleteSlot(slotKey);
    refresh();
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#2B1E16]/45 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
      <div className="watercolor-card rounded-2xl w-full max-w-2xl p-6 flex flex-col gap-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#2B1E16]">Save & Load Sketchbooks</h2>
            <p className="text-xs text-[#6A584A]">
              Stored locally on your device for offline play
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

        <div className="flex flex-col gap-3">
          {slots.map((s) => {
            const key = s.slotKey as 'auto' | 'slot1' | 'slot2' | 'slot3';
            return (
              <div
                key={s.slotKey}
                className="rounded-xl bg-[#F5EFE2] border border-[#4A3525]/15 p-4 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <h3 className="font-display text-base font-bold text-[#2B1E16]">{s.label}</h3>
                  {s.exists ? (
                    <p className="text-xs text-[#6A584A] font-mono-tabular">
                      Chapter {s.chapter} · Day {s.day} ({s.season}) · ₹{s.rupees}
                    </p>
                  ) : (
                    <p className="text-xs text-[#6A584A]">Empty slot</p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {inGame && s.slotKey !== 'auto' && (
                    <button
                      type="button"
                      onClick={() => handleSave(key)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#4E7A58] text-[#FAF6ED] text-xs font-semibold hover:bg-[#3E6346] cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      Save
                    </button>
                  )}
                  {s.exists && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleLoad(key)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#C85A32] text-[#FAF6ED] text-xs font-semibold hover:bg-[#B24C27] cursor-pointer"
                      >
                        <FolderOpen className="w-3.5 h-3.5" />
                        Load
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(key)}
                        aria-label="Delete Save"
                        className="p-2 rounded-lg bg-[#EAE0CC] text-[#6A584A] hover:text-[#C85A32] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
