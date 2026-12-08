import dialoguesData from '../../data/dialogues.json';
import { EventBus, GAME_EVENTS } from '../EventBus';
import { DialogueChoice, DialogueNode, DialogueTree, GameState, NpcDef } from '../types';
import { InventorySystem } from './InventorySystem';
import { QuestManager } from './QuestManager';
import { RelationshipManager } from './RelationshipManager';
import { TimeWeatherSystem } from './TimeWeatherSystem';

const TREES: DialogueTree[] = dialoguesData as unknown as DialogueTree[];

export class DialogueSystem {
  static selectDialogueForNpc(state: GameState, npc: NpcDef): DialogueTree {
    const matching = TREES.filter((tree) => {
      if (tree.npcId !== npc.id) return false;
      const c = tree.conditions;
      if (!c) return true;
      if (c.chapterMin !== undefined && state.chapter < c.chapterMin) return false;
      if (c.chapterMax !== undefined && state.chapter > c.chapterMax) return false;
      if (c.minFriendship !== undefined && RelationshipManager.getFriendship(state, npc.id) < c.minFriendship) {
        return false;
      }
      if (c.questActive && state.quests[c.questActive]?.status !== 'active') return false;
      if (c.excludedFlags) {
        for (const f of c.excludedFlags) {
          if (state.storyFlags[f]) return false;
        }
      }
      if (c.requiredFlags) {
        for (const [k, v] of Object.entries(c.requiredFlags)) {
          if (state.storyFlags[k] !== v) return false;
        }
      }
      return true;
    }).sort((a, b) => b.priority - a.priority);

    if (matching.length > 0) return matching[0];

    // Dynamic fallback conversation tailored to villager's personality, schedule, and story chapter
    const period = TimeWeatherSystem.getTimePeriod(state.minuteOfDay);
    const schedule = npc.schedule[period];
    const chapterLine =
      state.chapter >= 5 && state.storyFlags.charter_revealed
        ? `Everyone in Devgarh is talking about the 1471 Charter you uncovered at the palace! Devendra hasn't dared show his face in the bazaar all morning.`
        : state.chapter >= 3 && state.storyFlags.village_fair_celebrated
          ? `What a magical Village Fair that was! Your watercolors gave the square such warmth.`
          : `I'm spending this ${period} ${schedule.activity.toLowerCase()}. ${npc.storyInvolvement}`;

    const rootNode: DialogueNode = {
      id: 'dyn_1',
      speakerId: npc.id,
      speakerName: npc.name,
      text: `${chapterLine}`,
      choices: [
        {
          label: `Ask about life in Devgarh (${npc.role})`,
          nextNodeId: 'dyn_2',
          friendshipDelta: 2,
        },
        {
          label: 'Wish them a good day.',
          nextNodeId: null,
        },
      ],
    };

    const secondNode: DialogueNode = {
      id: 'dyn_2',
      speakerId: npc.id,
      speakerName: npc.name,
      text: `${npc.personality}. Keep working on your sketches and helping our neighbors, Aarav—1996 is full of quiet surprises.`,
      nextNodeId: null,
    };

    return {
      id: `dyn_${npc.id}`,
      npcId: npc.id,
      priority: 1,
      rootNodeId: 'dyn_1',
      nodes: { dyn_1: rootNode, dyn_2: secondNode },
    };
  }

  static applyNodeEnter(state: GameState, npcId: string, node: DialogueNode): void {
    const fx = node.onEnter;
    if (!fx) return;
    if (fx.setFlags) {
      Object.assign(state.storyFlags, fx.setFlags);
    }
    if (fx.friendshipDelta) {
      RelationshipManager.adjustFriendship(state, npcId, fx.friendshipDelta);
    }
    if (fx.giveItemId) {
      InventorySystem.addItem(state, fx.giveItemId, fx.giveQty ?? 1);
      const itemDef = InventorySystem.getItemDef(fx.giveItemId);
      if (itemDef) {
        EventBus.emit(GAME_EVENTS.SHOW_TOAST, {
          message: `Received ${fx.giveQty ?? 1}× ${itemDef.name}`,
          tone: 'success',
        });
      }
    }
    if (fx.startQuestId) {
      QuestManager.startQuest(state, fx.startQuestId);
    }
    QuestManager.syncDynamicObjectives(state);
  }

  static applyChoice(state: GameState, npcId: string, choice: DialogueChoice): void {
    if (choice.setFlags) {
      Object.assign(state.storyFlags, choice.setFlags);
    }
    if (choice.friendshipDelta) {
      RelationshipManager.adjustFriendship(state, npcId, choice.friendshipDelta);
    }
    if (choice.takeItemId) {
      InventorySystem.removeItem(state, choice.takeItemId, choice.takeQty ?? 1);
    }
    if (choice.giveItemId) {
      InventorySystem.addItem(state, choice.giveItemId, choice.giveQty ?? 1);
      const itemDef = InventorySystem.getItemDef(choice.giveItemId);
      if (itemDef) {
        EventBus.emit(GAME_EVENTS.SHOW_TOAST, {
          message: `Received ${choice.giveQty ?? 1}× ${itemDef.name}`,
          tone: 'success',
        });
      }
    }
    if (choice.startQuestId) {
      QuestManager.startQuest(state, choice.startQuestId);
    }
    QuestManager.syncDynamicObjectives(state);

    if (choice.openModal) {
      EventBus.emit(GAME_EVENTS.OPEN_MODAL, { modal: choice.openModal });
    }
  }
}
