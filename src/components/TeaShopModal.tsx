import { Coffee, ShoppingBag, Sparkles, UserPlus, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { EventBus, GAME_EVENTS } from '../game/EventBus';
import { AudioEngine } from '../game/systems/AudioEngine';
import { CookingSystem } from '../game/systems/CookingSystem';
import { InventorySystem } from '../game/systems/InventorySystem';
import { TEA_SHOP_UPGRADES, TeaShopManager } from '../game/systems/TeaShopManager';
import { WorldManager } from '../game/systems/WorldManager';
import { GameState } from '../game/types';

interface TeaShopModalProps {
  gameState: GameState;
  onClose: () => void;
}

export function TeaShopModal({ gameState, onClose }: TeaShopModalProps) {
  const [tab, setTab] = useState<'counter' | 'pantry' | 'upgrades'>('counter');
  const state = WorldManager.getState();

  useEffect(() => {
    state.teaShop.openShift = true;
    if (state.teaShop.customers.length === 0) {
      TeaShopManager.spawnCustomer(state);
      TeaShopManager.spawnCustomer(state);
      WorldManager.notify();
    }

    const timer = window.setInterval(() => {
      const s = WorldManager.getState();
      const left = TeaShopManager.tickCustomers(s, 1);
      if (left.length > 0) {
        EventBus.emit(GAME_EVENTS.SHOW_TOAST, {
          message: `${left[0]} grew tired of waiting and left.`,
          tone: 'warning',
        });
      }
      if (s.teaShop.customers.length < TeaShopManager.getMaxCustomers(s) && Math.random() < 0.35) {
        TeaShopManager.spawnCustomer(s);
      }
      WorldManager.notify();
    }, 1000);

    return () => {
      clearInterval(timer);
      WorldManager.getState().teaShop.openShift = false;
    };
  }, []);

  const pantryItems = InventorySystem.getAllItems().filter(
    (i) => i.category === 'ingredient' || (i.category === 'crop' && i.buyPrice > 0)
  );

  const handleServe = (instanceId: string) => {
    const res = TeaShopManager.serveCustomer(state, instanceId, true);
    WorldManager.notify();
    EventBus.emit(GAME_EVENTS.SHOW_TOAST, {
      message: res.message,
      tone: res.ok ? 'success' : 'warning',
    });
  };

  const handleCallCustomer = () => {
    AudioEngine.playClick();
    const cust = TeaShopManager.spawnCustomer(state);
    if (!cust) {
      EventBus.emit(GAME_EVENTS.SHOW_TOAST, {
        message: 'Benches are full! Serve waiting villagers first.',
        tone: 'neutral',
      });
    }
    WorldManager.notify();
  };

  const handleBuyIngredient = (itemId: string) => {
    const res = InventorySystem.buyItem(state, itemId, 2);
    if (res.ok) {
      AudioEngine.playClick();
      WorldManager.notify();
    } else if (res.reason) {
      EventBus.emit(GAME_EVENTS.SHOW_TOAST, { message: res.reason, tone: 'warning' });
    }
  };

  const handleUpgrade = (upgradeId: string) => {
    const res = TeaShopManager.buyUpgrade(state, upgradeId);
    WorldManager.notify();
    EventBus.emit(GAME_EVENTS.SHOW_TOAST, {
      message: res.message,
      tone: res.ok ? 'success' : 'warning',
    });
  };

  return (
    <div className="fixed inset-0 z-40 bg-[#2B1E16]/45 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
      <div className="watercolor-card rounded-2xl w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-[#4A3525]/15">
          <div className="flex items-center gap-3">
            <Coffee className="w-5 h-5 text-[#C85A32]" />
            <div>
              <h2 className="font-display text-2xl font-bold text-[#2B1E16]">
                Shyamlal’s Tea Stall
              </h2>
              <p className="text-xs text-[#6A584A] font-mono-tabular">
                Reputation {gameState.teaShop.reputation}/100 · Level {gameState.teaShop.level} · Today ₹{gameState.teaShop.dailyEarnings} · Balance ₹{gameState.rupees}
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

        <div className="px-6 py-2.5 bg-[#EAE0CC]/55 border-b border-[#4A3525]/10 flex items-center gap-2">
          {([
            { id: 'counter', label: `Service Counter (${gameState.teaShop.customers.length})` },
            { id: 'pantry', label: 'Wholesale Pantry' },
            { id: 'upgrades', label: 'Stall Upgrades' },
          ] as const).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                tab === t.id
                  ? 'bg-[#C85A32] text-[#FAF6ED]'
                  : 'bg-[#F5EFE2] text-[#2B1E16] hover:bg-[#EAE0CC]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="p-6 overflow-y-auto watercolor-scroll flex-1">
          {tab === 'counter' && (
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <p className="text-xs text-[#6A584A]">
                  Serve ready dishes from your bag or brew fresh straight from ingredients at the brass kettle.
                </p>
                <button
                  type="button"
                  onClick={handleCallCustomer}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EAE0CC] hover:bg-[#DFD2BA] text-xs font-semibold text-[#2B1E16] cursor-pointer whitespace-nowrap"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  Welcome Next Customer
                </button>
              </div>

              {gameState.teaShop.customers.length === 0 ? (
                <div className="rounded-xl bg-[#EAE0CC]/50 p-8 text-center text-sm text-[#6A584A]">
                  No villagers at the benches yet. Click “Welcome Next Customer” to greet incoming guests.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {gameState.teaShop.customers.map((cust) => {
                    const recipe = CookingSystem.getRecipe(cust.orderedRecipeId);
                    const hasCooked = recipe ? InventorySystem.hasItem(gameState, recipe.outputItemId, 1) : false;
                    const canBrew = recipe ? CookingSystem.canCook(gameState, recipe.id) : false;
                    const pct = Math.max(0, Math.round((cust.patience / cust.maxPatience) * 100));

                    return (
                      <div
                        key={cust.instanceId}
                        className="rounded-xl bg-[#F5EFE2] border border-[#4A3525]/15 p-4 flex flex-col justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <h3 className="font-display text-lg font-bold text-[#2B1E16]">
                              {cust.name}
                            </h3>
                            <span className="font-mono-tabular text-xs font-semibold text-[#C85A32]">
                              Wants {recipe?.name}
                            </span>
                          </div>
                          <p className="text-xs text-[#6A584A] mt-0.5">{cust.personality}</p>

                          <div className="mt-3">
                            <div className="flex justify-between text-[11px] text-[#6A584A] mb-1 font-mono-tabular">
                              <span>Patience</span>
                              <span>{pct}%</span>
                            </div>
                            <div className="h-2 rounded-full bg-[#EAE0CC] overflow-hidden">
                              <div
                                style={{ width: `${pct}%` }}
                                className={`h-full ${pct > 45 ? 'bg-[#4E7A58]' : 'bg-[#C85A32]'}`}
                              />
                            </div>
                          </div>

                          {recipe && (
                            <p className="text-[11px] text-[#6A584A] mt-2">
                              Ingredients:{' '}
                              {recipe.ingredients
                                .map((ing) => `${InventorySystem.getItemDef(ing.itemId)?.name ?? ing.itemId} (${InventorySystem.getCount(gameState, ing.itemId)}/${ing.quantity})`)
                                .join(' · ')}
                            </p>
                          )}
                        </div>

                        <button
                          type="button"
                          disabled={!hasCooked && !canBrew}
                          onClick={() => handleServe(cust.instanceId)}
                          className={`w-full py-2.5 rounded-lg text-xs font-semibold transition-colors ${
                            hasCooked || canBrew
                              ? 'bg-[#C85A32] text-[#FAF6ED] hover:bg-[#B24C27] cursor-pointer'
                              : 'bg-[#6A584A]/20 text-[#6A584A] cursor-not-allowed'
                          }`}
                        >
                          {hasCooked
                            ? `Serve Prepared ${recipe?.name}`
                            : canBrew
                              ? `Brew & Serve ${recipe?.name}`
                              : 'Missing Ingredients (Check Pantry)'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {tab === 'pantry' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {pantryItems.map((item) => {
                const owned = InventorySystem.getCount(gameState, item.id);
                return (
                  <div
                    key={item.id}
                    className="rounded-xl bg-[#F5EFE2] border border-[#4A3525]/15 p-3.5 flex flex-col justify-between gap-2.5"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-sm text-[#2B1E16]">{item.name}</span>
                        <span className="font-mono-tabular text-xs font-semibold text-[#C85A32]">
                          ₹{item.buyPrice * 2} / 2×
                        </span>
                      </div>
                      <p className="text-xs text-[#6A584A] mt-1">In stock: {owned}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleBuyIngredient(item.id)}
                      className="inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-[#C85A32] text-[#FAF6ED] text-xs font-semibold hover:bg-[#B24C27] cursor-pointer"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      Restock 2× (₹{item.buyPrice * 2})
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'upgrades' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {TEA_SHOP_UPGRADES.map((up) => {
                const owned = gameState.teaShop.upgrades.includes(up.id);
                return (
                  <div
                    key={up.id}
                    className="rounded-xl bg-[#F5EFE2] border border-[#4A3525]/15 p-4 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <h3 className="font-display text-lg font-bold text-[#2B1E16]">{up.name}</h3>
                        <span className="font-mono-tabular text-xs font-semibold text-[#C85A32]">
                          {owned ? 'Installed' : `₹${up.cost}`}
                        </span>
                      </div>
                      <p className="text-xs text-[#4A3525] mt-1">{up.benefit}</p>
                    </div>
                    <button
                      type="button"
                      disabled={owned}
                      onClick={() => handleUpgrade(up.id)}
                      className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold ${
                        owned
                          ? 'bg-[#4E7A58]/15 text-[#4E7A58] cursor-default'
                          : 'bg-[#C85A32] text-[#FAF6ED] hover:bg-[#B24C27] cursor-pointer'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {owned ? 'Active at Stall' : `Install Upgrade (₹${up.cost})`}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
