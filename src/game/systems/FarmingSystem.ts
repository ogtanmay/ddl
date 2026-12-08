import cropsData from '../../data/crops.json';
import { CropDef, FarmPlotState, GameState } from '../types';
import { InventorySystem } from './InventorySystem';
import { QuestManager } from './QuestManager';

const CROPS: CropDef[] = cropsData as CropDef[];
const CROP_MAP: Record<string, CropDef> = Object.fromEntries(CROPS.map((c) => [c.id, c]));

export class FarmingSystem {
  static getAllCrops(): CropDef[] {
    return CROPS;
  }

  static getCrop(cropId: string): CropDef | undefined {
    return CROP_MAP[cropId];
  }

  static createInitialPlots(): FarmPlotState[] {
    const plots: FarmPlotState[] = [];
    // 12 plots in a tidy 4x3 grid on the Farmlands
    const startX = 460;
    const startY = 390;
    const spacingX = 96;
    const spacingY = 88;
    let idx = 0;
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 4; col++) {
        plots.push({
          id: `plot_${idx}`,
          x: startX + col * spacingX,
          y: startY + row * spacingY,
          tilled: idx < 4, // first row pre-tilled by Raghav
          cropId: idx === 0 ? 'coriander' : null,
          growthMinutes: idx === 0 ? 90 : 0,
          stage: idx === 0 ? 2 : 0,
          watered: idx === 0,
        });
        idx++;
      }
    }
    return plots;
  }

  static tillPlot(plot: FarmPlotState): { ok: boolean; message: string } {
    if (plot.tilled) return { ok: false, message: 'Soil is already prepared.' };
    plot.tilled = true;
    return { ok: true, message: 'Prepared the dark loam soil.' };
  }

  static plantSeed(
    state: GameState,
    plot: FarmPlotState,
    seedItemId: string
  ): { ok: boolean; message: string } {
    if (!plot.tilled) return { ok: false, message: 'Prepare the soil before planting.' };
    if (plot.cropId) return { ok: false, message: 'A crop is already growing here.' };

    const crop = CROPS.find((c) => c.seedItemId === seedItemId);
    if (!crop) return { ok: false, message: 'Select a seed packet to plant.' };

    if (!crop.seasons.includes(state.season)) {
      return {
        ok: false,
        message: `${crop.name} grows in ${crop.seasons.join(' / ')} (currently ${state.season}).`,
      };
    }

    if (!InventorySystem.removeItem(state, seedItemId, 1)) {
      return { ok: false, message: `Out of ${crop.name} seeds.` };
    }

    plot.cropId = crop.id;
    plot.growthMinutes = 0;
    plot.stage = 0;
    if (state.weather === 'Rain') plot.watered = true;
    return { ok: true, message: `Planted ${crop.name} seeds!` };
  }

  static waterPlot(state: GameState, plot: FarmPlotState): { ok: boolean; message: string } {
    if (!plot.tilled) return { ok: false, message: 'Till the soil first.' };
    if (plot.watered) return { ok: false, message: 'Already watered today.' };
    plot.watered = true;
    state.energy = Math.max(0, state.energy - 2);
    return { ok: true, message: 'Watered the plot with cool well water.' };
  }

  static harvestPlot(state: GameState, plot: FarmPlotState): { ok: boolean; message: string } {
    if (!plot.cropId || plot.stage < 3) {
      return { ok: false, message: 'Crop is not ripe yet.' };
    }
    const crop = CROP_MAP[plot.cropId];
    if (!crop) return { ok: false, message: 'Unknown crop.' };

    const qty =
      crop.yieldMin + Math.floor(Math.random() * (crop.yieldMax - crop.yieldMin + 1));
    InventorySystem.addItem(state, crop.harvestItemId, qty);
    QuestManager.recordEvent(state, 'harvest', crop.id, 1);
    QuestManager.recordEvent(state, 'collect', crop.harvestItemId, qty);

    plot.cropId = null;
    plot.growthMinutes = 0;
    plot.stage = 0;
    return { ok: true, message: `Harvested ${qty}× ${crop.name}!` };
  }

  static advanceGrowth(state: GameState, deltaGameMinutes: number): void {
    const isRaining = state.weather === 'Rain';
    for (const plot of state.farmPlots) {
      if (isRaining && plot.tilled) plot.watered = true;
      if (!plot.cropId || !plot.watered) continue;
      const crop = CROP_MAP[plot.cropId];
      if (!crop) continue;

      plot.growthMinutes = Math.min(crop.growthMinutes, plot.growthMinutes + deltaGameMinutes);
      const ratio = plot.growthMinutes / crop.growthMinutes;
      if (ratio >= 1) plot.stage = 3;
      else if (ratio >= 0.6) plot.stage = 2;
      else if (ratio >= 0.25) plot.stage = 1;
      else plot.stage = 0;
    }
  }
}
