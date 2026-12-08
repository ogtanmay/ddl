import { GameSettings, GameState } from '../types';

const SAVE_KEY_PREFIX = 'btp_save_slot_';
const AUTOSAVE_KEY = 'btp_save_autosave';
const SETTINGS_KEY = 'btp_settings_v1';

export interface SaveSlotSummary {
  slotKey: string;
  label: string;
  exists: boolean;
  savedAt?: string;
  chapter?: number;
  day?: number;
  season?: string;
  zone?: string;
  rupees?: number;
}

export class SaveLoadManager {
  static saveGame(state: GameState, slot: 'auto' | 'slot1' | 'slot2' | 'slot3'): boolean {
    try {
      const key = slot === 'auto' ? AUTOSAVE_KEY : `${SAVE_KEY_PREFIX}${slot}`;
      const payload = {
        savedAt: new Date().toISOString(),
        state,
      };
      localStorage.setItem(key, JSON.stringify(payload));
      return true;
    } catch {
      return false;
    }
  }

  static loadGame(slot: 'auto' | 'slot1' | 'slot2' | 'slot3'): GameState | null {
    try {
      const key = slot === 'auto' ? AUTOSAVE_KEY : `${SAVE_KEY_PREFIX}${slot}`;
      const raw = localStorage.getItem(key);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as { savedAt?: string; state?: GameState };
      if (!parsed.state || typeof parsed.state.chapter !== 'number') return null;
      return parsed.state;
    } catch {
      return null;
    }
  }

  static hasAnySave(): boolean {
    const keys = [AUTOSAVE_KEY, `${SAVE_KEY_PREFIX}slot1`, `${SAVE_KEY_PREFIX}slot2`, `${SAVE_KEY_PREFIX}slot3`];
    return keys.some((k) => Boolean(localStorage.getItem(k)));
  }

  static loadLatestSave(): GameState | null {
    const candidates: Array<{ savedAt: number; state: GameState }> = [];
    const keys = [AUTOSAVE_KEY, `${SAVE_KEY_PREFIX}slot1`, `${SAVE_KEY_PREFIX}slot2`, `${SAVE_KEY_PREFIX}slot3`];
    for (const key of keys) {
      try {
        const raw = localStorage.getItem(key);
        if (!raw) continue;
        const parsed = JSON.parse(raw) as { savedAt?: string; state?: GameState };
        if (parsed.state) {
          candidates.push({
            savedAt: parsed.savedAt ? Date.parse(parsed.savedAt) : 0,
            state: parsed.state,
          });
        }
      } catch {
        // ignore corrupt slot
      }
    }
    if (candidates.length === 0) return null;
    candidates.sort((a, b) => b.savedAt - a.savedAt);
    return candidates[0].state;
  }

  static listSlots(): SaveSlotSummary[] {
    const defs: Array<{ slotKey: 'auto' | 'slot1' | 'slot2' | 'slot3'; key: string; label: string }> = [
      { slotKey: 'auto', key: AUTOSAVE_KEY, label: 'Autosave Journal' },
      { slotKey: 'slot1', key: `${SAVE_KEY_PREFIX}slot1`, label: 'Sketchbook Slot I' },
      { slotKey: 'slot2', key: `${SAVE_KEY_PREFIX}slot2`, label: 'Sketchbook Slot II' },
      { slotKey: 'slot3', key: `${SAVE_KEY_PREFIX}slot3`, label: 'Sketchbook Slot III' },
    ];
    return defs.map((d) => {
      try {
        const raw = localStorage.getItem(d.key);
        if (!raw) return { slotKey: d.slotKey, label: d.label, exists: false };
        const parsed = JSON.parse(raw) as { savedAt?: string; state?: GameState };
        if (!parsed.state) return { slotKey: d.slotKey, label: d.label, exists: false };
        return {
          slotKey: d.slotKey,
          label: d.label,
          exists: true,
          savedAt: parsed.savedAt,
          chapter: parsed.state.chapter,
          day: parsed.state.day,
          season: parsed.state.season,
          zone: parsed.state.currentZone,
          rupees: parsed.state.rupees,
        };
      } catch {
        return { slotKey: d.slotKey, label: d.label, exists: false };
      }
    });
  }

  static deleteSlot(slot: 'auto' | 'slot1' | 'slot2' | 'slot3'): void {
    const key = slot === 'auto' ? AUTOSAVE_KEY : `${SAVE_KEY_PREFIX}${slot}`;
    localStorage.removeItem(key);
  }

  static loadSettings(): GameSettings {
    const defaults: GameSettings = {
      musicVolume: 0.45,
      sfxVolume: 0.65,
      muted: false,
      mobileControlsMode: 'auto',
      textSpeed: 'normal',
    };
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (!raw) return defaults;
      return { ...defaults, ...(JSON.parse(raw) as Partial<GameSettings>) };
    } catch {
      return defaults;
    }
  }

  static saveSettings(settings: GameSettings): void {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // ignore storage quota
    }
  }
}
