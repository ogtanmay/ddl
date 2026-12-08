import npcsData from '../../data/npcs.json';
import { GameState, NpcDef, TeaCustomer } from '../types';
import { AudioEngine } from './AudioEngine';
import { CookingSystem } from './CookingSystem';
import { InventorySystem } from './InventorySystem';
import { QuestManager } from './QuestManager';
import { RelationshipManager } from './RelationshipManager';

const NPCS: NpcDef[] = npcsData as NpcDef[];

export interface TeaShopUpgradeDef {
  id: string;
  name: string;
  cost: number;
  benefit: string;
}

export const TEA_SHOP_UPGRADES: TeaShopUpgradeDef[] = [
  { id: 'clay_kulhads', name: 'Kaveri’s Glazed Kulhads', cost: 120, benefit: '+₹8 tip on every cup of Chai' },
  { id: 'brass_samovar', name: 'Engraved Brass Samovar', cost: 220, benefit: 'Customers wait 30% longer' },
  { id: 'monsoon_canopy', name: 'Painted Monsoon Canopy', cost: 300, benefit: 'Attract up to 4 simultaneous customers' },
  { id: 'painted_signboard', name: 'Aarav’s Watercolor Signboard', cost: 400, benefit: '+40% Reputation & +₹12 bonus per order' },
];

export class TeaShopManager {
  static getMaxCustomers(state: GameState): number {
    return state.teaShop.upgrades.includes('monsoon_canopy') ? 4 : 3;
  }

  static spawnCustomer(state: GameState): TeaCustomer | null {
    if (state.teaShop.customers.length >= this.getMaxCustomers(state)) return null;
    const candidates = NPCS.filter((n) => n.id !== 'shyamlal');
    const npc = candidates[Math.floor(Math.random() * candidates.length)];
    const popularRecipes = CookingSystem.getAllRecipes().filter((r) => r.teaShopPopular);
    const chosen = popularRecipes[Math.floor(Math.random() * popularRecipes.length)];

    const maxPatience = state.teaShop.upgrades.includes('brass_samovar') ? 130 : 100;
    const customer: TeaCustomer = {
      instanceId: `cust_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      npcId: npc.id,
      name: npc.name,
      personality: npc.personality,
      orderedRecipeId: chosen.id,
      patience: maxPatience,
      maxPatience,
      tipBonus: Math.floor(state.teaShop.reputation / 15) * 4,
    };
    state.teaShop.customers.push(customer);
    return customer;
  }

  static tickCustomers(state: GameState, deltaSec: number): string[] {
    const leftNames: string[] = [];
    if (!state.teaShop.openShift) return leftNames;

    for (let i = state.teaShop.customers.length - 1; i >= 0; i--) {
      const c = state.teaShop.customers[i];
      c.patience -= deltaSec * 2.2;
      if (c.patience <= 0) {
        leftNames.push(c.name);
        state.teaShop.customers.splice(i, 1);
        state.teaShop.reputation = Math.max(0, state.teaShop.reputation - 3);
      }
    }
    return leftNames;
  }

  static serveCustomer(
    state: GameState,
    instanceId: string,
    useStallPrep = false
  ): { ok: boolean; earned: number; message: string } {
    const idx = state.teaShop.customers.findIndex((c) => c.instanceId === instanceId);
    if (idx === -1) return { ok: false, earned: 0, message: 'Customer already left.' };

    const customer = state.teaShop.customers[idx];
    const recipe = CookingSystem.getRecipe(customer.orderedRecipeId);
    if (!recipe) return { ok: false, earned: 0, message: 'Unknown order.' };

    if (InventorySystem.hasItem(state, recipe.outputItemId, 1)) {
      InventorySystem.removeItem(state, recipe.outputItemId, 1);
    } else if (useStallPrep) {
      if (!CookingSystem.canCook(state, recipe.id)) {
        return {
          ok: false,
          earned: 0,
          message: `Need ingredients for ${recipe.name}! Buy supplies in the Stall Pantry tab.`,
        };
      }
      for (const ing of recipe.ingredients) {
        InventorySystem.removeItem(state, ing.itemId, ing.quantity);
      }
    } else {
      return {
        ok: false,
        earned: 0,
        message: `No ${recipe.name} ready—cook or brew fresh!`,
      };
    }

    const kulhadBonus =
      recipe.id === 'chai' && state.teaShop.upgrades.includes('clay_kulhads') ? 8 : 0;
    const signBonus = state.teaShop.upgrades.includes('painted_signboard') ? 12 : 0;
    const patienceTip = customer.patience > customer.maxPatience * 0.5 ? 6 : 0;
    const earned = recipe.baseSellPrice + customer.tipBonus + kulhadBonus + signBonus + patienceTip;

    state.rupees += earned;
    state.teaShop.dailyEarnings += earned;
    state.teaShop.totalServed += 1;
    state.teaShop.reputation = Math.min(100, state.teaShop.reputation + (state.teaShop.upgrades.includes('painted_signboard') ? 7 : 5));
    state.teaShop.level = 1 + Math.floor(state.teaShop.reputation / 25);

    RelationshipManager.adjustFriendship(state, customer.npcId, 3);
    QuestManager.recordEvent(state, 'serve_tea', recipe.id, 1);
    state.teaShop.customers.splice(idx, 1);

    AudioEngine.playChime();
    return {
      ok: true,
      earned,
      message: `Served ${recipe.name} to ${customer.name} for ₹${earned}!`,
    };
  }

  static buyUpgrade(state: GameState, upgradeId: string): { ok: boolean; message: string } {
    if (state.teaShop.upgrades.includes(upgradeId)) {
      return { ok: false, message: 'Upgrade already installed.' };
    }
    const def = TEA_SHOP_UPGRADES.find((u) => u.id === upgradeId);
    if (!def) return { ok: false, message: 'Unknown upgrade.' };
    if (state.rupees < def.cost) {
      return { ok: false, message: `Need ₹${def.cost} for ${def.name}.` };
    }
    state.rupees -= def.cost;
    state.teaShop.upgrades.push(upgradeId);
    AudioEngine.playChime();
    return { ok: true, message: `Installed ${def.name}!` };
  }
}
