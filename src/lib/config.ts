// Game configuration constants

export const GAME_CONFIG = {
  // Game name
  GAME_NAME: "Ethereal Realms",
  GAME_DESCRIPTION: "A virtual MMORPG adventure",
  
  // XP & Leveling
  BASE_XP_REQUIREMENT: 100,
  XP_MULTIPLIER: 1.5,
  MAX_LEVEL: 100,
  
  // Stats per level up
  HP_PER_LEVEL: 10,
  MP_PER_LEVEL: 5,
  ATTACK_PER_LEVEL: 2,
  DEFENSE_PER_LEVEL: 1,
  
  // Energy system
  MAX_ENERGY: 100,
  ENERGY_REGEN_PER_MINUTE: 1,
  ENERGY_FULL_REGEN_ON_LEVEL_UP: true,
  
  // Combat
  BASE_CRIT_CHANCE: 0.05,
  BASE_CRIT_MULTIPLIER: 1.5,
  BASE_ESCAPE_CHANCE: 0.3,
  DEFEND_DAMAGE_REDUCTION: 0.5,
  
  // Economy
  STARTING_CURRENCY: 100,
  SELL_PRICE_MULTIPLIER: 0.5,
  
  // Cooldowns (in seconds)
  BATTLE_COOLDOWN: 5,
  WORK_DEFAULT_COOLDOWN: 300,
  TRAVEL_COOLDOWN: 10,
  
  // Inventory
  MAX_INVENTORY_SLOTS: 50,
  DEFAULT_STACK_LIMIT: 99,
  
  // Starting location
  STARTING_LOCATION_ID: 1,
} as const;

// Calculate XP required for a specific level
export function calculateXpForLevel(level: number): number {
  if (level <= 1) return 0;
  return Math.floor(
    GAME_CONFIG.BASE_XP_REQUIREMENT * 
    Math.pow(GAME_CONFIG.XP_MULTIPLIER, level - 2)
  );
}

// Calculate total XP needed to reach a level
export function calculateTotalXpForLevel(level: number): number {
  let total = 0;
  for (let i = 2; i <= level; i++) {
    total += calculateXpForLevel(i);
  }
  return total;
}

// Calculate stats for a level
export function calculateStatsForLevel(level: number) {
  return {
    maxHp: 100 + (level - 1) * GAME_CONFIG.HP_PER_LEVEL,
    maxMp: 50 + (level - 1) * GAME_CONFIG.MP_PER_LEVEL,
    attack: 10 + (level - 1) * GAME_CONFIG.ATTACK_PER_LEVEL,
    defense: 5 + Math.floor((level - 1) * GAME_CONFIG.DEFENSE_PER_LEVEL),
  };
}

// Calculate damage
export function calculateDamage(
  attackerAttack: number,
  defenderDefense: number,
  isCritical: boolean = false
): number {
  const baseDamage = Math.max(1, attackerAttack - defenderDefense / 2);
  const variance = 0.8 + Math.random() * 0.4; // 80% - 120% variance
  let damage = Math.floor(baseDamage * variance);
  
  if (isCritical) {
    damage = Math.floor(damage * GAME_CONFIG.BASE_CRIT_MULTIPLIER);
  }
  
  return Math.max(1, damage);
}

// Check for critical hit
export function rollCritical(luck: number): boolean {
  const critChance = GAME_CONFIG.BASE_CRIT_CHANCE + (luck * 0.005);
  return Math.random() < critChance;
}

// Check escape success
export function rollEscape(playerAgility: number, monsterAgility: number): boolean {
  const baseChance = GAME_CONFIG.BASE_ESCAPE_CHANCE;
  const agilityBonus = (playerAgility - monsterAgility) * 0.02;
  return Math.random() < Math.min(0.9, Math.max(0.1, baseChance + agilityBonus));
}

// Rarity colors
export const RARITY_COLORS = {
  common: "#9CA3AF",
  uncommon: "#22C55E",
  rare: "#3B82F6",
  epic: "#A855F7",
  legendary: "#F59E0B",
  mythic: "#EF4444",
} as const;

export const RARITY_NAMES = {
  common: "Common",
  uncommon: "Uncommon",
  rare: "Rare",
  epic: "Epic",
  legendary: "Legendary",
  mythic: "Mythic",
} as const;
