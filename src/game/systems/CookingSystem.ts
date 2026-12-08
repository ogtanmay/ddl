import recipesData from '../../data/recipes.json';
import { FoodQuality, GameState, RecipeDef } from '../types';
import { AudioEngine } from './AudioEngine';
import { InventorySystem } from './InventorySystem';
import { QuestManager } from './QuestManager';

const RECIPES: RecipeDef[] = recipesData as RecipeDef[];
const RECIPE_MAP: Record<string, RecipeDef> = Object.fromEntries(RECIPES.map((r) => [r.id, r]));

export class CookingSystem {
  static getAllRecipes(): RecipeDef[] {
    return RECIPES;
  }

  static getRecipe(recipeId: string): RecipeDef | undefined {
    return RECIPE_MAP[recipeId];
  }

  static canCook(state: GameState, recipeId: string): boolean {
    const recipe = RECIPE_MAP[recipeId];
    if (!recipe) return false;
    return recipe.ingredients.every((ing) => InventorySystem.hasItem(state, ing.itemId, ing.quantity));
  }

  static evaluateQuality(recipe: RecipeDef, heatProgress: number): FoodQuality {
    if (heatProgress >= recipe.idealWindowStart && heatProgress <= recipe.idealWindowEnd) {
      const mid = (recipe.idealWindowStart + recipe.idealWindowEnd) / 2;
      return Math.abs(heatProgress - mid) <= 0.08 ? 'Masterpiece' : 'Aromatic';
    }
    return 'Homestyle';
  }

  static finishCooking(
    state: GameState,
    recipeId: string,
    heatProgress: number
  ): { ok: boolean; quality: FoodQuality; sellPrice: number; message: string } {
    const recipe = RECIPE_MAP[recipeId];
    if (!recipe) return { ok: false, quality: 'Homestyle', sellPrice: 0, message: 'Recipe not found.' };
    if (!this.canCook(state, recipeId)) {
      return { ok: false, quality: 'Homestyle', sellPrice: 0, message: 'Missing required ingredients.' };
    }

    for (const ing of recipe.ingredients) {
      InventorySystem.removeItem(state, ing.itemId, ing.quantity);
    }

    const quality = this.evaluateQuality(recipe, heatProgress);
    const mult = quality === 'Masterpiece' ? 1.4 : quality === 'Aromatic' ? 1.2 : 1.0;
    const sellPrice = Math.round(recipe.baseSellPrice * mult);

    InventorySystem.addItem(state, recipe.outputItemId, 1, quality);
    QuestManager.recordEvent(state, 'cook', recipe.id, 1);
    AudioEngine.playChime();

    return {
      ok: true,
      quality,
      sellPrice,
      message: `Cooked ${quality} ${recipe.name}!`,
    };
  }
}
