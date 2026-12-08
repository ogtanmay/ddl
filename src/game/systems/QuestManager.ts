import questsData from '../../data/quests.json';
import { EventBus, GAME_EVENTS } from '../EventBus';
import { EndingSummary, GameState, QuestDef, QuestProgress } from '../types';
import { AudioEngine } from './AudioEngine';
import { InventorySystem } from './InventorySystem';
import { RelationshipManager } from './RelationshipManager';

const QUESTS: QuestDef[] = questsData as QuestDef[];
const QUEST_MAP: Record<string, QuestDef> = Object.fromEntries(QUESTS.map((q) => [q.id, q]));

export const CHAPTER_TITLES: Record<number, { title: string; subtitle: string }> = {
  1: { title: 'Chapter 1 · A Small Village', subtitle: 'Golden mornings, family duties, and a quiet sketchbook in 1996 Devgarh.' },
  2: { title: 'Chapter 2 · Forgotten Memories', subtitle: 'Beyond the sal forest stands a sandstone palace waiting to speak.' },
  3: { title: 'Chapter 3 · The Village Fair', subtitle: 'Marigolds, hot jalebis, and lanterns unite Devgarh at dusk.' },
  4: { title: 'Chapter 4 · The Tea Shop', subtitle: 'Shyamlal’s steaming brass kettle keeps the village together.' },
  5: { title: 'Chapter 5 · The Lost Kingdom', subtitle: 'Unlock the 15th-century archives before Devendra encloses the fields.' },
  6: { title: 'Chapter 6 · Beyond the Hills', subtitle: 'An exhibition letter arrives—and Aarav chooses what his art stands for.' },
};

export class QuestManager {
  static getAllQuests(): QuestDef[] {
    return QUESTS;
  }

  static getQuestDef(questId: string): QuestDef | undefined {
    return QUEST_MAP[questId];
  }

  static startQuest(state: GameState, questId: string, silent = false): boolean {
    if (state.quests[questId]) return false;
    const def = QUEST_MAP[questId];
    if (!def) return false;
    const counts: Record<string, number> = {};
    for (const obj of def.objectives) {
      counts[obj.id] = 0;
    }
    state.quests[questId] = {
      questId,
      status: 'active',
      counts,
    };
    this.syncDynamicObjectives(state);
    if (!silent) {
      EventBus.emit(GAME_EVENTS.SHOW_TOAST, {
        message: `New Quest: ${def.title}`,
        tone: 'story',
      });
    }
    return true;
  }

  static recordEvent(
    state: GameState,
    type:
      | 'talk'
      | 'visit'
      | 'collect'
      | 'harvest'
      | 'cook'
      | 'serve_tea'
      | 'paint'
      | 'solve_puzzle',
    targetId: string,
    amount = 1
  ): void {
    let anyUpdated = false;
    for (const progress of Object.values(state.quests)) {
      if (progress.status !== 'active') continue;
      const def = QUEST_MAP[progress.questId];
      if (!def) continue;

      for (const obj of def.objectives) {
        if (obj.type !== type) continue;
        if (obj.targetId === targetId || obj.targetId === 'any') {
          const prev = progress.counts[obj.id] ?? 0;
          if (prev < obj.requiredCount) {
            progress.counts[obj.id] = Math.min(obj.requiredCount, prev + amount);
            anyUpdated = true;
          }
        }
      }
    }

    this.syncDynamicObjectives(state);
    if (anyUpdated) {
      this.checkCompletions(state);
    }
  }

  static syncDynamicObjectives(state: GameState): void {
    for (const progress of Object.values(state.quests)) {
      if (progress.status !== 'active') continue;
      const def = QUEST_MAP[progress.questId];
      if (!def) continue;

      for (const obj of def.objectives) {
        if (obj.type === 'flag' && state.storyFlags[obj.targetId]) {
          progress.counts[obj.id] = obj.requiredCount;
        }
        if (obj.type === 'visit' && state.discoveredZones.includes(obj.targetId as never)) {
          progress.counts[obj.id] = obj.requiredCount;
        }
        if (obj.type === 'collect') {
          const count = InventorySystem.getCount(state, obj.targetId);
          if (count > (progress.counts[obj.id] ?? 0)) {
            progress.counts[obj.id] = Math.min(obj.requiredCount, count);
          }
        }
        if (obj.type === 'paint' && obj.targetId === 'any') {
          progress.counts[obj.id] = Math.min(obj.requiredCount, state.completedPaintings.length);
        }
        if (obj.type === 'solve_puzzle' && obj.targetId === 'any') {
          progress.counts[obj.id] = Math.min(obj.requiredCount, state.solvedPuzzles.length);
        }
      }
    }
    this.checkCompletions(state);
  }

  private static checkCompletions(state: GameState): void {
    for (const progress of Object.values(state.quests)) {
      if (progress.status !== 'active') continue;
      const def = QUEST_MAP[progress.questId];
      if (!def) continue;

      const done = def.objectives.every(
        (obj) => (progress.counts[obj.id] ?? 0) >= obj.requiredCount
      );
      if (done) {
        this.completeQuest(state, progress, def);
      }
    }
  }

  static completeQuest(state: GameState, progress: QuestProgress, def: QuestDef): void {
    progress.status = 'completed';
    if (def.rewards.rupees) {
      state.rupees += def.rewards.rupees;
    }
    if (def.rewards.items) {
      for (const item of def.rewards.items) {
        InventorySystem.addItem(state, item.itemId, item.quantity);
      }
    }
    if (def.rewards.friendship) {
      for (const f of def.rewards.friendship) {
        RelationshipManager.adjustFriendship(state, f.npcId, f.amount);
      }
    }
    if (def.rewards.setFlags) {
      Object.assign(state.storyFlags, def.rewards.setFlags);
    }

    AudioEngine.playChime();
    EventBus.emit(GAME_EVENTS.SHOW_TOAST, {
      message: `Quest Completed: ${def.title}${def.rewards.rupees ? ` (+₹${def.rewards.rupees})` : ''}`,
      tone: 'success',
    });

    if (def.rewards.advanceChapterTo && def.rewards.advanceChapterTo > state.chapter) {
      state.chapter = def.rewards.advanceChapterTo;
      const chapterQuest = QUESTS.find(
        (q) => q.category === 'Main' && q.chapter === state.chapter
      );
      if (chapterQuest) {
        this.startQuest(state, chapterQuest.id, true);
      }
      const meta = CHAPTER_TITLES[state.chapter];
      if (meta) {
        EventBus.emit(GAME_EVENTS.CHAPTER_BANNER, {
          chapter: state.chapter,
          title: meta.title,
          subtitle: meta.subtitle,
        });
      }
    }

    // Chapter 6 Ending Trigger
    if (def.id === 'q_ch6_beyond_hills' && !state.endingReached) {
      state.endingReached = this.evaluateEnding(state);
      EventBus.emit(GAME_EVENTS.OPEN_MODAL, { modal: 'ending' });
    }
  }

  static evaluateEnding(state: GameState): EndingSummary {
    const paintingsCount = state.completedPaintings.length;
    const puzzlesCount = state.solvedPuzzles.length;
    const totalFriendship = Object.values(state.friendships).reduce((a, b) => a + b, 0);

    if (puzzlesCount >= 6 && state.readInscriptions.includes('ins_observatory')) {
      return {
        id: 'royal_chronicler',
        title: 'Keeper of the Hilltop Guild',
        subtitle: 'Ending I · The Forgotten Kingdom Remembered',
        epilogue:
          'Aarav’s watercolor exhibition opened in the city with the 1471 Guild Manifesto framed beside his studies of the Forgotten Observatory. Historians recognized Devgarh’s hilltop palace as shared village heritage, protecting the fields forever while Aarav and Saira founded a summer painting school in the Royal Courtyard.',
      };
    }

    if (totalFriendship >= 500 || state.teaShop.totalServed >= 6) {
      return {
        id: 'village_steward',
        title: 'Heart of Devgarh',
        subtitle: 'Ending II · Roots & Teacups',
        epilogue:
          'Aarav’s paintings sold warmly at the regional gallery, yet his proudest moment was hanging a framed portrait above Shyamlal’s busy tea stall. With Raghav beaming at the opening and Devendra silenced by village unity, Devgarh flourished—and Aarav promised every monsoon he would still paint beside the banyan tree.',
      };
    }

    return {
      id: 'gallery_scholar',
      title: 'Beyond the Hills',
      subtitle: `Ending III · A Painter’s Horizon (${paintingsCount} Works Exhibited)`,
      epilogue:
        'Clutching his dog-eared 1996 sketchbook and earth pigments ground by the riverbank, Aarav boarded the morning bus beyond the hills with Tara and Saira cheering beside his parents. Wherever his watercolor washes travel, the warm ochre of Devgarh remains in every brushstroke.',
    };
  }
}
