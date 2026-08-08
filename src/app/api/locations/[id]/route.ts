import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { locations, monsters, shops, workActivities } from "@/db/schema";
import { getAuthenticatedUser } from "@/lib/telegram";
import { PlayerService } from "@/services/player.service";
import { eq } from "drizzle-orm";

interface RouteParams {
  params: Promise<{ id: string }>;
}

// GET /api/locations/[id] - Get location details
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const locationId = parseInt(id, 10);
    
    if (isNaN(locationId)) {
      return NextResponse.json(
        { success: false, error: "Invalid location ID" },
        { status: 400 }
      );
    }
    
    const telegramUser = await getAuthenticatedUser(request);
    
    if (!telegramUser) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }
    
    const player = await PlayerService.getByTelegramId(telegramUser.id);
    
    if (!player) {
      return NextResponse.json(
        { success: false, error: "Player not found" },
        { status: 404 }
      );
    }
    
    // Get location
    const [location] = await db
      .select()
      .from(locations)
      .where(eq(locations.id, locationId))
      .limit(1);
    
    if (!location) {
      return NextResponse.json(
        { success: false, error: "Location not found" },
        { status: 404 }
      );
    }
    
    // Check if player can access
    if (player.level < location.levelRequirement) {
      return NextResponse.json(
        { success: false, error: `Requires level ${location.levelRequirement}` },
        { status: 403 }
      );
    }
    
    // Get location monsters
    const locationMonsters = await db
      .select()
      .from(monsters)
      .where(eq(monsters.locationId, locationId));
    
    // Get location shops
    const locationShops = await db
      .select()
      .from(shops)
      .where(eq(shops.locationId, locationId));
    
    // Get work activities
    const locationWork = await db
      .select()
      .from(workActivities)
      .where(eq(workActivities.locationId, locationId));
    
    // Get connected locations
    const connectedIds = location.connectedLocations || [];
    let connectedLocations: typeof locations.$inferSelect[] = [];
    
    if (connectedIds.length > 0) {
      connectedLocations = await db
        .select()
        .from(locations)
        .where(eq(locations.id, connectedIds[0])); // Simplified for now
    }
    
    return NextResponse.json({
      success: true,
      data: {
        location,
        monsters: locationMonsters,
        shops: locationShops,
        workActivities: locationWork,
        connectedLocations: connectedLocations.map((loc) => ({
          ...loc,
          isAccessible: player.level >= loc.levelRequirement,
        })),
        isCurrent: location.id === player.currentLocationId,
      },
    });
  } catch (error) {
    console.error("Get location error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to get location" },
      { status: 500 }
    );
  }
}

// POST /api/locations/[id] - Travel to location
export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const locationId = parseInt(id, 10);
    
    if (isNaN(locationId)) {
      return NextResponse.json(
        { success: false, error: "Invalid location ID" },
        { status: 400 }
      );
    }
    
    const telegramUser = await getAuthenticatedUser(request);
    
    if (!telegramUser) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }
    
    const player = await PlayerService.getByTelegramId(telegramUser.id);
    
    if (!player) {
      return NextResponse.json(
        { success: false, error: "Player not found" },
        { status: 404 }
      );
    }
    
    // Get target location
    const [location] = await db
      .select()
      .from(locations)
      .where(eq(locations.id, locationId))
      .limit(1);
    
    if (!location) {
      return NextResponse.json(
        { success: false, error: "Location not found" },
        { status: 404 }
      );
    }
    
    // Check level requirement
    if (player.level < location.levelRequirement) {
      return NextResponse.json(
        { success: false, error: `Requires level ${location.levelRequirement}` },
        { status: 403 }
      );
    }
    
    // Check if location is connected (or allow any travel for now)
    // TODO: Add proper connectivity check
    
    // Move player
    await PlayerService.moveToLocation(player.id, locationId);
    
    return NextResponse.json({
      success: true,
      data: {
        message: `Traveled to ${location.name}`,
        location,
      },
    });
  } catch (error) {
    console.error("Travel error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to travel" },
      { status: 500 }
    );
  }
}
