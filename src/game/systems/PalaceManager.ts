import palaceData from '../../data/palace.json';
import { GameState, InscriptionDef, PalacePuzzleDef } from '../types';
import { AudioEngine } from './AudioEngine';
import { InventorySystem } from './InventorySystem';
import { QuestManager } from './QuestManager';

const PUZZLES: PalacePuzzleDef[] = palaceData.puzzles as PalacePuzzleDef[];
const INSCRIPTIONS: InscriptionDef[] = palaceData.inscriptions as InscriptionDef[];

export class PalaceManager {
  static getPuzzle(puzzleId: string): PalacePuzzleDef | undefined {
    return PUZZLES.find((p) => p.id === puzzleId);
  }

  static getAllPuzzles(): PalacePuzzleDef[] {
    return PUZZLES;
  }

  static getInscription(inscriptionId: string): InscriptionDef | undefined {
    return INSCRIPTIONS.find((i) => i.id === inscriptionId);
  }

  static getAllInscriptions(): InscriptionDef[] {
    return INSCRIPTIONS;
  }

  static readInscription(state: GameState, inscriptionId: string): InscriptionDef | undefined {
    const ins = this.getInscription(inscriptionId);
    if (!ins) return undefined;
    if (!state.readInscriptions.includes(ins.id)) {
      state.readInscriptions.push(ins.id);
    }
    state.storyFlags[ins.flagOnRead] = true;
    QuestManager.syncDynamicObjectives(state);
    return ins;
  }

  static attemptPuzzle(
    state: GameState,
    puzzleId: string,
    selectedSequence: string[]
  ): { solved: boolean; message: string } {
    const puzzle = this.getPuzzle(puzzleId);
    if (!puzzle) return { solved: false, message: 'Mechanism not found.' };

    if (state.solvedPuzzles.includes(puzzle.id)) {
      return { solved: true, message: 'This mechanism is already aligned.' };
    }

    const matches =
      selectedSequence.length === puzzle.correctSequence.length &&
      selectedSequence.every((val, idx) => val === puzzle.correctSequence[idx]);

    if (!matches) {
      return {
        solved: false,
        message: 'The ancient sandstone clicks gently and resets. Review the clues carefully.',
      };
    }

    state.solvedPuzzles.push(puzzle.id);
    state.storyFlags[puzzle.rewardFlag] = true;
    if (puzzle.rewardItemId) {
      InventorySystem.addItem(state, puzzle.rewardItemId, 1);
    }
    QuestManager.recordEvent(state, 'solve_puzzle', puzzle.id, 1);
    AudioEngine.playTempleBell(0.18);

    const unlockMsg = puzzle.unlocksAreaName
      ? ` Passage to ${puzzle.unlocksAreaName} is now open!`
      : '';
    return {
      solved: true,
      message: `${puzzle.title} solved!${unlockMsg}`,
    };
  }
}
