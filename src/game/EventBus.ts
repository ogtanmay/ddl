import { Direction, ZoneId } from './types';

export interface ContextPromptPayload {
  visible: boolean;
  label: string;
  actionType: string;
}

export interface VirtualInputState {
  moveX: number;
  moveY: number;
  running: boolean;
  interactPressed: boolean;
}

class TypedEventBus {
  private listeners: Map<string, Set<(payload?: unknown) => void>> = new Map();

  on<T = void>(event: string, handler: (payload: T) => void): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    const set = this.listeners.get(event)!;
    const wrapped = handler as (payload?: unknown) => void;
    set.add(wrapped);
    return () => {
      set.delete(wrapped);
    };
  }

  emit<T = void>(event: string, payload?: T): void {
    const set = this.listeners.get(event);
    if (!set) return;
    for (const fn of Array.from(set)) {
      fn(payload);
    }
  }
}

export const EventBus = new TypedEventBus();

export const GAME_EVENTS = {
  STATE_CHANGED: 'state:changed',
  ZONE_CHANGING: 'zone:changing',
  ZONE_ENTERED: 'zone:entered',
  CONTEXT_PROMPT: 'input:context_prompt',
  TRIGGER_INTERACT: 'input:trigger_interact',
  START_DIALOGUE: 'dialogue:start',
  OPEN_MODAL: 'ui:open_modal',
  CLOSE_MODAL: 'ui:close_modal',
  SHOW_TOAST: 'ui:toast',
  PLAYER_ANIM_ACTION: 'player:anim_action',
  TIME_SKIPPED: 'time:skipped',
  GAME_LOADED: 'save:loaded',
  NEW_GAME: 'save:new_game',
  CHAPTER_BANNER: 'story:chapter_banner',
  SETTINGS_CHANGED: 'settings:changed',
} as const;

export interface OpenModalPayload {
  modal:
    | 'inventory'
    | 'shop'
    | 'quests'
    | 'map'
    | 'relationships'
    | 'cooking'
    | 'tea_shop'
    | 'painting'
    | 'palace_puzzle'
    | 'inscription'
    | 'save'
    | 'settings'
    | 'ending';
  dataId?: string;
}

export interface ToastPayload {
  message: string;
  tone?: 'neutral' | 'success' | 'story' | 'warning';
}

export interface ZoneChangePayload {
  zone: ZoneId;
  x: number;
  y: number;
  facing?: Direction;
}
