import { Gift, Heart, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { getNpcPortraitUrl } from '../game/art/WatercolorRenderer';
import { EventBus, GAME_EVENTS } from '../game/EventBus';
import { AudioEngine } from '../game/systems/AudioEngine';
import { DialogueSystem } from '../game/systems/DialogueSystem';
import { InventorySystem } from '../game/systems/InventorySystem';
import { QuestManager } from '../game/systems/QuestManager';
import { RelationshipManager } from '../game/systems/RelationshipManager';
import { WorldManager } from '../game/systems/WorldManager';
import { DialogueChoice, DialogueTree, GameState } from '../game/types';

interface DialogueBoxProps {
  npcId: string;
  gameState: GameState;
  onClose: () => void;
}

export function DialogueBox({ npcId, gameState, onClose }: DialogueBoxProps) {
  const npc = RelationshipManager.getNpc(npcId);
  const [tree, setTree] = useState<DialogueTree | null>(null);
  const [nodeId, setNodeId] = useState<string>('');
  const [showGiftPicker, setShowGiftPicker] = useState(false);

  useEffect(() => {
    if (!npc) return;
    const state = WorldManager.getState();
    RelationshipManager.recordDailyTalk(state, npc.id);
    QuestManager.recordEvent(state, 'talk', npc.id, 1);
    const selected = DialogueSystem.selectDialogueForNpc(state, npc);
    setTree(selected);
    setNodeId(selected.rootNodeId);
    const firstNode = selected.nodes[selected.rootNodeId];
    if (firstNode) DialogueSystem.applyNodeEnter(state, npc.id, firstNode);
    WorldManager.notify();
  }, [npcId]);

  if (!npc || !tree) return null;
  const node = tree.nodes[nodeId];
  if (!node) return null;

  const state = WorldManager.getState();
  const friendship = RelationshipManager.getFriendship(gameState, npc.id);
  const hearts = RelationshipManager.getHearts(friendship);
  const portraitUrl = getNpcPortraitUrl(npc.id);

  const visibleChoices = (node.choices ?? []).filter((ch) => {
    if (ch.requiredFlag && !state.storyFlags[ch.requiredFlag]) return false;
    if (ch.requiredItem && !InventorySystem.hasItem(state, ch.requiredItem, 1)) return false;
    return true;
  });

  const handleChoice = (choice: DialogueChoice) => {
    AudioEngine.playClick();
    DialogueSystem.applyChoice(state, npc.id, choice);
    WorldManager.notify();
    if (choice.nextNodeId && tree.nodes[choice.nextNodeId]) {
      setNodeId(choice.nextNodeId);
      DialogueSystem.applyNodeEnter(state, npc.id, tree.nodes[choice.nextNodeId]);
    } else {
      onClose();
    }
  };

  const handleAdvance = () => {
    AudioEngine.playClick();
    if (node.nextNodeId && tree.nodes[node.nextNodeId]) {
      setNodeId(node.nextNodeId);
      DialogueSystem.applyNodeEnter(state, npc.id, tree.nodes[node.nextNodeId]);
    } else {
      onClose();
    }
  };

  const giftableSlots = gameState.inventory.filter((slot) => {
    const def = InventorySystem.getItemDef(slot.itemId);
    return def && def.category !== 'tool' && def.category !== 'relic';
  });

  const handleGiveGift = (itemId: string) => {
    const res = RelationshipManager.giveGift(state, npc.id, itemId);
    if (res.ok) {
      InventorySystem.removeItem(state, itemId, 1);
      AudioEngine.playChime();
    }
    EventBus.emit(GAME_EVENTS.SHOW_TOAST, {
      message: res.reaction,
      tone: res.ok ? 'success' : 'warning',
    });
    setShowGiftPicker(false);
    WorldManager.notify();
  };

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 p-3 sm:p-6 flex justify-center pointer-events-none">
      <div className="pointer-events-auto watercolor-card rounded-2xl w-full max-w-3xl p-4 sm:p-5 flex flex-col sm:flex-row gap-4 items-start">
        <img
          src={portraitUrl}
          alt={npc.name}
          referrerPolicy="no-referrer"
          className="w-20 h-20 sm:w-28 sm:h-28 rounded-xl object-cover border border-[#4A3525]/20 shrink-0 bg-[#F5EFE2]"
        />

        <div className="flex-1 min-w-0 flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display text-xl font-bold text-[#2B1E16]">{npc.name}</h3>
              <span className="text-xs text-[#6A584A]">· {npc.role}</span>
              <span className="inline-flex items-center gap-0.5 text-xs text-[#C85A32]" aria-label={`${hearts} of 5 hearts`}>
                {Array.from({ length: 5 }).map((_, i) => (
                  <Heart
                    key={i}
                    className={`w-3.5 h-3.5 ${i < hearts ? 'fill-[#C85A32] text-[#C85A32]' : 'text-[#6A584A]/40'}`}
                  />
                ))}
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setShowGiftPicker((v) => !v)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#EAE0CC] hover:bg-[#DFD2BA] text-xs font-medium text-[#2B1E16] cursor-pointer whitespace-nowrap"
              >
                <Gift className="w-3.5 h-3.5 text-[#C85A32]" />
                Gift
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Dialogue"
                className="p-1.5 rounded-lg hover:bg-[#EAE0CC] text-[#6A584A] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {showGiftPicker ? (
            <div className="bg-[#EAE0CC]/70 rounded-xl p-3 flex flex-col gap-2">
              <p className="text-xs font-medium text-[#4A3525]">
                Choose an item from Aarav’s satchel to gift {npc.name}:
              </p>
              {giftableSlots.length === 0 ? (
                <p className="text-xs text-[#6A584A]">No giftable items in your bag right now.</p>
              ) : (
                <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto watercolor-scroll">
                  {giftableSlots.map((slot, idx) => {
                    const def = InventorySystem.getItemDef(slot.itemId);
                    if (!def) return null;
                    return (
                      <button
                        key={`${slot.itemId}_${idx}`}
                        type="button"
                        onClick={() => handleGiveGift(slot.itemId)}
                        className="px-3 py-1.5 rounded-lg bg-[#F5EFE2] border border-[#4A3525]/20 hover:bg-[#C85A32] hover:text-[#FAF6ED] text-xs font-medium transition-colors cursor-pointer"
                      >
                        {def.name} ({slot.quantity})
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <>
              <p className="text-sm sm:text-base text-[#2B1E16] leading-relaxed">{node.text}</p>

              {visibleChoices.length > 0 ? (
                <div className="flex flex-col gap-1.5 pt-1">
                  {visibleChoices.map((ch, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleChoice(ch)}
                      className="text-left px-3.5 py-2 rounded-lg bg-[#EAE0CC] hover:bg-[#C85A32] hover:text-[#FAF6ED] text-xs sm:text-sm font-medium text-[#2B1E16] transition-colors cursor-pointer"
                    >
                      {ch.label}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={handleAdvance}
                    className="px-4 py-2 rounded-lg bg-[#C85A32] text-[#FAF6ED] hover:bg-[#B24C27] text-xs sm:text-sm font-semibold cursor-pointer"
                  >
                    {node.nextNodeId ? 'Continue' : 'Close'}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
