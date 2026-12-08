import itemsData from '../../data/items.json';
import { FoodQuality, GameState, ItemDef } from '../types';

const ITEMS: ItemDef[] = itemsData as ItemDef[];
const ITEM_MAP: Record<string, ItemDef> = Object.fromEntries(ITEMS.map((item) => [item.id, item]));

export const MAX_INVENTORY_SLOTS = 24;

export class InventorySystem {
  static getAllItems(): ItemDef[] {
    return ITEMS;
  }

  static getItemDef(itemId: string): ItemDef | undefined {
    return ITEM_MAP[itemId];
  }

  static getCount(state: GameState, itemId: string): number {
    return state.inventory
      .filter((s) => s.itemId === itemId)
      .reduce((sum, s) => sum + s.quantity, 0);
  }

  static hasItem(state: GameState, itemId: string, quantity = 1): boolean {
    return this.getCount(state, itemId) >= quantity;
  }

  static addItem(
    state: GameState,
    itemId: string,
    quantity = 1,
    quality?: FoodQuality
  ): boolean {
    const def = ITEM_MAP[itemId];
    if (!def || quantity <= 0) return false;

    let remaining = quantity;
    for (const slot of state.inventory) {
      if (slot.itemId === itemId && slot.quality === quality && slot.quantity < def.maxStack) {
        const space = def.maxStack - slot.quantity;
        const add = Math.min(space, remaining);
        slot.quantity += add;
        remaining -= add;
        if (remaining <= 0) return true;
      }
    }

    while (remaining > 0 && state.inventory.length < MAX_INVENTORY_SLOTS) {
      const add = Math.min(def.maxStack, remaining);
      state.inventory.push({ itemId, quantity: add, quality });
      remaining -= add;
    }

    return remaining === 0;
  }

  static removeItem(state: GameState, itemId: string, quantity = 1): boolean {
    if (!this.hasItem(state, itemId, quantity)) return false;
    let remaining = quantity;
    for (let i = state.inventory.length - 1; i >= 0 && remaining > 0; i--) {
      if (state.inventory[i].itemId === itemId) {
        const take = Math.min(state.inventory[i].quantity, remaining);
        state.inventory[i].quantity -= take;
        remaining -= take;
        if (state.inventory[i].quantity <= 0) {
          state.inventory.splice(i, 1);
        }
      }
    }
    return true;
  }

  static buyItem(state: GameState, itemId: string, quantity = 1): { ok: boolean; reason?: string } {
    const def = ITEM_MAP[itemId];
    if (!def || def.buyPrice <= 0) return { ok: false, reason: 'Item not available for purchase.' };
    const total = def.buyPrice * quantity;
    if (state.rupees < total) return { ok: false, reason: `Need ₹${total} (you have ₹${state.rupees}).` };
    if (!this.addItem(state, itemId, quantity)) {
      return { ok: false, reason: 'Your satchel is full.' };
    }
    state.rupees -= total;
    return { ok: true };
  }

  static sellItem(state: GameState, itemId: string, quantity = 1): { ok: boolean; earned: number } {
    const def = ITEM_MAP[itemId];
    if (!def || def.sellPrice <= 0) return { ok: false, earned: 0 };
    if (!this.removeItem(state, itemId, quantity)) return { ok: false, earned: 0 };
    const earned = def.sellPrice * quantity;
    state.rupees += earned;
    return { ok: true, earned };
  }

  static eatDish(state: GameState, slotIndex: number): { ok: boolean; restored: number; name?: string } {
    const slot = state.inventory[slotIndex];
    if (!slot) return { ok: false, restored: 0 };
    const def = ITEM_MAP[slot.itemId];
    if (!def || !def.energyRestore) return { ok: false, restored: 0 };

    const bonus = slot.quality === 'Masterpiece' ? 15 : slot.quality === 'Aromatic' ? 8 : 0;
    const restored = def.energyRestore + bonus;
    state.energy = Math.min(100, state.energy + restored);
    slot.quantity -= 1;
    if (slot.quantity <= 0) {
      state.inventory.splice(slotIndex, 1);
    }
    return { ok: true, restored, name: def.name };
  }
}
