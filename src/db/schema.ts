import {
  pgTable,
  serial,
  varchar,
  text,
  integer,
  bigint,
  boolean,
  timestamp,
  jsonb,
  real,
  pgEnum,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// ==================== ENUMS ====================

export const itemRarityEnum = pgEnum("item_rarity", [
  "common",
  "uncommon",
  "rare",
  "epic",
  "legendary",
  "mythic",
]);

export const itemTypeEnum = pgEnum("item_type", [
  "weapon",
  "armor",
  "helmet",
  "boots",
  "accessory",
  "consumable",
  "resource",
  "quest_item",
]);

export const questStatusEnum = pgEnum("quest_status", [
  "available",
  "active",
  "completed",
  "failed",
]);

export const questTypeEnum = pgEnum("quest_type", [
  "kill",
  "collect",
  "explore",
  "delivery",
  "story",
]);

export const battleStatusEnum = pgEnum("battle_status", [
  "active",
  "victory",
  "defeat",
  "escaped",
]);

// ==================== PLAYERS ====================

export const players = pgTable(
  "players",
  {
    id: serial("id").primaryKey(),
    telegramId: bigint("telegram_id", { mode: "number" }).notNull().unique(),
    username: varchar("username", { length: 64 }),
    characterName: varchar("character_name", { length: 32 }).notNull(),
    
    // Core stats
    level: integer("level").notNull().default(1),
    xp: integer("xp").notNull().default(0),
    xpToNextLevel: integer("xp_to_next_level").notNull().default(100),
    
    // Health & Mana
    hp: integer("hp").notNull().default(100),
    maxHp: integer("max_hp").notNull().default(100),
    mp: integer("mp").notNull().default(50),
    maxMp: integer("max_mp").notNull().default(50),
    
    // Energy system
    energy: integer("energy").notNull().default(100),
    maxEnergy: integer("max_energy").notNull().default(100),
    lastEnergyUpdate: timestamp("last_energy_update").notNull().defaultNow(),
    
    // Currency
    currency: integer("currency").notNull().default(100),
    
    // Base stats
    attack: integer("attack").notNull().default(10),
    defense: integer("defense").notNull().default(5),
    agility: integer("agility").notNull().default(5),
    vitality: integer("vitality").notNull().default(10),
    luck: integer("luck").notNull().default(1),
    
    // Location
    currentLocationId: integer("current_location_id").notNull().default(1),
    
    // Timestamps
    createdAt: timestamp("created_at").notNull().defaultNow(),
    lastActiveAt: timestamp("last_active_at").notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("players_telegram_id_idx").on(table.telegramId),
  ]
);

// ==================== LOCATIONS ====================

export const locations = pgTable("locations", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 64 }).notNull(),
  description: text("description").notNull(),
  levelRequirement: integer("level_requirement").notNull().default(1),
  type: varchar("type", { length: 32 }).notNull().default("field"),
  icon: varchar("icon", { length: 16 }).notNull().default("🗺️"),
  
  // Connected locations (JSON array of location IDs)
  connectedLocations: jsonb("connected_locations").$type<number[]>().notNull().default([]),
  
  // Flags
  hasShop: boolean("has_shop").notNull().default(false),
  hasHealing: boolean("has_healing").notNull().default(false),
  hasMonsters: boolean("has_monsters").notNull().default(false),
  hasWork: boolean("has_work").notNull().default(false),
  
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ==================== MONSTERS ====================

export const monsters = pgTable(
  "monsters",
  {
    id: serial("id").primaryKey(),
    name: varchar("name", { length: 64 }).notNull(),
    description: text("description"),
    icon: varchar("icon", { length: 16 }).notNull().default("👹"),
    
    level: integer("level").notNull().default(1),
    hp: integer("hp").notNull().default(50),
    attack: integer("attack").notNull().default(8),
    defense: integer("defense").notNull().default(3),
    agility: integer("agility").notNull().default(3),
    
    xpReward: integer("xp_reward").notNull().default(10),
    currencyReward: integer("currency_reward").notNull().default(5),
    currencyRewardMax: integer("currency_reward_max").notNull().default(10),
    
    locationId: integer("location_id").notNull(),
    isBoss: boolean("is_boss").notNull().default(false),
    
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    index("monsters_location_idx").on(table.locationId),
  ]
);

// ==================== ITEMS ====================

export const items = pgTable("items", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 64 }).notNull(),
  description: text("description"),
  icon: varchar("icon", { length: 16 }).notNull().default("📦"),
  
  type: itemTypeEnum("type").notNull(),
  rarity: itemRarityEnum("rarity").notNull().default("common"),
  
  // Stats bonuses (for equipment)
  attackBonus: integer("attack_bonus").notNull().default(0),
  defenseBonus: integer("defense_bonus").notNull().default(0),
  agilityBonus: integer("agility_bonus").notNull().default(0),
  vitalityBonus: integer("vitality_bonus").notNull().default(0),
  luckBonus: integer("luck_bonus").notNull().default(0),
  hpBonus: integer("hp_bonus").notNull().default(0),
  mpBonus: integer("mp_bonus").notNull().default(0),
  
  // For consumables
  hpRestore: integer("hp_restore").notNull().default(0),
  mpRestore: integer("mp_restore").notNull().default(0),
  energyRestore: integer("energy_restore").notNull().default(0),
  
  // Economy
  buyPrice: integer("buy_price").notNull().default(0),
  sellPrice: integer("sell_price").notNull().default(0),
  
  stackLimit: integer("stack_limit").notNull().default(99),
  levelRequirement: integer("level_requirement").notNull().default(1),
  
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ==================== PLAYER INVENTORY ====================

export const playerInventory = pgTable(
  "player_inventory",
  {
    id: serial("id").primaryKey(),
    playerId: integer("player_id").notNull(),
    itemId: integer("item_id").notNull(),
    quantity: integer("quantity").notNull().default(1),
    
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    index("inventory_player_idx").on(table.playerId),
    uniqueIndex("inventory_player_item_idx").on(table.playerId, table.itemId),
  ]
);

// ==================== PLAYER EQUIPMENT ====================

export const playerEquipment = pgTable(
  "player_equipment",
  {
    id: serial("id").primaryKey(),
    playerId: integer("player_id").notNull().unique(),
    
    weaponId: integer("weapon_id"),
    armorId: integer("armor_id"),
    helmetId: integer("helmet_id"),
    bootsId: integer("boots_id"),
    accessoryId: integer("accessory_id"),
    
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("equipment_player_idx").on(table.playerId),
  ]
);

// ==================== BATTLES ====================

export const battles = pgTable(
  "battles",
  {
    id: serial("id").primaryKey(),
    playerId: integer("player_id").notNull(),
    monsterId: integer("monster_id").notNull(),
    
    status: battleStatusEnum("status").notNull().default("active"),
    
    playerHp: integer("player_hp").notNull(),
    monsterHp: integer("monster_hp").notNull(),
    monsterMaxHp: integer("monster_max_hp").notNull(),
    
    turn: integer("turn").notNull().default(1),
    battleLog: jsonb("battle_log").$type<string[]>().notNull().default([]),
    
    xpReward: integer("xp_reward").notNull().default(0),
    currencyReward: integer("currency_reward").notNull().default(0),
    
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    index("battles_player_idx").on(table.playerId),
    index("battles_status_idx").on(table.status),
  ]
);

// ==================== LOOT TABLES ====================

export const lootTables = pgTable(
  "loot_tables",
  {
    id: serial("id").primaryKey(),
    monsterId: integer("monster_id").notNull(),
    itemId: integer("item_id").notNull(),
    
    dropChance: real("drop_chance").notNull().default(0.1), // 0.0 to 1.0
    minQuantity: integer("min_quantity").notNull().default(1),
    maxQuantity: integer("max_quantity").notNull().default(1),
    
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    index("loot_monster_idx").on(table.monsterId),
  ]
);

// ==================== QUESTS ====================

export const quests = pgTable("quests", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 128 }).notNull(),
  description: text("description").notNull(),
  
  type: questTypeEnum("type").notNull(),
  levelRequirement: integer("level_requirement").notNull().default(1),
  
  // Objectives (JSON)
  objectives: jsonb("objectives").$type<{
    type: string;
    targetId?: number;
    targetName?: string;
    required: number;
  }[]>().notNull(),
  
  // Rewards
  xpReward: integer("xp_reward").notNull().default(0),
  currencyReward: integer("currency_reward").notNull().default(0),
  itemRewards: jsonb("item_rewards").$type<{ itemId: number; quantity: number }[]>().notNull().default([]),
  
  locationId: integer("location_id"),
  isRepeatable: boolean("is_repeatable").notNull().default(false),
  
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ==================== PLAYER QUESTS ====================

export const playerQuests = pgTable(
  "player_quests",
  {
    id: serial("id").primaryKey(),
    playerId: integer("player_id").notNull(),
    questId: integer("quest_id").notNull(),
    
    status: questStatusEnum("status").notNull().default("active"),
    progress: jsonb("progress").$type<{ [key: string]: number }>().notNull().default({}),
    
    startedAt: timestamp("started_at").notNull().defaultNow(),
    completedAt: timestamp("completed_at"),
  },
  (table) => [
    index("player_quests_player_idx").on(table.playerId),
    index("player_quests_status_idx").on(table.status),
  ]
);

// ==================== SHOPS ====================

export const shops = pgTable("shops", {
  id: serial("id").primaryKey(),
  locationId: integer("location_id").notNull(),
  name: varchar("name", { length: 64 }).notNull(),
  description: text("description"),
  icon: varchar("icon", { length: 16 }).notNull().default("🏪"),
  
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const shopItems = pgTable(
  "shop_items",
  {
    id: serial("id").primaryKey(),
    shopId: integer("shop_id").notNull(),
    itemId: integer("item_id").notNull(),
    
    stock: integer("stock"), // null = unlimited
    priceMultiplier: real("price_multiplier").notNull().default(1.0),
    
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    index("shop_items_shop_idx").on(table.shopId),
  ]
);

// ==================== WORK ACTIVITIES ====================

export const workActivities = pgTable("work_activities", {
  id: serial("id").primaryKey(),
  locationId: integer("location_id").notNull(),
  name: varchar("name", { length: 64 }).notNull(),
  description: text("description"),
  icon: varchar("icon", { length: 16 }).notNull().default("⚒️"),
  
  energyCost: integer("energy_cost").notNull().default(10),
  cooldownSeconds: integer("cooldown_seconds").notNull().default(300),
  levelRequirement: integer("level_requirement").notNull().default(1),
  
  xpReward: integer("xp_reward").notNull().default(5),
  currencyRewardMin: integer("currency_reward_min").notNull().default(5),
  currencyRewardMax: integer("currency_reward_max").notNull().default(15),
  
  // Possible item drops (JSON)
  possibleDrops: jsonb("possible_drops").$type<{
    itemId: number;
    chance: number;
    minQty: number;
    maxQty: number;
  }[]>().notNull().default([]),
  
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ==================== PLAYER COOLDOWNS ====================

export const playerCooldowns = pgTable(
  "player_cooldowns",
  {
    id: serial("id").primaryKey(),
    playerId: integer("player_id").notNull(),
    activityType: varchar("activity_type", { length: 32 }).notNull(),
    activityId: integer("activity_id"),
    
    expiresAt: timestamp("expires_at").notNull(),
    
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    index("cooldowns_player_idx").on(table.playerId),
    index("cooldowns_expires_idx").on(table.expiresAt),
  ]
);

// ==================== ACHIEVEMENTS ====================

export const achievements = pgTable("achievements", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 64 }).notNull(),
  description: text("description").notNull(),
  icon: varchar("icon", { length: 16 }).notNull().default("🏆"),
  
  // Condition (JSON)
  condition: jsonb("condition").$type<{
    type: string;
    target?: string;
    value: number;
  }>().notNull(),
  
  // Rewards
  xpReward: integer("xp_reward").notNull().default(0),
  currencyReward: integer("currency_reward").notNull().default(0),
  
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const playerAchievements = pgTable(
  "player_achievements",
  {
    id: serial("id").primaryKey(),
    playerId: integer("player_id").notNull(),
    achievementId: integer("achievement_id").notNull(),
    
    unlockedAt: timestamp("unlocked_at").notNull().defaultNow(),
  },
  (table) => [
    index("player_achievements_player_idx").on(table.playerId),
    uniqueIndex("player_achievements_unique_idx").on(table.playerId, table.achievementId),
  ]
);

// ==================== PLAYER STATISTICS ====================

export const playerStats = pgTable(
  "player_stats",
  {
    id: serial("id").primaryKey(),
    playerId: integer("player_id").notNull().unique(),
    
    monstersKilled: integer("monsters_killed").notNull().default(0),
    bossesKilled: integer("bosses_killed").notNull().default(0),
    questsCompleted: integer("quests_completed").notNull().default(0),
    totalDamageDealt: bigint("total_damage_dealt", { mode: "number" }).notNull().default(0),
    totalDamageTaken: bigint("total_damage_taken", { mode: "number" }).notNull().default(0),
    totalCurrencyEarned: bigint("total_currency_earned", { mode: "number" }).notNull().default(0),
    totalCurrencySpent: bigint("total_currency_spent", { mode: "number" }).notNull().default(0),
    battlesWon: integer("battles_won").notNull().default(0),
    battlesLost: integer("battles_lost").notNull().default(0),
    battlesEscaped: integer("battles_escaped").notNull().default(0),
    itemsCollected: integer("items_collected").notNull().default(0),
    workCompleted: integer("work_completed").notNull().default(0),
    
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("player_stats_player_idx").on(table.playerId),
  ]
);

// ==================== RELATIONS ====================

export const playersRelations = relations(players, ({ one, many }) => ({
  equipment: one(playerEquipment, {
    fields: [players.id],
    references: [playerEquipment.playerId],
  }),
  stats: one(playerStats, {
    fields: [players.id],
    references: [playerStats.playerId],
  }),
  inventory: many(playerInventory),
  quests: many(playerQuests),
  battles: many(battles),
  achievements: many(playerAchievements),
  cooldowns: many(playerCooldowns),
  currentLocation: one(locations, {
    fields: [players.currentLocationId],
    references: [locations.id],
  }),
}));

export const locationsRelations = relations(locations, ({ many }) => ({
  monsters: many(monsters),
  shops: many(shops),
  workActivities: many(workActivities),
}));

export const monstersRelations = relations(monsters, ({ one, many }) => ({
  location: one(locations, {
    fields: [monsters.locationId],
    references: [locations.id],
  }),
  lootTable: many(lootTables),
}));

export const itemsRelations = relations(items, ({ many }) => ({
  inventoryEntries: many(playerInventory),
  lootEntries: many(lootTables),
  shopEntries: many(shopItems),
}));

export const playerInventoryRelations = relations(playerInventory, ({ one }) => ({
  player: one(players, {
    fields: [playerInventory.playerId],
    references: [players.id],
  }),
  item: one(items, {
    fields: [playerInventory.itemId],
    references: [items.id],
  }),
}));

export const battlesRelations = relations(battles, ({ one }) => ({
  player: one(players, {
    fields: [battles.playerId],
    references: [players.id],
  }),
  monster: one(monsters, {
    fields: [battles.monsterId],
    references: [monsters.id],
  }),
}));

export const questsRelations = relations(quests, ({ one, many }) => ({
  location: one(locations, {
    fields: [quests.locationId],
    references: [locations.id],
  }),
  playerQuests: many(playerQuests),
}));

export const playerQuestsRelations = relations(playerQuests, ({ one }) => ({
  player: one(players, {
    fields: [playerQuests.playerId],
    references: [players.id],
  }),
  quest: one(quests, {
    fields: [playerQuests.questId],
    references: [quests.id],
  }),
}));

export const shopsRelations = relations(shops, ({ one, many }) => ({
  location: one(locations, {
    fields: [shops.locationId],
    references: [locations.id],
  }),
  items: many(shopItems),
}));

export const shopItemsRelations = relations(shopItems, ({ one }) => ({
  shop: one(shops, {
    fields: [shopItems.shopId],
    references: [shops.id],
  }),
  item: one(items, {
    fields: [shopItems.itemId],
    references: [items.id],
  }),
}));

export const workActivitiesRelations = relations(workActivities, ({ one }) => ({
  location: one(locations, {
    fields: [workActivities.locationId],
    references: [locations.id],
  }),
}));

export const achievementsRelations = relations(achievements, ({ many }) => ({
  playerAchievements: many(playerAchievements),
}));

export const playerAchievementsRelations = relations(playerAchievements, ({ one }) => ({
  player: one(players, {
    fields: [playerAchievements.playerId],
    references: [players.id],
  }),
  achievement: one(achievements, {
    fields: [playerAchievements.achievementId],
    references: [achievements.id],
  }),
}));

export const lootTablesRelations = relations(lootTables, ({ one }) => ({
  monster: one(monsters, {
    fields: [lootTables.monsterId],
    references: [monsters.id],
  }),
  item: one(items, {
    fields: [lootTables.itemId],
    references: [items.id],
  }),
}));

export const playerCooldownsRelations = relations(playerCooldowns, ({ one }) => ({
  player: one(players, {
    fields: [playerCooldowns.playerId],
    references: [players.id],
  }),
}));
