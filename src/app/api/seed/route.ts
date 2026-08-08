import { NextResponse } from "next/server";
import { db } from "@/db";
import {
  locations,
  monsters,
  items,
  workActivities,
  shops,
  achievements,
  lootTables,
} from "@/db/schema";
import {
  INITIAL_LOCATIONS,
  INITIAL_MONSTERS,
  INITIAL_ITEMS,
  INITIAL_WORK_ACTIVITIES,
  INITIAL_SHOPS,
  INITIAL_ACHIEVEMENTS,
} from "@/lib/seed-data";

// Loot configs based on array indices
const LOOT_CONFIGS = [
  // Green Slime (monster 0) drops Slime Gel (item 10), Health Potion (item 7)
  { monsterIdx: 0, itemIdx: 10, chance: 0.5, min: 1, max: 2 },
  { monsterIdx: 0, itemIdx: 7, chance: 0.2, min: 1, max: 1 },
  
  // Field Rat (monster 1)
  { monsterIdx: 1, itemIdx: 10, chance: 0.3, min: 1, max: 1 },
  { monsterIdx: 1, itemIdx: 7, chance: 0.15, min: 1, max: 1 },
  
  // Water Sprite (monster 2)
  { monsterIdx: 2, itemIdx: 7, chance: 0.2, min: 1, max: 1 },
  
  // Mud Crab (monster 3)
  { monsterIdx: 3, itemIdx: 7, chance: 0.15, min: 1, max: 1 },
  
  // Forest Wolf (monster 4) - Wolf Fang (item 11)
  { monsterIdx: 4, itemIdx: 11, chance: 0.5, min: 1, max: 2 },
  { monsterIdx: 4, itemIdx: 7, chance: 0.2, min: 1, max: 1 },
  
  // Venomous Spider (monster 5)
  { monsterIdx: 5, itemIdx: 11, chance: 0.25, min: 1, max: 1 },
  { monsterIdx: 5, itemIdx: 7, chance: 0.25, min: 1, max: 2 },
  
  // Treant Sapling (monster 6)
  { monsterIdx: 6, itemIdx: 7, chance: 0.3, min: 1, max: 2 },
  
  // Stone Golem Fragment (monster 7) - Crystal Shard (item 12)
  { monsterIdx: 7, itemIdx: 12, chance: 0.35, min: 1, max: 2 },
  
  // Cave Bat (monster 8)
  { monsterIdx: 8, itemIdx: 7, chance: 0.2, min: 1, max: 1 },
  
  // Restless Spirit (monster 9)
  { monsterIdx: 9, itemIdx: 8, chance: 0.2, min: 1, max: 1 }, // Mana Potion
  
  // Skeleton Warrior (monster 10)
  { monsterIdx: 10, itemIdx: 7, chance: 0.25, min: 1, max: 2 },
  { monsterIdx: 10, itemIdx: 0, chance: 0.05, min: 1, max: 1 }, // Wooden Sword
  
  // Cursed Scarecrow (monster 11)
  { monsterIdx: 11, itemIdx: 7, chance: 0.3, min: 1, max: 2 },
  
  // Shadow Crawler (monster 12)
  { monsterIdx: 12, itemIdx: 12, chance: 0.3, min: 1, max: 2 },
  
  // Crystal Guardian (monster 13)
  { monsterIdx: 13, itemIdx: 12, chance: 0.5, min: 2, max: 4 },
  
  // Void Serpent (monster 14)
  { monsterIdx: 14, itemIdx: 8, chance: 0.35, min: 1, max: 2 },
  { monsterIdx: 14, itemIdx: 12, chance: 0.4, min: 1, max: 3 },
  
  // Dark Knight (monster 15)
  { monsterIdx: 15, itemIdx: 1, chance: 0.1, min: 1, max: 1 }, // Iron Sword
  { monsterIdx: 15, itemIdx: 7, chance: 0.4, min: 2, max: 3 },
  
  // Crimson Mage (monster 16)
  { monsterIdx: 16, itemIdx: 8, chance: 0.5, min: 2, max: 4 },
  
  // Blood Warden Boss (monster 17)
  { monsterIdx: 17, itemIdx: 2, chance: 0.25, min: 1, max: 1 }, // Steel Blade
  { monsterIdx: 17, itemIdx: 7, chance: 1.0, min: 5, max: 10 },
  { monsterIdx: 17, itemIdx: 8, chance: 1.0, min: 3, max: 5 },
  { monsterIdx: 17, itemIdx: 12, chance: 0.8, min: 3, max: 6 },
];

// GET /api/seed
export async function GET() {
  return seedDatabase();
}

// POST /api/seed
export async function POST() {
  return seedDatabase();
}

async function seedDatabase() {
  try {
    // Check if data already exists
    const existingLocations = await db.select().from(locations).limit(1);
    if (existingLocations.length > 0) {
      return NextResponse.json({
        success: true,
        message: "Database already seeded",
        skipped: true,
      });
    }

    // Seed locations
    const insertedLocations = [];
    for (const loc of INITIAL_LOCATIONS) {
      const [inserted] = await db.insert(locations).values({
        name: loc.name,
        description: loc.description,
        levelRequirement: loc.levelRequirement,
        type: loc.type,
        icon: loc.icon,
        connectedLocations: loc.connectedLocations,
        hasShop: loc.hasShop,
        hasHealing: loc.hasHealing,
        hasMonsters: loc.hasMonsters,
        hasWork: loc.hasWork,
      }).returning();
      insertedLocations.push(inserted);
    }

    // Seed monsters
    const insertedMonsters = [];
    for (const mon of INITIAL_MONSTERS) {
      const [inserted] = await db.insert(monsters).values(mon).returning();
      insertedMonsters.push(inserted);
    }

    // Seed items
    const insertedItems = [];
    for (const item of INITIAL_ITEMS) {
      const [inserted] = await db.insert(items).values(item).returning();
      insertedItems.push(inserted);
    }

    // Seed work activities
    for (const work of INITIAL_WORK_ACTIVITIES) {
      await db.insert(workActivities).values(work);
    }

    // Seed shops
    for (const shop of INITIAL_SHOPS) {
      await db.insert(shops).values(shop);
    }

    // Seed achievements
    for (const achievement of INITIAL_ACHIEVEMENTS) {
      await db.insert(achievements).values(achievement);
    }

    // Seed loot tables using actual inserted IDs
    let lootCount = 0;
    for (const config of LOOT_CONFIGS) {
      const monster = insertedMonsters[config.monsterIdx];
      const item = insertedItems[config.itemIdx];
      
      if (monster && item) {
        await db.insert(lootTables).values({
          monsterId: monster.id,
          itemId: item.id,
          dropChance: config.chance,
          minQuantity: config.min,
          maxQuantity: config.max,
        });
        lootCount++;
      }
    }

    return NextResponse.json({
      success: true,
      message: "Database seeded successfully",
      data: {
        locations: insertedLocations.length,
        monsters: insertedMonsters.length,
        items: insertedItems.length,
        workActivities: INITIAL_WORK_ACTIVITIES.length,
        shops: INITIAL_SHOPS.length,
        achievements: INITIAL_ACHIEVEMENTS.length,
        lootTables: lootCount,
      },
    });
  } catch (error) {
    console.error("Seed error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to seed database" },
      { status: 500 }
    );
  }
}
