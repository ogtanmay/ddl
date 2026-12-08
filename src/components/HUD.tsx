import {
  Backpack,
  BookMarked,
  Cloud,
  CloudRain,
  Compass,
  Heart,
  Home,
  Palette,
  Save,
  Settings,
  Sun,
} from 'lucide-react';
import { ContextPromptPayload, EventBus, GAME_EVENTS, OpenModalPayload } from '../game/EventBus';
import { AudioEngine } from '../game/systems/AudioEngine';
import { TimeWeatherSystem } from '../game/systems/TimeWeatherSystem';
import { WorldManager } from '../game/systems/WorldManager';
import { GameState } from '../game/types';

interface HUDProps {
  gameState: GameState;
  contextPrompt: ContextPromptPayload;
  onReturnTitle: () => void;
}

export function HUD({ gameState, contextPrompt, onReturnTitle }: HUDProps) {
  const region = WorldManager.getCurrentRegion();
  const clock = TimeWeatherSystem.formatClock(gameState.minuteOfDay);
  const phase = TimeWeatherSystem.getPhaseLabel(gameState.minuteOfDay);

  const openModal = (modal: OpenModalPayload['modal']) => {
    AudioEngine.playClick();
    EventBus.emit(GAME_EVENTS.OPEN_MODAL, { modal });
  };

  const WeatherIcon =
    gameState.weather === 'Rain' ? CloudRain : gameState.weather === 'Cloudy' ? Cloud : Sun;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-4">
      {/* Top Bar: Location/Time Info on Left, Clean Menu Controls on Right */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="pointer-events-auto watercolor-card rounded-xl px-4 py-2.5 flex flex-col gap-0.5 max-w-full">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#2B1E16] whitespace-nowrap">
            <span className="font-display text-base">{region.name}</span>
            <span className="text-[#6A584A]" aria-hidden="true">·</span>
            <span className="text-xs font-medium text-[#C85A32]">Chapter {gameState.chapter}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#6A584A] font-mono-tabular">
            <span>Day {gameState.day}</span>
            <span aria-hidden="true">·</span>
            <span>{gameState.season}</span>
            <span aria-hidden="true">·</span>
            <span>{clock} ({phase})</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <WeatherIcon className="w-3.5 h-3.5 text-[#C85A32]" />
              {gameState.weather}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold text-[#2B1E16]">₹{gameState.rupees}</span>
            <span aria-hidden="true">·</span>
            <span>Energy {Math.round(gameState.energy)}%</span>
          </div>
        </div>

        {/* Navigation Strip */}
        <div className="pointer-events-auto watercolor-card rounded-xl p-1.5 flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => openModal('map')}
            className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium text-[#2B1E16] hover:bg-[#EAE0CC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5 text-[#C85A32]" />
            <span className="hidden sm:inline">Map</span>
          </button>
          <button
            type="button"
            onClick={() => openModal('inventory')}
            className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium text-[#2B1E16] hover:bg-[#EAE0CC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Backpack className="w-3.5 h-3.5 text-[#8C5E3C]" />
            <span className="hidden sm:inline">Bag</span>
          </button>
          <button
            type="button"
            onClick={() => openModal('quests')}
            className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium text-[#2B1E16] hover:bg-[#EAE0CC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookMarked className="w-3.5 h-3.5 text-[#4E7A58]" />
            <span className="hidden sm:inline">Journal</span>
          </button>
          <button
            type="button"
            onClick={() => openModal('relationships')}
            className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium text-[#2B1E16] hover:bg-[#EAE0CC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Heart className="w-3.5 h-3.5 text-[#C85A32]" />
            <span className="hidden sm:inline">Villagers</span>
          </button>
          <button
            type="button"
            onClick={() => openModal('painting')}
            className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium text-[#2B1E16] hover:bg-[#EAE0CC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Palette className="w-3.5 h-3.5 text-[#344B6E]" />
            <span className="hidden sm:inline">Studio</span>
          </button>
          <button
            type="button"
            onClick={() => openModal('save')}
            className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium text-[#2B1E16] hover:bg-[#EAE0CC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5 text-[#6A584A]" />
            <span className="hidden sm:inline">Save</span>
          </button>
          <button
            type="button"
            onClick={() => openModal('settings')}
            aria-label="Settings"
            className="inline-flex items-center justify-center p-2 rounded-lg text-[#2B1E16] hover:bg-[#EAE0CC] transition-colors cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              AudioEngine.playClick();
              onReturnTitle();
            }}
            aria-label="Title Menu"
            className="inline-flex items-center justify-center p-2 rounded-lg text-[#2B1E16] hover:bg-[#EAE0CC] transition-colors cursor-pointer"
          >
            <Home className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Bottom Context Prompt */}
      <div className="flex justify-center pb-2">
        {contextPrompt.visible && (
          <button
            type="button"
            onClick={() => EventBus.emit(GAME_EVENTS.TRIGGER_INTERACT)}
            className="pointer-events-auto watercolor-card rounded-xl px-5 py-2.5 flex items-center gap-3 text-sm font-medium text-[#2B1E16] hover:bg-[#EAE0CC] transition-transform active:scale-95 cursor-pointer"
          >
            <span className="px-2 py-0.5 rounded bg-[#C85A32] text-[#FAF6ED] text-xs font-mono-tabular font-semibold">
              E
            </span>
            <span>{contextPrompt.label}</span>
          </button>
        )}
      </div>
    </div>
  );
}
