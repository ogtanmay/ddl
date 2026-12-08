export type Direction = 'down' | 'up' | 'left' | 'right';

export type PlayerActionAnim =
  | 'idle'
  | 'walk'
  | 'run'
  | 'talk'
  | 'interact'
  | 'farm'
  | 'cook'
  | 'sit';

export type Season = 'Summer' | 'Monsoon' | 'Winter';
export type Weather = 'Sunny' | 'Cloudy' | 'Rain';
export type TimePeriod = 'morning' | 'afternoon' | 'evening' | 'night';

export type RegionId =
  | 'devgarh_village'
  | 'aarav_home'
  | 'farmlands'
  | 'village_market'
  | 'riverbank'
  | 'forest_hills'
  | 'royal_palace'
  | 'old_temple';

export type PalaceAreaId =
  | 'royal_courtyard'
  | 'abandoned_library'
  | 'kings_bedroom'
  | 'royal_gardens'
  | 'underground_passage'
  | 'ancient_temple'
  | 'secret_archives'
  | 'forgotten_observatory';

export type ZoneId = RegionId | PalaceAreaId;

export type ItemCategory =
  | 'seed'
  | 'crop'
  | 'ingredient'
  | 'dish'
  | 'pigment'
  | 'relic'
  | 'tool'
  | 'gift';

export interface ItemDef {
  id: string;
  name: string;
  category: ItemCategory;
  description: string;
  buyPrice: number;
  sellPrice: number;
  maxStack: number;
  iconColor: string;
  accentColor: string;
  energyRestore?: number;
}

export interface InventorySlot {
  itemId: string;
  quantity: number;
  quality?: FoodQuality;
}

export type FoodQuality = 'Homestyle' | 'Aromatic' | 'Masterpiece';

export interface CropDef {
  id: string;
  name: string;
  seedItemId: string;
  harvestItemId: string;
  seasons: Season[];
  growthMinutes: number;
  yieldMin: number;
  yieldMax: number;
  tintColor: string;
  description: string;
}

export interface FarmPlotState {
  id: string;
  x: number;
  y: number;
  tilled: boolean;
  cropId: string | null;
  growthMinutes: number;
  stage: 0 | 1 | 2 | 3; // 0: seed, 1: sprout, 2: growing, 3: ready
  watered: boolean;
}

export interface RecipeIngredient {
  itemId: string;
  quantity: number;
}

export interface RecipeDef {
  id: string;
  name: string;
  outputItemId: string;
  ingredients: RecipeIngredient[];
  cookSeconds: number;
  idealWindowStart: number; // 0..1
  idealWindowEnd: number;   // 0..1
  baseSellPrice: number;
  description: string;
  teaShopPopular: boolean;
}

export interface NpcAppearance {
  skin: string;
  hair: string;
  top: string;
  bottom: string;
  accent: string;
  style: 'kurta' | 'sari' | 'vest' | 'dhoti' | 'salwar' | 'elder' | 'shawl';
  headwear?: 'none' | 'turban' | 'scarf' | 'glasses' | 'bindi' | 'moustache';
}

export interface SchedulePoint {
  zone: ZoneId;
  x: number;
  y: number;
  activity: string;
}

export interface NpcDef {
  id: string;
  name: string;
  role: string;
  personality: string;
  homeZone: ZoneId;
  important: boolean;
  favoriteGifts: string[];
  portraitImage?: string;
  appearance: NpcAppearance;
  schedule: Record<TimePeriod, SchedulePoint>;
  storyInvolvement: string;
  personalQuestId?: string;
}

export interface DialogueChoice {
  label: string;
  nextNodeId: string | null;
  friendshipDelta?: number;
  setFlags?: Record<string, boolean | string | number>;
  giveItemId?: string;
  giveQty?: number;
  takeItemId?: string;
  takeQty?: number;
  startQuestId?: string;
  advanceQuestId?: string;
  completeQuestId?: string;
  openModal?: 'shop' | 'cooking' | 'tea_shop' | 'painting' | 'palace_puzzle';
  requiredFlag?: string;
  requiredItem?: string;
}

export interface DialogueNode {
  id: string;
  speakerId: string;
  speakerName: string;
  text: string;
  choices?: DialogueChoice[];
  nextNodeId?: string | null;
  onEnter?: {
    setFlags?: Record<string, boolean | string | number>;
    startQuestId?: string;
    advanceQuestId?: string;
    completeQuestId?: string;
    giveItemId?: string;
    giveQty?: number;
    friendshipDelta?: number;
  };
}

export interface DialogueTree {
  id: string;
  npcId: string;
  priority: number;
  conditions?: {
    chapterMin?: number;
    chapterMax?: number;
    requiredFlags?: Record<string, boolean | string | number>;
    excludedFlags?: string[];
    minFriendship?: number;
    questActive?: string;
  };
  rootNodeId: string;
  nodes: Record<string, DialogueNode>;
}

export type QuestCategory = 'Main' | 'Side' | 'Daily' | 'Friendship' | 'Hidden';

export interface QuestObjective {
  id: string;
  description: string;
  type:
    | 'talk'
    | 'visit'
    | 'collect'
    | 'harvest'
    | 'cook'
    | 'serve_tea'
    | 'paint'
    | 'solve_puzzle'
    | 'flag';
  targetId: string;
  requiredCount: number;
}

export interface QuestDef {
  id: string;
  title: string;
  category: QuestCategory;
  chapter: number;
  giverNpcId: string;
  description: string;
  objectives: QuestObjective[];
  rewards: {
    rupees?: number;
    items?: { itemId: string; quantity: number }[];
    friendship?: { npcId: string; amount: number }[];
    setFlags?: Record<string, boolean | string | number>;
    advanceChapterTo?: number;
  };
}

export interface QuestProgress {
  questId: string;
  status: 'active' | 'completed';
  counts: Record<string, number>;
}

export interface PortalDef {
  id: string;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  targetZone: ZoneId;
  spawnX: number;
  spawnY: number;
  requiredFlag?: string;
  lockedMessage?: string;
}

export interface InteractivePropDef {
  id: string;
  kind:
    | 'bed'
    | 'bench'
    | 'kitchen'
    | 'tea_stall'
    | 'market_stall'
    | 'easel'
    | 'inscription'
    | 'puzzle'
    | 'hidden_object'
    | 'well'
    | 'notice_board'
    | 'shrine';
  label: string;
  x: number;
  y: number;
  dataId?: string;
}

export interface CollectibleSpawnDef {
  id: string;
  itemId: string;
  quantity: number;
  x: number;
  y: number;
  label: string;
}

export interface RegionPropVisual {
  kind:
    | 'house_aarav'
    | 'house_village'
    | 'tea_stall_hut'
    | 'market_canopy'
    | 'banyan_tree'
    | 'peepal_tree'
    | 'palm_tree'
    | 'temple_shrine'
    | 'palace_gate'
    | 'palace_pillar'
    | 'palace_fountain'
    | 'palace_bookshelf'
    | 'palace_bed'
    | 'palace_sundial'
    | 'brazier'
    | 'well'
    | 'wooden_fence'
    | 'bridge'
    | 'boat'
    | 'flowers'
    | 'rock';
  x: number;
  y: number;
  w?: number;
  h?: number;
  label?: string;
  solid?: boolean;
}

export interface RegionDef {
  id: ZoneId;
  name: string;
  subtitle: string;
  isPalaceSubArea: boolean;
  width: number;
  height: number;
  groundTheme:
    | 'village_earth'
    | 'home_interior'
    | 'farmland_soil'
    | 'market_cobble'
    | 'river_meadow'
    | 'forest_moss'
    | 'palace_sandstone'
    | 'temple_stone';
  ambientProfile: 'village' | 'home' | 'farm' | 'market' | 'river' | 'forest' | 'palace' | 'temple';
  defaultSpawnX: number;
  defaultSpawnY: number;
  portals: PortalDef[];
  interactives: InteractivePropDef[];
  collectibles: CollectibleSpawnDef[];
  props: RegionPropVisual[];
  hasWaterStrip?: { x: number; y: number; width: number; height: number };
}

export interface PalacePuzzleDef {
  id: string;
  areaId: PalaceAreaId;
  title: string;
  puzzleType: 'sequence' | 'cipher' | 'brazier' | 'sundial';
  prompt: string;
  clues: string[];
  options: string[];
  correctSequence: string[];
  rewardFlag: string;
  rewardItemId?: string;
  unlocksAreaName?: string;
}

export interface InscriptionDef {
  id: string;
  areaId: PalaceAreaId;
  title: string;
  era: string;
  text: string;
  historicalNote: string;
  flagOnRead: string;
}

export interface PaintingDef {
  id: string;
  title: string;
  locationHint: string;
  requiredFlag?: string;
  requiredPigments: { itemId: string; quantity: number }[];
  paletteColors: string[];
  historicalInsight: string;
  chapterUnlock: number;
  motif: 'banyan_dawn' | 'river_boats' | 'palace_silhouette' | 'lotus_fountain' | 'royal_observatory' | 'devgarh_fair';
}

export interface TeaCustomer {
  instanceId: string;
  npcId: string;
  name: string;
  personality: string;
  orderedRecipeId: string;
  patience: number; // 0..100
  maxPatience: number;
  tipBonus: number;
}

export interface TeaShopState {
  reputation: number;
  level: number;
  upgrades: string[];
  dailyEarnings: number;
  totalServed: number;
  openShift: boolean;
  customers: TeaCustomer[];
}

export interface GameSettings {
  musicVolume: number;
  sfxVolume: number;
  muted: boolean;
  mobileControlsMode: 'auto' | 'always' | 'off';
  textSpeed: 'normal' | 'fast';
}

export interface EndingSummary {
  id: 'gallery_scholar' | 'village_steward' | 'royal_chronicler';
  title: string;
  subtitle: string;
  epilogue: string;
}

export interface GameState {
  version: number;
  playerName: string;
  currentZone: ZoneId;
  playerX: number;
  playerY: number;
  facing: Direction;
  rupees: number;
  energy: number;
  day: number;
  minuteOfDay: number; // 360 = 6:00 AM
  season: Season;
  weather: Weather;
  chapter: number;
  storyFlags: Record<string, boolean | string | number>;
  discoveredZones: ZoneId[];
  collectedIds: string[];
  inventory: InventorySlot[];
  friendships: Record<string, number>;
  talkedTodayNpcIds: string[];
  giftedTodayNpcIds: string[];
  quests: Record<string, QuestProgress>;
  farmPlots: FarmPlotState[];
  teaShop: TeaShopState;
  solvedPuzzles: string[];
  readInscriptions: string[];
  completedPaintings: string[];
  displayedPaintings: string[];
  endingReached: EndingSummary | null;
  playTimeSeconds: number;
}
