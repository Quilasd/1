import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/telegram";
import { PlayerService } from "@/services/player.service";
import { InventoryService } from "@/services/inventory.service";

// POST /api/inventory/sell - Sell an item
export async function POST(request: NextRequest) {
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

    const body = await request.json();
    const { itemId, quantity = 1 } = body;

    if (!itemId || typeof itemId !== "number") {
      return NextResponse.json(
        { success: false, error: "Item ID is required" },
        { status: 400 }
      );
    }

    const result = await InventoryService.sellItem(player.id, itemId, quantity);

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.message },
        { status: 400 }
      );
    }

    // Get updated player data
    const updatedPlayer = await PlayerService.getById(player.id);

    return NextResponse.json({
      success: true,
      data: {
        message: result.message,
        currencyGained: result.currency,
        playerCurrency: updatedPlayer?.currency || 0,
      },
    });
  } catch (error) {
    console.error("Sell item error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to sell item" },
      { status: 500 }
    );
  }
}
