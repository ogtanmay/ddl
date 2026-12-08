import { ShoppingBag, Utensils, X } from 'lucide-react';
import { useState } from 'react';
import { EventBus, GAME_EVENTS } from '../game/EventBus';
import { AudioEngine } from '../game/systems/AudioEngine';
import { InventorySystem, MAX_INVENTORY_SLOTS } from '../game/systems/InventorySystem';
import { WorldManager } from '../game/systems/WorldManager';
import { GameState } from '../game/types';

interface InventoryModalProps {
  gameState: GameState;
  initialTab?: 'bag' | 'shop';
  onClose: () => void;
}

export function InventoryModal({ gameState, initialTab = 'bag', onClose }: InventoryModalProps) {
  const [tab, setTab] = useState<'bag' | 'shop'>(initialTab);
  const [shopCategory, setShopCategory] = useState<'seed' | 'ingredient' | 'pigment' | 'gift'>('seed');
  const [selectedSlotIdx, setSelectedSlotIdx] = useState<number>(0);

  const state = WorldManager.getState();
  const selectedSlot = gameState.inventory[selectedSlotIdx];
  const selectedDef = selectedSlot ? InventorySystem.getItemDef(selectedSlot.itemId) : undefined;

  const shopItems = InventorySystem.getAllItems().filter(
    (item) => item.buyPrice > 0 && item.category === shopCategory
  );

  const handleEat = () => {
    const res = InventorySystem.eatDish(state, selectedSlotIdx);
    if (res.ok) {
      AudioEngine.playChime();
      EventBus.emit(GAME_EVENTS.SHOW_TOAST, {
        message: `Ate ${res.name} (+${res.restored} Energy)`,
        tone: 'success',
      });
      WorldManager.notify();
    }
  };

  const handleSell = () => {
    if (!selectedSlot || !selectedDef) return;
    const res = InventorySystem.sellItem(state, selectedSlot.itemId, 1);
    if (res.ok) {
      AudioEngine.playClick();
      EventBus.emit(GAME_EVENTS.SHOW_TOAST, {
        message: `Sold 1× ${selectedDef.name} for ₹${res.earned}`,
        tone: 'success',
      });
      WorldManager.notify();
    }
  };

  const handleBuy = (itemId: string) => {
    const res = InventorySystem.buyItem(state, itemId, 1);
    if (res.ok) {
      AudioEngine.playClick();
      const def = InventorySystem.getItemDef(itemId);
      EventBus.emit(GAME_EVENTS.SHOW_TOAST, {
        message: `Purchased 1× ${def?.name ?? 'item'}`,
        tone: 'success',
      });
      WorldManager.notify();
    } else if (res.reason) {
      EventBus.emit(GAME_EVENTS.SHOW_TOAST, { message: res.reason, tone: 'warning' });
    }
  };

  return (
    <div className="fixed inset-0 z-40 bg-[#2B1E16]/45 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
      <div className="watercolor-card rounded-2xl w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#4A3525]/15">
          <div className="flex items-center gap-4">
            <h2 className="font-display text-2xl font-bold text-[#2B1E16]">
              {tab === 'bag' ? "Aarav's Satchel" : 'Devgarh Bazaar'}
            </h2>
            <div className="flex items-center gap-1 p-1 bg-[#EAE0CC] rounded-lg">
              <button
                type="button"
                onClick={() => setTab('bag')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                  tab === 'bag' ? 'bg-[#F5EFE2] text-[#2B1E16] shadow-xs' : 'text-[#6A584A]'
                }`}
              >
                Satchel ({gameState.inventory.length}/{MAX_INVENTORY_SLOTS})
              </button>
              <button
                type="button"
                onClick={() => setTab('shop')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                  tab === 'shop' ? 'bg-[#F5EFE2] text-[#2B1E16] shadow-xs' : 'text-[#6A584A]'
                }`}
              >
                Bazaar Stall
              </button>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <span className="font-mono-tabular text-sm font-semibold text-[#2B1E16]">
              Balance: ₹{gameState.rupees}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="p-2 rounded-lg hover:bg-[#EAE0CC] text-[#6A584A] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto watercolor-scroll flex-1">
          {tab === 'bag' ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="md:col-span-2 grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                {Array.from({ length: MAX_INVENTORY_SLOTS }).map((_, idx) => {
                  const slot = gameState.inventory[idx];
                  const def = slot ? InventorySystem.getItemDef(slot.itemId) : undefined;
                  const active = idx === selectedSlotIdx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSelectedSlotIdx(idx)}
                      className={`min-h-20 p-2.5 rounded-xl border text-left flex flex-col justify-between transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#EAE0CC] border-[#C85A32]'
                          : 'bg-[#F5EFE2] border-[#4A3525]/15 hover:bg-[#EAE0CC]/60'
                      }`}
                    >
                      {slot && def ? (
                        <>
                          <div className="flex items-center justify-between gap-1">
                            <span
                              className="w-3.5 h-3.5 rounded-full border border-[#2B1E16]/30 shrink-0"
                              style={{ backgroundColor: def.iconColor }}
                            />
                            <span className="font-mono-tabular text-xs font-semibold text-[#2B1E16]">
                              ×{slot.quantity}
                            </span>
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-[#2B1E16] leading-tight line-clamp-2">
                              {def.name}
                            </p>
                            {slot.quality && (
                              <p className="text-[10px] text-[#4E7A58]">{slot.quality}</p>
                            )}
                          </div>
                        </>
                      ) : (
                        <span className="text-[11px] text-[#6A584A]/50 m-auto">Empty</span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="bg-[#EAE0CC]/65 rounded-xl p-4 flex flex-col justify-between gap-4 border border-[#4A3525]/12">
                {selectedSlot && selectedDef ? (
                  <>
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-5 h-5 rounded-full border border-[#2B1E16]/30 shrink-0"
                          style={{ backgroundColor: selectedDef.iconColor }}
                        />
                        <h3 className="font-display text-lg font-bold text-[#2B1E16]">
                          {selectedDef.name}
                        </h3>
                      </div>
                      <p className="text-xs text-[#6A584A] capitalize">
                        {selectedDef.category}
                        {selectedSlot.quality ? ` · ${selectedSlot.quality}` : ''}
                      </p>
                      <p className="text-sm text-[#2B1E16] leading-relaxed pt-1">
                        {selectedDef.description}
                      </p>
                      {selectedDef.sellPrice > 0 && (
                        <p className="text-xs font-mono-tabular text-[#6A584A] pt-1">
                          Market Sell Value: ₹{selectedDef.sellPrice} each
                        </p>
                      )}
                    </div>

                    <div className="flex flex-col gap-2">
                      {selectedDef.energyRestore && (
                        <button
                          type="button"
                          onClick={handleEat}
                          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#4E7A58] text-[#FAF6ED] text-xs font-semibold hover:bg-[#3E6346] cursor-pointer"
                        >
                          <Utensils className="w-3.5 h-3.5" />
                          Eat (+{selectedDef.energyRestore} Energy)
                        </button>
                      )}
                      {selectedDef.sellPrice > 0 && (
                        <button
                          type="button"
                          onClick={handleSell}
                          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#C85A32] text-[#FAF6ED] text-xs font-semibold hover:bg-[#B24C27] cursor-pointer"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          Sell 1 (₹{selectedDef.sellPrice})
                        </button>
                      )}
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-[#6A584A]">Select an item slot to inspect details.</p>
                )}
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center gap-2">
                {(['seed', 'ingredient', 'pigment', 'gift'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setShopCategory(cat)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-medium capitalize cursor-pointer transition-colors ${
                      shopCategory === cat
                        ? 'bg-[#C85A32] text-[#FAF6ED]'
                        : 'bg-[#EAE0CC] text-[#2B1E16] hover:bg-[#DFD2BA]'
                    }`}
                  >
                    {cat}s
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {shopItems.map((item) => {
                  const owned = InventorySystem.getCount(gameState, item.id);
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl bg-[#F5EFE2] border border-[#4A3525]/15 p-3.5 flex flex-col justify-between gap-3"
                    >
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-sm text-[#2B1E16]">{item.name}</span>
                          <span className="font-mono-tabular text-xs font-semibold text-[#C85A32]">
                            ₹{item.buyPrice}
                          </span>
                        </div>
                        <p className="text-xs text-[#6A584A] leading-relaxed">{item.description}</p>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-mono-tabular text-[#6A584A]">In bag: {owned}</span>
                        <button
                          type="button"
                          onClick={() => handleBuy(item.id)}
                          className="px-3.5 py-1.5 rounded-lg bg-[#C85A32] text-[#FAF6ED] text-xs font-semibold hover:bg-[#B24C27] cursor-pointer"
                        >
                          Buy 1
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
