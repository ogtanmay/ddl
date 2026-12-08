import npcsData from '../../data/npcs.json';
import { GameState, NpcDef } from '../types';

const NPCS: NpcDef[] = npcsData as NpcDef[];
const NPC_MAP: Record<string, NpcDef> = Object.fromEntries(NPCS.map((n) => [n.id, n]));

export class RelationshipManager {
  static getAllNpcs(): NpcDef[] {
    return NPCS;
  }

  static getNpc(npcId: string): NpcDef | undefined {
    return NPC_MAP[npcId];
  }

  static getFriendship(state: GameState, npcId: string): number {
    return state.friendships[npcId] ?? 10;
  }

  static getTierLabel(score: number): string {
    if (score >= 85) return 'Kindred Spirit';
    if (score >= 60) return 'Confidant';
    if (score >= 35) return 'Friend';
    if (score >= 15) return 'Neighbor';
    return 'Acquaintance';
  }

  static getHearts(score: number): number {
    return Math.min(5, Math.floor(score / 20));
  }

  static adjustFriendship(state: GameState, npcId: string, delta: number): number {
    const current = this.getFriendship(state, npcId);
    const next = Math.max(0, Math.min(100, current + delta));
    state.friendships[npcId] = next;
    return next;
  }

  static recordDailyTalk(state: GameState, npcId: string): boolean {
    if (state.talkedTodayNpcIds.includes(npcId)) return false;
    state.talkedTodayNpcIds.push(npcId);
    this.adjustFriendship(state, npcId, 3);
    return true;
  }

  static giveGift(
    state: GameState,
    npcId: string,
    itemId: string
  ): { ok: boolean; reaction: string; delta: number } {
    const npc = NPC_MAP[npcId];
    if (!npc) return { ok: false, reaction: '', delta: 0 };
    if (state.giftedTodayNpcIds.includes(npcId)) {
      return { ok: false, reaction: `${npc.name} already received a gift today.`, delta: 0 };
    }
    state.giftedTodayNpcIds.push(npcId);
    const isFav = npc.favoriteGifts.includes(itemId);
    const delta = isFav ? 14 : 6;
    this.adjustFriendship(state, npcId, delta);
    const reaction = isFav
      ? `${npc.name} smiles warmly: "Oh! How did you know this is my favorite?" (+${delta} Friendship)`
      : `${npc.name} thanks you kindly for the thoughtful gift. (+${delta} Friendship)`;
    return { ok: true, reaction, delta };
  }
}
