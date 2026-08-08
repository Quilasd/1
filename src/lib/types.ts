// Game types for API responses and frontend

export type ItemRarity = "common" | "uncommon" | "rare" | "epic" | "legendary" | "mythic";
export type ItemType = "weapon" | "armor" | "helmet" | "boots" | "accessory" | "consumable" | "resource" | "quest_item";
export type QuestStatus = "available" | "active" | "completed" | "failed";
export type QuestType = "kill" | "collect" | "explore" | "delivery" | "story";
export type BattleStatus = "active" | "victory" | "defeat" | "escaped";

// Player
export interface Player {
  id: number;
  telegramId: number;
  username: string | null;
  characterName: string;
  
  level: number;
  xp: number;
  xpToNextLevel: number;
  
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  
  energy: number;
  maxEnergy: number;
  
  currency: number;
  
  attack: number;
  defense: number;
  agility: number;
  vitality: number;
  luck: number;
  
  currentLocationId: number;
  
  createdAt: string;
  lastActiveAt: string;
}

// Player with computed stats (including equipment bonuses)
export interface PlayerWithStats extends Player {
  totalAttack: number;
  totalDefense: number;
  totalAgility: number;
  totalVitality: number;
  totalLuck: number;
  totalMaxHp: number;
  totalMaxMp: number;
}

// Location
export interface Location {
  id: number;
  name: string;
  description: string;
  levelRequirement: number;
  type: string;
  icon: string;
  connectedLocations: number[];
  hasShop: boolean;
  hasHealing: boolean;
  hasMonsters: boolean;
  hasWork: boolean;
}

// Monster
export interface Monster {
  id: number;
  name: string;
  description: string | null;
  icon: string;
  level: number;
  hp: number;
  attack: number;
  defense: number;
  agility: number;
  xpReward: number;
  currencyReward: number;
  currencyRewardMax: number;
  locationId: number;
  isBoss: boolean;
}

// Item
export interface Item {
  id: number;
  name: string;
  description: string | null;
  icon: string;
  type: ItemType;
  rarity: ItemRarity;
  
  attackBonus: number;
  defenseBonus: number;
  agilityBonus: number;
  vitalityBonus: number;
  luckBonus: number;
  hpBonus: number;
  mpBonus: number;
  
  hpRestore: number;
  mpRestore: number;
  energyRestore: number;
  
  buyPrice: number;
  sellPrice: number;
  stackLimit: number;
  levelRequirement: number;
}

// Inventory item (with quantity)
export interface InventoryItem {
  id: number;
  playerId: number;
  itemId: number;
  quantity: number;
  item: Item;
}

// Equipment
export interface Equipment {
  weapon: Item | null;
  armor: Item | null;
  helmet: Item | null;
  boots: Item | null;
  accessory: Item | null;
}

// Battle
export interface Battle {
  id: number;
  playerId: number;
  monsterId: number;
  status: BattleStatus;
  playerHp: number;
  monsterHp: number;
  monsterMaxHp: number;
  turn: number;
  battleLog: string[];
  xpReward: number;
  currencyReward: number;
  monster?: Monster;
}

// Battle action result
export interface BattleActionResult {
  battle: Battle;
  playerDamage?: number;
  monsterDamage?: number;
  playerCrit?: boolean;
  monsterCrit?: boolean;
  escaped?: boolean;
  itemUsed?: Item;
  loot?: { item: Item; quantity: number }[];
  xpGained?: number;
  currencyGained?: number;
  leveledUp?: boolean;
  newLevel?: number;
}

// Quest
export interface Quest {
  id: number;
  name: string;
  description: string;
  type: QuestType;
  levelRequirement: number;
  objectives: {
    type: string;
    targetId?: number;
    targetName?: string;
    required: number;
  }[];
  xpReward: number;
  currencyReward: number;
  itemRewards: { itemId: number; quantity: number }[];
  locationId: number | null;
  isRepeatable: boolean;
}

// Player quest
export interface PlayerQuest {
  id: number;
  playerId: number;
  questId: number;
  status: QuestStatus;
  progress: { [key: string]: number };
  startedAt: string;
  completedAt: string | null;
  quest?: Quest;
}

// Shop
export interface Shop {
  id: number;
  locationId: number;
  name: string;
  description: string | null;
  icon: string;
}

// Shop item
export interface ShopItem {
  id: number;
  shopId: number;
  itemId: number;
  stock: number | null;
  priceMultiplier: number;
  item: Item;
  finalPrice: number;
}

// Work activity
export interface WorkActivity {
  id: number;
  locationId: number;
  name: string;
  description: string | null;
  icon: string;
  energyCost: number;
  cooldownSeconds: number;
  levelRequirement: number;
  xpReward: number;
  currencyRewardMin: number;
  currencyRewardMax: number;
  possibleDrops: {
    itemId: number;
    chance: number;
    minQty: number;
    maxQty: number;
  }[];
}

// Work result
export interface WorkResult {
  activity: WorkActivity;
  xpGained: number;
  currencyGained: number;
  itemsGained: { item: Item; quantity: number }[];
  energySpent: number;
  cooldownEndsAt: string;
}

// Achievement
export interface Achievement {
  id: number;
  name: string;
  description: string;
  icon: string;
  condition: {
    type: string;
    target?: string;
    value: number;
  };
  xpReward: number;
  currencyReward: number;
}

// Player achievement
export interface PlayerAchievement {
  id: number;
  playerId: number;
  achievementId: number;
  unlockedAt: string;
  achievement?: Achievement;
}

// Player stats
export interface PlayerStatistics {
  monstersKilled: number;
  bossesKilled: number;
  questsCompleted: number;
  totalDamageDealt: number;
  totalDamageTaken: number;
  totalCurrencyEarned: number;
  totalCurrencySpent: number;
  battlesWon: number;
  battlesLost: number;
  battlesEscaped: number;
  itemsCollected: number;
  workCompleted: number;
}

// Cooldown
export interface Cooldown {
  activityType: string;
  activityId: number | null;
  expiresAt: string;
  remainingSeconds: number;
}

// API response wrapper
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

// Telegram WebApp init data
export interface TelegramUser {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  language_code?: string;
  is_premium?: boolean;
}

export interface TelegramWebAppInitData {
  query_id?: string;
  user?: TelegramUser;
  auth_date: number;
  hash: string;
}
