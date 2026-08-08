import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/telegram";
import { PlayerService } from "@/services/player.service";
import { InventoryService } from "@/services/inventory.service";

// GET /api/inventory - Get player inventory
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

    // Get category filter from query params
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category") || "all";

    const inventory = await InventoryService.getInventory(player.id, category);

    return NextResponse.json({
      success: true,
      data: {
        inventory,
        currency: player.currency,
      },
    });
  } catch (error) {
    console.error("Get inventory error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to get inventory" },
      { status: 500 }
    );
  }
}
