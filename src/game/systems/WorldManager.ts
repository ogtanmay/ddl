import regionsData from '../../data/regions.json';
import { EventBus, GAME_EVENTS } from '../EventBus';
import { Direction, GameState, RegionDef, ZoneId } from '../types';
import { AudioEngine } from './AudioEngine';
import { FarmingSystem } from './FarmingSystem';
import { QuestManager } from './QuestManager';
import { SaveLoadManager } from './SaveLoadManager';
import { TimeWeatherSystem } from './TimeWeatherSystem';

const REGIONS: RegionDef[] = regionsData as RegionDef[];
const REGION_MAP: Record<string, RegionDef> = Object.fromEntries(REGIONS.map((r) => [r.id, r]));

class WorldManagerImpl {
  private state: GameState = this.createInitialState();

  createInitialState(): GameState {
    const state: GameState = {
      version: 1,
      playerName: 'Aarav',
      currentZone: 'aarav_home',
      playerX: 450,
      playerY: 430,
      facing: 'down',
      rupees: 150,
      energy: 100,
      day: 1,
      minuteOfDay: 420, // 7:00 AM
      season: 'Summer',
      weather: 'Sunny',
      chapter: 1,
      storyFlags: {},
      discoveredZones: ['aarav_home', 'devgarh_village'],
      collectedIds: [],
      inventory: [
        { itemId: 'tool_sketchbook', quantity: 1 },
        { itemId: 'seed_coriander', quantity: 4 },
        { itemId: 'seed_tomato', quantity: 3 },
        { itemId: 'ing_tea_leaves', quantity: 3 },
        { itemId: 'ing_milk', quantity: 3 },
        { itemId: 'ing_sugar', quantity: 3 },
        { itemId: 'pigment_verdigris', quantity: 1 },
      ],
      friendships: {
        meera: 55,
        raghav: 40,
        kabir: 60,
        saira: 45,
        shyamlal: 40,
        dadi_amma: 45,
        hariram: 20,
        devendra: 5,
        gopal: 35,
      },
      talkedTodayNpcIds: [],
      giftedTodayNpcIds: [],
      quests: {},
      farmPlots: FarmingSystem.createInitialPlots(),
      teaShop: {
        reputation: 25,
        level: 1,
        upgrades: [],
        dailyEarnings: 0,
        totalServed: 0,
        openShift: false,
        customers: [],
      },
      solvedPuzzles: [],
      readInscriptions: [],
      completedPaintings: [],
      displayedPaintings: [],
      endingReached: null,
      playTimeSeconds: 0,
    };

    QuestManager.startQuest(state, 'q_ch1_morning', true);
    return state;
  }

  getState(): GameState {
    return this.state;
  }

  setState(next: GameState): void {
    this.state = next;
    this.notify();
  }

  startNewGame(): GameState {
    this.state = this.createInitialState();
    SaveLoadManager.saveGame(this.state, 'auto');
    this.notify();
    EventBus.emit(GAME_EVENTS.NEW_GAME, this.state);
    return this.state;
  }

  loadState(loaded: GameState): void {
    this.state = loaded;
    this.notify();
    EventBus.emit(GAME_EVENTS.GAME_LOADED, this.state);
  }

  getAllRegions(): RegionDef[] {
    return REGIONS;
  }

  getRegion(zoneId: ZoneId): RegionDef {
    return REGION_MAP[zoneId] ?? REGIONS[0];
  }

  getCurrentRegion(): RegionDef {
    return this.getRegion(this.state.currentZone);
  }

  changeZone(targetZone: ZoneId, spawnX?: number, spawnY?: number, facing: Direction = 'down'): void {
    const region = this.getRegion(targetZone);
    this.state.currentZone = targetZone;
    this.state.playerX = spawnX ?? region.defaultSpawnX;
    this.state.playerY = spawnY ?? region.defaultSpawnY;
    this.state.facing = facing;

    if (!this.state.discoveredZones.includes(targetZone)) {
      this.state.discoveredZones.push(targetZone);
    }

    QuestManager.recordEvent(this.state, 'visit', targetZone, 1);

    const isNight = TimeWeatherSystem.getTimePeriod(this.state.minuteOfDay) === 'night';
    AudioEngine.setEnvironment(region.ambientProfile, this.state.weather, isNight);
    SaveLoadManager.saveGame(this.state, 'auto');

    this.notify();
    EventBus.emit(GAME_EVENTS.ZONE_ENTERED, {
      zone: targetZone,
      x: this.state.playerX,
      y: this.state.playerY,
      facing,
    });
  }

  tickSimulation(deltaSeconds: number, gameMinutesPerSec: number): void {
    this.state.playTimeSeconds += deltaSeconds;
    const deltaMinutes = deltaSeconds * gameMinutesPerSec;
    const { newDayStarted } = TimeWeatherSystem.advanceMinutes(this.state, deltaMinutes);
    FarmingSystem.advanceGrowth(this.state, deltaMinutes);

    if (newDayStarted) {
      SaveLoadManager.saveGame(this.state, 'auto');
      EventBus.emit(GAME_EVENTS.SHOW_TOAST, {
        message: `Day ${this.state.day} · ${this.state.season} (${this.state.weather})`,
        tone: 'story',
      });
    }

    const region = this.getCurrentRegion();
    const isNight = TimeWeatherSystem.getTimePeriod(this.state.minuteOfDay) === 'night';
    AudioEngine.setEnvironment(region.ambientProfile, this.state.weather, isNight);
  }

  notify(): void {
    EventBus.emit(GAME_EVENTS.STATE_CHANGED, this.state);
  }
}

export const WorldManager = new WorldManagerImpl();
