import { db } from "@/db";
import {
  battles,
  monsters,
  players,
  playerStats,
  playerInventory,
  items,
  lootTables,
} from "@/db/schema";
import { eq, and, sql } from "drizzle-orm";
import {
  GAME_CONFIG,
  calculateDamage,
  rollCritical,
  rollEscape,
} from "@/lib/config";
import { PlayerService } from "./player.service";

export type BattleAction = "attack" | "defend" | "escape" | "use_item";

export interface BattleResult {
  battle: {
    id: number;
    playerId: number;
    monsterId: number;
    status: "active" | "victory" | "defeat" | "escaped";
    playerHp: number;
    playerMaxHp: number;
    monsterHp: number;
    monsterMaxHp: number;
    turn: number;
    battleLog: string[];
  };
  monster: {
    id: number;
    name: string;
    icon: string;
    level: number;
    attack: number;
    defense: number;
  };
  rewards?: {
    xp: number;
    currency: number;
    items: { id: number; name: string; icon: string; quantity: number }[];
  };
  playerLeveledUp?: boolean;
  newPlayerLevel?: number;
}

export class BattleService {
  /**
   * Get active battle for player
   */
  static async getActiveBattle(playerId: number): Promise<BattleResult | null> {
    const [battle] = await db
      .select()
      .from(battles)
      .where(
        and(
          eq(battles.playerId, playerId),
          eq(battles.status, "active")
        )
      )
      .limit(1);

    if (!battle) return null;

    const [monster] = await db
      .select()
      .from(monsters)
      .where(eq(monsters.id, battle.monsterId))
      .limit(1);

    if (!monster) return null;

    const player = await PlayerService.getById(playerId);
    if (!player) return null;

    return {
      battle: {
        id: battle.id,
        playerId: battle.playerId,
        monsterId: battle.monsterId,
        status: battle.status,
        playerHp: battle.playerHp,
        playerMaxHp: player.maxHp,
        monsterHp: battle.monsterHp,
        monsterMaxHp: battle.monsterMaxHp,
        turn: battle.turn,
        battleLog: battle.battleLog || [],
      },
      monster: {
        id: monster.id,
        name: monster.name,
        icon: monster.icon,
        level: monster.level,
        attack: monster.attack,
        defense: monster.defense,
      },
    };
  }

  /**
   * Start a new battle
   */
  static async startBattle(
    playerId: number,
    monsterId: number
  ): Promise<BattleResult | { error: string }> {
    // Check for existing active battle
    const existingBattle = await this.getActiveBattle(playerId);
    if (existingBattle) {
      return { error: "You already have an active battle" };
    }

    // Get player
    const player = await PlayerService.getWithStats(playerId);
    if (!player) {
      return { error: "Player not found" };
    }

    // Check player HP
    if (player.hp <= 0) {
      return { error: "You need to heal before starting a battle" };
    }

    // Get monster
    const [monster] = await db
      .select()
      .from(monsters)
      .where(eq(monsters.id, monsterId))
      .limit(1);

    if (!monster) {
      return { error: "Monster not found" };
    }

    // Check if monster is in player's current location
    if (monster.locationId !== player.currentLocationId) {
      return { error: "This monster is not in your current location" };
    }

    // Create battle
    const [newBattle] = await db
      .insert(battles)
      .values({
        playerId,
        monsterId,
        status: "active",
        playerHp: player.hp,
        monsterHp: monster.hp,
        monsterMaxHp: monster.hp,
        turn: 1,
        battleLog: [`⚔️ Battle started against ${monster.name}!`],
      })
      .returning();

    return {
      battle: {
        id: newBattle.id,
        playerId: newBattle.playerId,
        monsterId: newBattle.monsterId,
        status: newBattle.status,
        playerHp: newBattle.playerHp,
        playerMaxHp: player.maxHp,
        monsterHp: newBattle.monsterHp,
        monsterMaxHp: newBattle.monsterMaxHp,
        turn: newBattle.turn,
        battleLog: newBattle.battleLog || [],
      },
      monster: {
        id: monster.id,
        name: monster.name,
        icon: monster.icon,
        level: monster.level,
        attack: monster.attack,
        defense: monster.defense,
      },
    };
  }

  /**
   * Process battle action
   */
  static async processAction(
    playerId: number,
    action: BattleAction,
    itemId?: number
  ): Promise<BattleResult | { error: string }> {
    // Get active battle
    const [battle] = await db
      .select()
      .from(battles)
      .where(
        and(
          eq(battles.playerId, playerId),
          eq(battles.status, "active")
        )
      )
      .limit(1);

    if (!battle) {
      return { error: "No active battle found" };
    }

    // Get player with stats
    const player = await PlayerService.getWithStats(playerId);
    if (!player) {
      return { error: "Player not found" };
    }

    // Get monster
    const [monster] = await db
      .select()
      .from(monsters)
      .where(eq(monsters.id, battle.monsterId))
      .limit(1);

    if (!monster) {
      return { error: "Monster not found" };
    }

    const battleLog = [...(battle.battleLog || [])];
    let playerHp = battle.playerHp;
    let monsterHp = battle.monsterHp;
    let status = battle.status;
    let isDefending = false;

    // Process player action
    switch (action) {
      case "attack": {
        const isCrit = rollCritical(player.totalLuck);
        const damage = calculateDamage(
          player.totalAttack,
          monster.defense,
          isCrit
        );
        monsterHp = Math.max(0, monsterHp - damage);

        if (isCrit) {
          battleLog.push(`💥 CRITICAL HIT! You dealt ${damage} damage to ${monster.name}!`);
        } else {
          battleLog.push(`⚔️ You attacked ${monster.name} for ${damage} damage.`);
        }

        // Update player stats
        await db
          .update(playerStats)
          .set({
            totalDamageDealt: sql`${playerStats.totalDamageDealt} + ${damage}`,
          })
          .where(eq(playerStats.playerId, playerId));
        break;
      }

      case "defend": {
        isDefending = true;
        battleLog.push(`🛡️ You take a defensive stance.`);
        break;
      }

      case "escape": {
        const escaped = rollEscape(player.totalAgility, monster.agility);
        if (escaped) {
          status = "escaped";
          battleLog.push(`🏃 You successfully escaped from ${monster.name}!`);

          // Update stats
          await db
            .update(playerStats)
            .set({
              battlesEscaped: sql`${playerStats.battlesEscaped} + 1`,
            })
            .where(eq(playerStats.playerId, playerId));
        } else {
          battleLog.push(`🏃 You tried to escape but ${monster.name} blocked your path!`);
        }
        break;
      }

      case "use_item": {
        if (!itemId) {
          return { error: "No item specified" };
        }
        // TODO: Implement item usage in battle
        battleLog.push(`🎒 Item usage not yet implemented.`);
        break;
      }
    }

    // Check if monster is defeated
    if (monsterHp <= 0 && status === "active") {
      status = "victory";
      battleLog.push(`🎉 Victory! You defeated ${monster.name}!`);
    }

    // Monster's turn (if battle is still active and player didn't escape)
    if (status === "active" && monsterHp > 0) {
      const monsterCrit = Math.random() < 0.05;
      let monsterDamage = calculateDamage(
        monster.attack,
        player.totalDefense,
        monsterCrit
      );

      // Apply defense reduction
      if (isDefending) {
        monsterDamage = Math.floor(monsterDamage * GAME_CONFIG.DEFEND_DAMAGE_REDUCTION);
        battleLog.push(`🛡️ Your defense reduced the incoming damage!`);
      }

      playerHp = Math.max(0, playerHp - monsterDamage);

      if (monsterCrit) {
        battleLog.push(`💥 ${monster.name} landed a CRITICAL HIT for ${monsterDamage} damage!`);
      } else {
        battleLog.push(`👹 ${monster.name} attacked you for ${monsterDamage} damage.`);
      }

      // Update player stats
      await db
        .update(playerStats)
        .set({
          totalDamageTaken: sql`${playerStats.totalDamageTaken} + ${monsterDamage}`,
        })
        .where(eq(playerStats.playerId, playerId));

      // Check if player is defeated
      if (playerHp <= 0) {
        status = "defeat";
        battleLog.push(`💀 You were defeated by ${monster.name}...`);
      }
    }

    // Update battle record
    await db
      .update(battles)
      .set({
        playerHp,
        monsterHp,
        status,
        turn: battle.turn + 1,
        battleLog,
        updatedAt: new Date(),
      })
      .where(eq(battles.id, battle.id));

    // Update player HP in database
    await db
      .update(players)
      .set({
        hp: playerHp,
        lastActiveAt: new Date(),
      })
      .where(eq(players.id, playerId));

    // Handle battle end
    let rewards = undefined;
    let playerLeveledUp = false;
    let newPlayerLevel = undefined;

    if (status === "victory") {
      rewards = await this.processVictory(playerId, battle.id, monster);
      
      // Check if player leveled up
      const updatedPlayer = await PlayerService.getById(playerId);
      if (updatedPlayer && updatedPlayer.level > player.level) {
        playerLeveledUp = true;
        newPlayerLevel = updatedPlayer.level;
      }
    } else if (status === "defeat") {
      await this.processDefeat(playerId, battle.id);
    }

    return {
      battle: {
        id: battle.id,
        playerId: battle.playerId,
        monsterId: battle.monsterId,
        status,
        playerHp,
        playerMaxHp: player.maxHp,
        monsterHp,
        monsterMaxHp: battle.monsterMaxHp,
        turn: battle.turn + 1,
        battleLog,
      },
      monster: {
        id: monster.id,
        name: monster.name,
        icon: monster.icon,
        level: monster.level,
        attack: monster.attack,
        defense: monster.defense,
      },
      rewards,
      playerLeveledUp,
      newPlayerLevel,
    };
  }

  /**
   * Process victory rewards
   */
  private static async processVictory(
    playerId: number,
    battleId: number,
    monster: typeof monsters.$inferSelect
  ): Promise<{ xp: number; currency: number; items: { id: number; name: string; icon: string; quantity: number }[] }> {
    // Use transaction for atomic reward distribution
    return await db.transaction(async (tx) => {
      // Check if rewards already given (prevent double reward)
      const [existingBattle] = await tx
        .select()
        .from(battles)
        .where(eq(battles.id, battleId))
        .limit(1);

      if (existingBattle.xpReward > 0) {
        // Rewards already given, return existing rewards
        return {
          xp: existingBattle.xpReward,
          currency: existingBattle.currencyReward,
          items: [],
        };
      }

      // Calculate rewards
      const xpReward = monster.xpReward;
      const currencyReward =
        monster.currencyReward +
        Math.floor(Math.random() * (monster.currencyRewardMax - monster.currencyReward + 1));

      // Add XP
      const xpResult = await PlayerService.addXp(playerId, xpReward);

      // Add currency
      await tx
        .update(players)
        .set({
          currency: sql`${players.currency} + ${currencyReward}`,
        })
        .where(eq(players.id, playerId));

      // Update player stats
      await tx
        .update(playerStats)
        .set({
          monstersKilled: sql`${playerStats.monstersKilled} + 1`,
          battlesWon: sql`${playerStats.battlesWon} + 1`,
          totalCurrencyEarned: sql`${playerStats.totalCurrencyEarned} + ${currencyReward}`,
          ...(monster.isBoss ? { bossesKilled: sql`${playerStats.bossesKilled} + 1` } : {}),
        })
        .where(eq(playerStats.playerId, playerId));

      // Process loot drops
      const droppedItems: { id: number; name: string; icon: string; quantity: number }[] = [];
      
      const lootEntries = await tx
        .select()
        .from(lootTables)
        .where(eq(lootTables.monsterId, monster.id));

      for (const loot of lootEntries) {
        if (Math.random() < loot.dropChance) {
          const quantity =
            loot.minQuantity +
            Math.floor(Math.random() * (loot.maxQuantity - loot.minQuantity + 1));

          // Get item info
          const [item] = await tx
            .select()
            .from(items)
            .where(eq(items.id, loot.itemId))
            .limit(1);

          if (item) {
            // Add to inventory (with stacking)
            const [existing] = await tx
              .select()
              .from(playerInventory)
              .where(
                and(
                  eq(playerInventory.playerId, playerId),
                  eq(playerInventory.itemId, item.id)
                )
              )
              .limit(1);

            if (existing) {
              const newQty = Math.min(
                existing.quantity + quantity,
                item.stackLimit
              );
              await tx
                .update(playerInventory)
                .set({
                  quantity: newQty,
                  updatedAt: new Date(),
                })
                .where(eq(playerInventory.id, existing.id));
            } else {
              await tx
                .insert(playerInventory)
                .values({
                  playerId,
                  itemId: item.id,
                  quantity,
                });
            }

            droppedItems.push({
              id: item.id,
              name: item.name,
              icon: item.icon,
              quantity,
            });

            // Update items collected stat
            await tx
              .update(playerStats)
              .set({
                itemsCollected: sql`${playerStats.itemsCollected} + ${quantity}`,
              })
              .where(eq(playerStats.playerId, playerId));
          }
        }
      }

      // Mark rewards as given
      await tx
        .update(battles)
        .set({
          xpReward: xpReward,
          currencyReward: currencyReward,
        })
        .where(eq(battles.id, battleId));

      return {
        xp: xpReward,
        currency: currencyReward,
        items: droppedItems,
      };
    });
  }

  /**
   * Process defeat
   */
  private static async processDefeat(
    playerId: number,
    battleId: number
  ): Promise<void> {
    await db
      .update(playerStats)
      .set({
        battlesLost: sql`${playerStats.battlesLost} + 1`,
      })
      .where(eq(playerStats.playerId, playerId));
  }

  /**
   * Abandon active battle (forfeit)
   */
  static async abandonBattle(playerId: number): Promise<boolean> {
    const result = await db
      .update(battles)
      .set({
        status: "defeat",
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(battles.playerId, playerId),
          eq(battles.status, "active")
        )
      )
      .returning();

    if (result.length > 0) {
      await db
        .update(playerStats)
        .set({
          battlesLost: sql`${playerStats.battlesLost} + 1`,
        })
        .where(eq(playerStats.playerId, playerId));
      return true;
    }

    return false;
  }
}
