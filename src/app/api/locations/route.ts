import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { locations, monsters, shops, workActivities } from "@/db/schema";
import { getAuthenticatedUser } from "@/lib/telegram";
import { PlayerService } from "@/services/player.service";
import { eq } from "drizzle-orm";

// GET /api/locations - Get all accessible locations
export async function GET(request: NextRequest) {
  try {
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
    
    // Get all locations
    const allLocations = await db.select().from(locations);
    
    // Mark which locations are accessible
    const locationsWithAccess = allLocations.map((loc) => ({
      ...loc,
      isAccessible: player.level >= loc.levelRequirement,
      isCurrent: loc.id === player.currentLocationId,
    }));
    
    return NextResponse.json({
      success: true,
      data: {
        locations: locationsWithAccess,
        currentLocationId: player.currentLocationId,
      },
    });
  } catch (error) {
    console.error("Get locations error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to get locations" },
      { status: 500 }
    );
  }
}

// GET /api/locations/[id] - handled in separate route file
