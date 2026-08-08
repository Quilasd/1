import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/telegram";
import { PlayerService } from "@/services/player.service";

// GET /api/player - Get current player data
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
    
    // Regenerate energy
    await PlayerService.regenerateEnergy(player.id);
    
    // Get updated player with stats
    const playerWithStats = await PlayerService.getWithStats(player.id);
    const equipment = await PlayerService.getEquipment(player.id);
    const statistics = await PlayerService.getStatistics(player.id);
    
    return NextResponse.json({
      success: true,
      data: {
        player: playerWithStats,
        equipment,
        statistics,
      },
    });
  } catch (error) {
    console.error("Get player error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to get player data" },
      { status: 500 }
    );
  }
}

// POST /api/player - Create new player
export async function POST(request: NextRequest) {
  try {
    const telegramUser = await getAuthenticatedUser(request);
    
    if (!telegramUser) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }
    
    // Check if player already exists
    const existingPlayer = await PlayerService.getByTelegramId(telegramUser.id);
    
    if (existingPlayer) {
      return NextResponse.json(
        { success: false, error: "Player already exists" },
        { status: 400 }
      );
    }
    
    const body = await request.json();
    const { characterName } = body;
    
    if (!characterName || typeof characterName !== "string") {
      return NextResponse.json(
        { success: false, error: "Character name is required" },
        { status: 400 }
      );
    }
    
    // Validate character name
    const trimmedName = characterName.trim();
    if (trimmedName.length < 2 || trimmedName.length > 32) {
      return NextResponse.json(
        { success: false, error: "Character name must be 2-32 characters" },
        { status: 400 }
      );
    }
    
    // Create player
    const player = await PlayerService.create(
      telegramUser.id,
      trimmedName,
      telegramUser.username
    );
    
    const playerWithStats = await PlayerService.getWithStats(player.id);
    const equipment = await PlayerService.getEquipment(player.id);
    
    return NextResponse.json({
      success: true,
      data: {
        player: playerWithStats,
        equipment,
      },
    });
  } catch (error) {
    console.error("Create player error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to create player" },
      { status: 500 }
    );
  }
}
