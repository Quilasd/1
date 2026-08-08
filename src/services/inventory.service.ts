import { db } from "@/db";
import {
  playerInventory,
  items,
  playerEquipment,
  players,
} from "@/db/schema";
import { eq, and, sql } from "drizzle-orm";
import type { ItemType, ItemRarity } from "@/lib/types";

export interface InventoryItem {
  id: number;
  itemId: number;
  quantity: number;
  item: {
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
  };
}

export class InventoryService {
  /**
   * Get player inventory with item details
   */
  static async getInventory(
    playerId: number,
    category?: string
  ): Promise<InventoryItem[]> {
    const result = await db
      .select({
        id: playerInventory.id,
        itemId: playerInventory.itemId,
        quantity: playerInventory.quantity,
        item: items,
      })
      .from(playerInventory)
      .innerJoin(items, eq(playerInventory.itemId, items.id))
      .where(eq(playerInventory.playerId, playerId));

    // Filter by category if specified
    if (category && category !== "all") {
      const categoryMap: Record<string, string[]> = {
        equipment: ["weapon", "armor", "helmet", "boots", "accessory"],
        weapon: ["weapon"],
        armor: ["armor"],
        helmet: ["helmet"],
        boots: ["boots"],
        accessory: ["accessory"],
        consumable: ["consumable"],
        resource: ["resource"],
        quest_item: ["quest_item"],
      };

      const types = categoryMap[category];
      if (types) {
        return result.filter((inv) => types.includes(inv.item.type)) as InventoryItem[];
      }
    }

    return result as InventoryItem[];
  }

  /**
   * Add item to player inventory (with stacking)
   */
  static async addItem(
    playerId: number,
    itemId: number,
    quantity: number = 1
  ): Promise<{ success: boolean; newQuantity: number }> {
    // Get item info for stack limit
    const [item] = await db
      .select()
      .from(items)
      .where(eq(items.id, itemId))
      .limit(1);

    if (!item) {
      return { success: false, newQuantity: 0 };
    }

    // Check existing inventory entry
    const [existing] = await db
      .select()
      .from(playerInventory)
      .where(
        and(
          eq(playerInventory.playerId, playerId),
          eq(playerInventory.itemId, itemId)
        )
      )
      .limit(1);

    if (existing) {
      const newQty = Math.min(existing.quantity + quantity, item.stackLimit);
      await db
        .update(playerInventory)
        .set({
          quantity: newQty,
          updatedAt: new Date(),
        })
        .where(eq(playerInventory.id, existing.id));

      return { success: true, newQuantity: newQty };
    } else {
      await db.insert(playerInventory).values({
        playerId,
        itemId,
        quantity: Math.min(quantity, item.stackLimit),
      });

      return { success: true, newQuantity: Math.min(quantity, item.stackLimit) };
    }
  }

  /**
   * Remove item from inventory
   */
  static async removeItem(
    playerId: number,
    itemId: number,
    quantity: number = 1
  ): Promise<{ success: boolean; remainingQuantity: number }> {
    const [existing] = await db
      .select()
      .from(playerInventory)
      .where(
        and(
          eq(playerInventory.playerId, playerId),
          eq(playerInventory.itemId, itemId)
        )
      )
      .limit(1);

    if (!existing || existing.quantity < quantity) {
      return { success: false, remainingQuantity: existing?.quantity || 0 };
    }

    const newQty = existing.quantity - quantity;

    if (newQty <= 0) {
      await db
        .delete(playerInventory)
        .where(eq(playerInventory.id, existing.id));
      return { success: true, remainingQuantity: 0 };
    } else {
      await db
        .update(playerInventory)
        .set({
          quantity: newQty,
          updatedAt: new Date(),
        })
        .where(eq(playerInventory.id, existing.id));
      return { success: true, remainingQuantity: newQty };
    }
  }

  /**
   * Use consumable item
   */
  static async useItem(
    playerId: number,
    itemId: number
  ): Promise<{ success: boolean; message: string; effects?: { hp?: number; mp?: number; energy?: number } }> {
    // Get item
    const [item] = await db
      .select()
      .from(items)
      .where(eq(items.id, itemId))
      .limit(1);

    if (!item) {
      return { success: false, message: "Item not found" };
    }

    if (item.type !== "consumable") {
      return { success: false, message: "This item cannot be used" };
    }

    // Check if player has the item
    const [invItem] = await db
      .select()
      .from(playerInventory)
      .where(
        and(
          eq(playerInventory.playerId, playerId),
          eq(playerInventory.itemId, itemId)
        )
      )
      .limit(1);

    if (!invItem || invItem.quantity < 1) {
      return { success: false, message: "You don't have this item" };
    }

    // Get player
    const [player] = await db
      .select()
      .from(players)
      .where(eq(players.id, playerId))
      .limit(1);

    if (!player) {
      return { success: false, message: "Player not found" };
    }

    // Apply effects
    const effects: { hp?: number; mp?: number; energy?: number } = {};
    const updates: Partial<typeof players.$inferInsert> = {
      lastActiveAt: new Date(),
    };

    if (item.hpRestore > 0) {
      const actualHeal = Math.min(item.hpRestore, player.maxHp - player.hp);
      updates.hp = player.hp + actualHeal;
      effects.hp = actualHeal;
    }

    if (item.mpRestore > 0) {
      const actualMp = Math.min(item.mpRestore, player.maxMp - player.mp);
      updates.mp = player.mp + actualMp;
      effects.mp = actualMp;
    }

    if (item.energyRestore > 0) {
      const actualEnergy = Math.min(item.energyRestore, player.maxEnergy - player.energy);
      updates.energy = player.energy + actualEnergy;
      effects.energy = actualEnergy;
    }

    // Update player
    await db.update(players).set(updates).where(eq(players.id, playerId));

    // Remove item from inventory
    await this.removeItem(playerId, itemId, 1);

    return {
      success: true,
      message: `Used ${item.name}`,
      effects,
    };
  }

  /**
   * Equip item
   */
  static async equipItem(
    playerId: number,
    itemId: number
  ): Promise<{ success: boolean; message: string; unequippedItemId?: number }> {
    // Get item
    const [item] = await db
      .select()
      .from(items)
      .where(eq(items.id, itemId))
      .limit(1);

    if (!item) {
      return { success: false, message: "Item not found" };
    }

    const equipmentTypes = ["weapon", "armor", "helmet", "boots", "accessory"];
    if (!equipmentTypes.includes(item.type)) {
      return { success: false, message: "This item cannot be equipped" };
    }

    // Check if player has the item
    const [invItem] = await db
      .select()
      .from(playerInventory)
      .where(
        and(
          eq(playerInventory.playerId, playerId),
          eq(playerInventory.itemId, itemId)
        )
      )
      .limit(1);

    if (!invItem) {
      return { success: false, message: "You don't have this item" };
    }

    // Check level requirement
    const [player] = await db
      .select()
      .from(players)
      .where(eq(players.id, playerId))
      .limit(1);

    if (!player || player.level < item.levelRequirement) {
      return { success: false, message: `Requires level ${item.levelRequirement}` };
    }

    // Get current equipment
    const [equipment] = await db
      .select()
      .from(playerEquipment)
      .where(eq(playerEquipment.playerId, playerId))
      .limit(1);

    if (!equipment) {
      return { success: false, message: "Equipment not initialized" };
    }

    // Determine slot and get currently equipped item
    type SlotKey = "weaponId" | "armorId" | "helmetId" | "bootsId" | "accessoryId";
    const slotMap: Record<string, SlotKey> = {
      weapon: "weaponId",
      armor: "armorId",
      helmet: "helmetId",
      boots: "bootsId",
      accessory: "accessoryId",
    };

    const slot = slotMap[item.type];
    const currentlyEquippedId = equipment[slot];

    // Perform equipment swap in transaction
    await db.transaction(async (tx) => {
      // If there's an item in the slot, move it back to inventory
      if (currentlyEquippedId) {
        await this.addItem(playerId, currentlyEquippedId, 1);
      }

      // Remove new item from inventory (or reduce quantity)
      await this.removeItem(playerId, itemId, 1);

      // Update equipment slot
      await tx
        .update(playerEquipment)
        .set({
          [slot]: itemId,
          updatedAt: new Date(),
        })
        .where(eq(playerEquipment.playerId, playerId));
    });

    return {
      success: true,
      message: `Equipped ${item.name}`,
      unequippedItemId: currentlyEquippedId || undefined,
    };
  }

  /**
   * Unequip item
   */
  static async unequipItem(
    playerId: number,
    slot: string
  ): Promise<{ success: boolean; message: string; itemId?: number }> {
    type SlotKey = "weaponId" | "armorId" | "helmetId" | "bootsId" | "accessoryId";
    const slotMap: Record<string, SlotKey> = {
      weapon: "weaponId",
      armor: "armorId",
      helmet: "helmetId",
      boots: "bootsId",
      accessory: "accessoryId",
    };

    const slotKey = slotMap[slot];
    if (!slotKey) {
      return { success: false, message: "Invalid slot" };
    }

    // Get current equipment
    const [equipment] = await db
      .select()
      .from(playerEquipment)
      .where(eq(playerEquipment.playerId, playerId))
      .limit(1);

    if (!equipment) {
      return { success: false, message: "Equipment not found" };
    }

    const equippedItemId = equipment[slotKey];
    if (!equippedItemId) {
      return { success: false, message: "No item in this slot" };
    }

    // Move item to inventory
    await this.addItem(playerId, equippedItemId, 1);

    // Clear equipment slot
    await db
      .update(playerEquipment)
      .set({
        [slotKey]: null,
        updatedAt: new Date(),
      })
      .where(eq(playerEquipment.playerId, playerId));

    return {
      success: true,
      message: "Item unequipped",
      itemId: equippedItemId,
    };
  }

  /**
   * Sell item
   */
  static async sellItem(
    playerId: number,
    itemId: number,
    quantity: number = 1
  ): Promise<{ success: boolean; message: string; currency?: number }> {
    // Get item
    const [item] = await db
      .select()
      .from(items)
      .where(eq(items.id, itemId))
      .limit(1);

    if (!item) {
      return { success: false, message: "Item not found" };
    }

    if (item.sellPrice <= 0) {
      return { success: false, message: "This item cannot be sold" };
    }

    // Check if player has enough items
    const [invItem] = await db
      .select()
      .from(playerInventory)
      .where(
        and(
          eq(playerInventory.playerId, playerId),
          eq(playerInventory.itemId, itemId)
        )
      )
      .limit(1);

    if (!invItem || invItem.quantity < quantity) {
      return { success: false, message: "Not enough items to sell" };
    }

    const totalPrice = item.sellPrice * quantity;

    // Transaction: remove item and add currency
    await db.transaction(async (tx) => {
      // Remove items
      const newQty = invItem.quantity - quantity;
      if (newQty <= 0) {
        await tx
          .delete(playerInventory)
          .where(eq(playerInventory.id, invItem.id));
      } else {
        await tx
          .update(playerInventory)
          .set({ quantity: newQty, updatedAt: new Date() })
          .where(eq(playerInventory.id, invItem.id));
      }

      // Add currency
      await tx
        .update(players)
        .set({
          currency: sql`${players.currency} + ${totalPrice}`,
          lastActiveAt: new Date(),
        })
        .where(eq(players.id, playerId));
    });

    return {
      success: true,
      message: `Sold ${quantity}x ${item.name} for ${totalPrice} Col`,
      currency: totalPrice,
    };
  }
}
