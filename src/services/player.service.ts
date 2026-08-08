import { db } from "@/db";
import { 
  players, 
  playerEquipment, 
  playerStats, 
  items
} from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import { 
  GAME_CONFIG, 
  calculateXpForLevel, 
  calculateStatsForLevel 
} from "@/lib/config";
import type { Equipment, Item } from "@/lib/types";

// Player type from database
type DbPlayer = typeof players.$inferSelect;

// Player with computed stats
export interface PlayerWithStats extends DbPlayer {
  totalAttack: number;
  totalDefense: number;
  totalAgility: number;
  totalVitality: number;
  totalLuck: number;
  totalMaxHp: number;
  totalMaxMp: number;
}

export class PlayerService {
  /**
   * Get player by Telegram ID
   */
  static async getByTelegramId(telegramId: number): Promise<DbPlayer | null> {
    const result = await db
      .select()
      .from(players)
      .where(eq(players.telegramId, telegramId))
      .limit(1);
    
    return result[0] || null;
  }
  
  /**
   * Get player by ID
   */
  static async getById(playerId: number): Promise<DbPlayer | null> {
    const result = await db
      .select()
      .from(players)
      .where(eq(players.id, playerId))
      .limit(1);
    
    return result[0] || null;
  }
  
  /**
   * Create a new player
   */
  static async create(
    telegramId: number,
    characterName: string,
    username?: string
  ): Promise<DbPlayer> {
    // Start a transaction to create player and related records
    const result = await db.transaction(async (tx) => {
      // Create player
      const [newPlayer] = await tx
        .insert(players)
        .values({
          telegramId,
          characterName,
          username: username || null,
          level: 1,
          xp: 0,
          xpToNextLevel: GAME_CONFIG.BASE_XP_REQUIREMENT,
          hp: 100,
          maxHp: 100,
          mp: 50,
          maxMp: 50,
          energy: GAME_CONFIG.MAX_ENERGY,
          maxEnergy: GAME_CONFIG.MAX_ENERGY,
          currency: GAME_CONFIG.STARTING_CURRENCY,
          attack: 10,
          defense: 5,
          agility: 5,
          vitality: 10,
          luck: 1,
          currentLocationId: GAME_CONFIG.STARTING_LOCATION_ID,
        })
        .returning();
      
      // Create equipment record
      await tx.insert(playerEquipment).values({
        playerId: newPlayer.id,
      });
      
      // Create stats record
      await tx.insert(playerStats).values({
        playerId: newPlayer.id,
      });
      
      return newPlayer;
    });
    
    return result;
  }
  
  /**
   * Get player equipment
   */
  static async getEquipment(playerId: number): Promise<Equipment> {
    const [equip] = await db
      .select()
      .from(playerEquipment)
      .where(eq(playerEquipment.playerId, playerId))
      .limit(1);
    
    if (!equip) {
      return {
        weapon: null,
        armor: null,
        helmet: null,
        boots: null,
        accessory: null,
      };
    }
    
    const equipment: Equipment = {
      weapon: null,
      armor: null,
      helmet: null,
      boots: null,
      accessory: null,
    };
    
    // Fetch each equipped item
    const itemIds = [
      equip.weaponId,
      equip.armorId,
      equip.helmetId,
      equip.bootsId,
      equip.accessoryId,
    ].filter((id): id is number => id !== null);
    
    if (itemIds.length > 0) {
      const equippedItems = await db
        .select()
        .from(items)
        .where(
          itemIds.length === 1 
            ? eq(items.id, itemIds[0]) 
            : eq(items.id, itemIds[0])
        );
      
      // Map items to slots
      for (const item of equippedItems) {
        if (item.id === equip.weaponId) equipment.weapon = item as Item;
        if (item.id === equip.armorId) equipment.armor = item as Item;
        if (item.id === equip.helmetId) equipment.helmet = item as Item;
        if (item.id === equip.bootsId) equipment.boots = item as Item;
        if (item.id === equip.accessoryId) equipment.accessory = item as Item;
      }
    }
    
    return equipment;
  }
  
  /**
   * Get player with total stats (including equipment bonuses)
   */
  static async getWithStats(playerId: number): Promise<PlayerWithStats | null> {
    const player = await this.getById(playerId);
    if (!player) return null;
    
    const equipment = await this.getEquipment(playerId);
    
    // Calculate equipment bonuses
    let attackBonus = 0;
    let defenseBonus = 0;
    let agilityBonus = 0;
    let vitalityBonus = 0;
    let luckBonus = 0;
    let hpBonus = 0;
    let mpBonus = 0;
    
    const equippedItems = [
      equipment.weapon,
      equipment.armor,
      equipment.helmet,
      equipment.boots,
      equipment.accessory,
    ];
    
    for (const item of equippedItems) {
      if (item) {
        attackBonus += item.attackBonus;
        defenseBonus += item.defenseBonus;
        agilityBonus += item.agilityBonus;
        vitalityBonus += item.vitalityBonus;
        luckBonus += item.luckBonus;
        hpBonus += item.hpBonus;
        mpBonus += item.mpBonus;
      }
    }
    
    return {
      ...player,
      totalAttack: player.attack + attackBonus,
      totalDefense: player.defense + defenseBonus,
      totalAgility: player.agility + agilityBonus,
      totalVitality: player.vitality + vitalityBonus,
      totalLuck: player.luck + luckBonus,
      totalMaxHp: player.maxHp + hpBonus + vitalityBonus * 5,
      totalMaxMp: player.maxMp + mpBonus,
    };
  }
  
  /**
   * Add XP to player and handle level ups
   */
  static async addXp(playerId: number, amount: number): Promise<{
    newXp: number;
    newLevel: number;
    leveledUp: boolean;
  }> {
    const player = await this.getById(playerId);
    if (!player) throw new Error("Player not found");
    
    let currentXp = player.xp + amount;
    let currentLevel = player.level;
    let xpToNext = player.xpToNextLevel;
    let leveledUp = false;
    
    // Check for level ups
    while (currentXp >= xpToNext && currentLevel < GAME_CONFIG.MAX_LEVEL) {
      currentXp -= xpToNext;
      currentLevel++;
      xpToNext = calculateXpForLevel(currentLevel + 1);
      leveledUp = true;
    }
    
    // Calculate new stats if leveled up
    const newStats = calculateStatsForLevel(currentLevel);
    
    // Update player
    await db
      .update(players)
      .set({
        xp: currentXp,
        level: currentLevel,
        xpToNextLevel: xpToNext,
        ...(leveledUp
          ? {
              maxHp: newStats.maxHp,
              hp: newStats.maxHp,
              maxMp: newStats.maxMp,
              mp: newStats.maxMp,
              attack: newStats.attack,
              defense: newStats.defense,
              energy: GAME_CONFIG.ENERGY_FULL_REGEN_ON_LEVEL_UP
                ? GAME_CONFIG.MAX_ENERGY
                : player.energy,
            }
          : {}),
        lastActiveAt: new Date(),
      })
      .where(eq(players.id, playerId));
    
    return {
      newXp: currentXp,
      newLevel: currentLevel,
      leveledUp,
    };
  }
  
  /**
   * Add currency to player
   */
  static async addCurrency(playerId: number, amount: number): Promise<number> {
    const [updated] = await db
      .update(players)
      .set({
        currency: sql`${players.currency} + ${amount}`,
        lastActiveAt: new Date(),
      })
      .where(eq(players.id, playerId))
      .returning({ currency: players.currency });
    
    // Update stats
    if (amount > 0) {
      await db
        .update(playerStats)
        .set({
          totalCurrencyEarned: sql`${playerStats.totalCurrencyEarned} + ${amount}`,
        })
        .where(eq(playerStats.playerId, playerId));
    }
    
    return updated?.currency || 0;
  }
  
  /**
   * Spend currency (with validation)
   */
  static async spendCurrency(playerId: number, amount: number): Promise<boolean> {
    const player = await this.getById(playerId);
    if (!player || player.currency < amount) return false;
    
    await db
      .update(players)
      .set({
        currency: sql`${players.currency} - ${amount}`,
        lastActiveAt: new Date(),
      })
      .where(eq(players.id, playerId));
    
    // Update stats
    await db
      .update(playerStats)
      .set({
        totalCurrencySpent: sql`${playerStats.totalCurrencySpent} + ${amount}`,
      })
      .where(eq(playerStats.playerId, playerId));
    
    return true;
  }
  
  /**
   * Update player HP
   */
  static async updateHp(playerId: number, newHp: number): Promise<void> {
    const player = await this.getById(playerId);
    if (!player) return;
    
    const clampedHp = Math.max(0, Math.min(newHp, player.maxHp));
    
    await db
      .update(players)
      .set({
        hp: clampedHp,
        lastActiveAt: new Date(),
      })
      .where(eq(players.id, playerId));
  }
  
  /**
   * Heal player
   */
  static async heal(playerId: number, amount: number): Promise<number> {
    const player = await this.getById(playerId);
    if (!player) return 0;
    
    const newHp = Math.min(player.hp + amount, player.maxHp);
    const actualHeal = newHp - player.hp;
    
    await this.updateHp(playerId, newHp);
    
    return actualHeal;
  }
  
  /**
   * Use energy
   */
  static async useEnergy(playerId: number, amount: number): Promise<boolean> {
    // First, regenerate energy based on time passed
    await this.regenerateEnergy(playerId);
    
    const player = await this.getById(playerId);
    if (!player || player.energy < amount) return false;
    
    await db
      .update(players)
      .set({
        energy: player.energy - amount,
        lastActiveAt: new Date(),
      })
      .where(eq(players.id, playerId));
    
    return true;
  }
  
  /**
   * Regenerate energy based on time passed
   */
  static async regenerateEnergy(playerId: number): Promise<number> {
    const player = await this.getById(playerId);
    if (!player) return 0;
    
    const now = new Date();
    const lastUpdate = new Date(player.lastEnergyUpdate);
    const minutesPassed = Math.floor((now.getTime() - lastUpdate.getTime()) / 60000);
    
    if (minutesPassed <= 0 || player.energy >= player.maxEnergy) return player.energy;
    
    const energyToAdd = minutesPassed * GAME_CONFIG.ENERGY_REGEN_PER_MINUTE;
    const newEnergy = Math.min(player.energy + energyToAdd, player.maxEnergy);
    
    await db
      .update(players)
      .set({
        energy: newEnergy,
        lastEnergyUpdate: now,
      })
      .where(eq(players.id, playerId));
    
    return newEnergy;
  }
  
  /**
   * Move player to new location
   */
  static async moveToLocation(playerId: number, locationId: number): Promise<boolean> {
    await db
      .update(players)
      .set({
        currentLocationId: locationId,
        lastActiveAt: new Date(),
      })
      .where(eq(players.id, playerId));
    
    return true;
  }
  
  /**
   * Get player statistics
   */
  static async getStatistics(playerId: number) {
    const [stats] = await db
      .select()
      .from(playerStats)
      .where(eq(playerStats.playerId, playerId))
      .limit(1);
    
    return stats || null;
  }
  
  /**
   * Update last active timestamp
   */
  static async updateLastActive(playerId: number): Promise<void> {
    await db
      .update(players)
      .set({ lastActiveAt: new Date() })
      .where(eq(players.id, playerId));
  }
}
