import paintingsData from '../../data/paintings.json';
import { GameState, PaintingDef } from '../types';
import { AudioEngine } from './AudioEngine';
import { InventorySystem } from './InventorySystem';
import { QuestManager } from './QuestManager';

const PAINTINGS: PaintingDef[] = paintingsData as PaintingDef[];

export class PaintingSystem {
  static getAllPaintings(): PaintingDef[] {
    return PAINTINGS;
  }

  static getPainting(id: string): PaintingDef | undefined {
    return PAINTINGS.find((p) => p.id === id);
  }

  static isUnlocked(state: GameState, painting: PaintingDef): boolean {
    if (state.chapter < painting.chapterUnlock) return false;
    if (painting.requiredFlag && !state.storyFlags[painting.requiredFlag]) return false;
    return true;
  }

  static hasPigments(state: GameState, painting: PaintingDef): boolean {
    return painting.requiredPigments.every((req) =>
      InventorySystem.hasItem(state, req.itemId, req.quantity)
    );
  }

  static completePainting(
    state: GameState,
    paintingId: string
  ): { ok: boolean; message: string } {
    const painting = this.getPainting(paintingId);
    if (!painting) return { ok: false, message: 'Painting study not found.' };
    if (state.completedPaintings.includes(painting.id)) {
      return { ok: false, message: 'Already completed and hung in your gallery!' };
    }
    if (!this.isUnlocked(state, painting)) {
      return { ok: false, message: 'Discover this subject in the world first.' };
    }
    if (!this.hasPigments(state, painting)) {
      return { ok: false, message: 'Gather the required natural pigments first.' };
    }

    for (const req of painting.requiredPigments) {
      InventorySystem.removeItem(state, req.itemId, req.quantity);
    }

    state.completedPaintings.push(painting.id);
    if (!state.displayedPaintings.includes(painting.id)) {
      state.displayedPaintings.push(painting.id);
    }
    QuestManager.recordEvent(state, 'paint', painting.id, 1);
    AudioEngine.playChime();

    return {
      ok: true,
      message: `Finished "${painting.title}"! Historical insight unlocked in your gallery.`,
    };
  }
}
