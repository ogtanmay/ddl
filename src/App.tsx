/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import Phaser from 'phaser';
import { useEffect, useRef, useState } from 'react';
import { CookingModal } from './components/CookingModal';
import { DialogueBox } from './components/DialogueBox';
import { EndingModal } from './components/EndingModal';
import { HUD } from './components/HUD';
import { InventoryModal } from './components/InventoryModal';
import { PaintingStudioModal } from './components/PaintingStudioModal';
import { PalaceModal } from './components/PalaceModal';
import { QuestJournalModal } from './components/QuestJournalModal';
import { RelationshipsModal } from './components/RelationshipsModal';
import { SaveLoadModal } from './components/SaveLoadModal';
import { SettingsModal } from './components/SettingsModal';
import { TeaShopModal } from './components/TeaShopModal';
import { TitleScreen } from './components/TitleScreen';
import { TouchControls } from './components/TouchControls';
import { WorldMapModal } from './components/WorldMapModal';
import {
  ContextPromptPayload,
  EventBus,
  GAME_EVENTS,
  OpenModalPayload,
  ToastPayload,
} from './game/EventBus';
import { createPhaserGame } from './game/PhaserGame';
import { AudioEngine } from './game/systems/AudioEngine';
import { CHAPTER_TITLES } from './game/systems/QuestManager';
import { SaveLoadManager } from './game/systems/SaveLoadManager';
import { WorldManager } from './game/systems/WorldManager';
import { GameSettings, GameState } from './game/types';

export default function App() {
  const containerRef = useRef<HTMLDivElement>(null);
  const phaserRef = useRef<Phaser.Game | null>(null);

  const [inGame, setInGame] = useState(false);
  const [gameState, setGameState] = useState<GameState>(() => WorldManager.getState());
  const [settings, setSettings] = useState<GameSettings>(() => {
    const s = SaveLoadManager.loadSettings();
    AudioEngine.updateSettings(s);
    return s;
  });
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [contextPrompt, setContextPrompt] = useState<ContextPromptPayload>({
    visible: false,
    label: '',
    actionType: '',
  });
  const [activeDialogueNpcId, setActiveDialogueNpcId] = useState<string | null>(null);
  const [activeModal, setActiveModal] = useState<OpenModalPayload | null>(null);
  const [toast, setToast] = useState<ToastPayload | null>(null);
  const [chapterBanner, setChapterBanner] = useState<{
    title: string;
    subtitle: string;
  } | null>(null);

  useEffect(() => {
    const coarse =
      typeof window !== 'undefined' &&
      ('ontouchstart' in window || navigator.maxTouchPoints > 0 || window.matchMedia('(pointer: coarse)').matches);
    setIsTouchDevice(coarse);
  }, []);

  useEffect(() => {
    if (!inGame || !containerRef.current) return;
    if (!phaserRef.current) {
      phaserRef.current = createPhaserGame(containerRef.current);
    }
    return () => {
      phaserRef.current?.destroy(true);
      phaserRef.current = null;
    };
  }, [inGame]);

  useEffect(() => {
    let toastTimer: number | null = null;
    let bannerTimer: number | null = null;

    const unsubs = [
      EventBus.on<GameState>(GAME_EVENTS.STATE_CHANGED, (next) => {
        if (next) setGameState({ ...next });
      }),
      EventBus.on<ContextPromptPayload>(GAME_EVENTS.CONTEXT_PROMPT, (payload) => {
        if (payload) setContextPrompt(payload);
      }),
      EventBus.on<{ npcId: string }>(GAME_EVENTS.START_DIALOGUE, (payload) => {
        if (payload?.npcId) setActiveDialogueNpcId(payload.npcId);
      }),
      EventBus.on<OpenModalPayload>(GAME_EVENTS.OPEN_MODAL, (payload) => {
        if (payload) setActiveModal(payload);
      }),
      EventBus.on<ToastPayload>(GAME_EVENTS.SHOW_TOAST, (payload) => {
        if (!payload) return;
        setToast(payload);
        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = window.setTimeout(() => setToast(null), 3400);
      }),
      EventBus.on<{ title: string; subtitle: string }>(GAME_EVENTS.CHAPTER_BANNER, (payload) => {
        if (!payload) return;
        setChapterBanner(payload);
        if (bannerTimer) clearTimeout(bannerTimer);
        bannerTimer = window.setTimeout(() => setChapterBanner(null), 4600);
      }),
    ];

    return () => {
      for (const u of unsubs) u();
      if (toastTimer) clearTimeout(toastTimer);
      if (bannerTimer) clearTimeout(bannerTimer);
    };
  }, []);

  const showTouchControls =
    settings.mobileControlsMode === 'always' ||
    (settings.mobileControlsMode === 'auto' && isTouchDevice);

  const handleNewGame = () => {
    const fresh = WorldManager.startNewGame();
    setGameState({ ...fresh });
    setInGame(true);
    const meta = CHAPTER_TITLES[1];
    setChapterBanner({ title: meta.title, subtitle: meta.subtitle });
    window.setTimeout(() => setChapterBanner(null), 4200);
  };

  const handleContinue = () => {
    const latest = SaveLoadManager.loadLatestSave();
    if (latest) {
      WorldManager.loadState(latest);
      setGameState({ ...latest });
    }
    setInGame(true);
  };

  const handleCloseModal = () => {
    setActiveModal(null);
    EventBus.emit(GAME_EVENTS.CLOSE_MODAL);
  };

  const handleCloseDialogue = () => {
    setActiveDialogueNpcId(null);
    EventBus.emit(GAME_EVENTS.CLOSE_MODAL);
  };

  const handleUpdateSettings = (next: GameSettings) => {
    setSettings(next);
    SaveLoadManager.saveSettings(next);
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#F5EFE2]">
      {!inGame ? (
        <TitleScreen
          onNewGame={handleNewGame}
          onContinue={handleContinue}
          onOpenLoad={() => setActiveModal({ modal: 'save' })}
          onOpenSettings={() => setActiveModal({ modal: 'settings' })}
        />
      ) : (
        <>
          <div ref={containerRef} className="w-full h-full" />
          <HUD
            gameState={gameState}
            contextPrompt={contextPrompt}
            onReturnTitle={() => {
              SaveLoadManager.saveGame(WorldManager.getState(), 'auto');
              setActiveModal(null);
              setActiveDialogueNpcId(null);
              setInGame(false);
            }}
          />
          {!activeModal && !activeDialogueNpcId && (
            <TouchControls visible={showTouchControls} contextPrompt={contextPrompt} />
          )}
        </>
      )}

      {/* Dialogue Overlay */}
      {inGame && activeDialogueNpcId && (
        <DialogueBox
          npcId={activeDialogueNpcId}
          gameState={gameState}
          onClose={handleCloseDialogue}
        />
      )}

      {/* Modals */}
      {activeModal?.modal === 'inventory' && (
        <InventoryModal gameState={gameState} initialTab="bag" onClose={handleCloseModal} />
      )}
      {activeModal?.modal === 'shop' && (
        <InventoryModal gameState={gameState} initialTab="shop" onClose={handleCloseModal} />
      )}
      {activeModal?.modal === 'quests' && (
        <QuestJournalModal gameState={gameState} onClose={handleCloseModal} />
      )}
      {activeModal?.modal === 'map' && (
        <WorldMapModal gameState={gameState} onClose={handleCloseModal} />
      )}
      {activeModal?.modal === 'relationships' && (
        <RelationshipsModal gameState={gameState} onClose={handleCloseModal} />
      )}
      {activeModal?.modal === 'cooking' && (
        <CookingModal gameState={gameState} onClose={handleCloseModal} />
      )}
      {activeModal?.modal === 'tea_shop' && (
        <TeaShopModal gameState={gameState} onClose={handleCloseModal} />
      )}
      {activeModal?.modal === 'painting' && (
        <PaintingStudioModal gameState={gameState} onClose={handleCloseModal} />
      )}
      {(activeModal?.modal === 'palace_puzzle' || activeModal?.modal === 'inscription') &&
        activeModal.dataId && (
          <PalaceModal
            mode={activeModal.modal}
            dataId={activeModal.dataId}
            gameState={gameState}
            onClose={handleCloseModal}
          />
        )}
      {activeModal?.modal === 'save' && (
        <SaveLoadModal
          inGame={inGame}
          onLoaded={() => {
            setGameState({ ...WorldManager.getState() });
            setInGame(true);
          }}
          onClose={handleCloseModal}
        />
      )}
      {activeModal?.modal === 'settings' && (
        <SettingsModal
          settings={settings}
          onUpdate={handleUpdateSettings}
          onClose={handleCloseModal}
        />
      )}
      {activeModal?.modal === 'ending' && (
        <EndingModal gameState={gameState} onContinueExploring={handleCloseModal} />
      )}

      {/* Chapter Banner */}
      {chapterBanner && (
        <div className="pointer-events-none fixed inset-x-0 top-20 z-50 flex justify-center px-4">
          <div className="watercolor-card rounded-2xl px-8 py-5 text-center max-w-lg">
            <h2 className="font-display text-2xl font-bold text-[#2B1E16]">
              {chapterBanner.title}
            </h2>
            <p className="text-sm text-[#4A3525] mt-1">{chapterBanner.subtitle}</p>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="pointer-events-none fixed bottom-20 inset-x-0 z-50 flex justify-center px-4">
          <div
            className={`watercolor-card rounded-xl px-5 py-2.5 text-xs sm:text-sm font-medium ${
              toast.tone === 'warning'
                ? 'text-[#C85A32]'
                : toast.tone === 'success'
                  ? 'text-[#4E7A58]'
                  : 'text-[#2B1E16]'
            }`}
          >
            {toast.message}
          </div>
        </div>
      )}
    </div>
  );
}
