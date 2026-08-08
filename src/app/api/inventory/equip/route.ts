import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/telegram";
import { PlayerService } from "@/services/player.service";
import { InventoryService } from "@/services/inventory.service";

// POST /api/inventory/equip - Equip an item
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
    const { itemId } = body;

    if (!itemId || typeof itemId !== "number") {
      return NextResponse.json(
        { success: false, error: "Item ID is required" },
        { status: 400 }
      );
    }

    const result = await InventoryService.equipItem(player.id, itemId);

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.message },
        { status: 400 }
      );
    }

    // Get updated player and equipment data
    const updatedPlayer = await PlayerService.getWithStats(player.id);
    const equipment = await PlayerService.getEquipment(player.id);

    return NextResponse.json({
      success: true,
      data: {
        message: result.message,
        player: updatedPlayer,
        equipment,
      },
    });
  } catch (error) {
    console.error("Equip item error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to equip item" },
      { status: 500 }
    );
  }
}

// DELETE /api/inventory/equip - Unequip an item
export async function DELETE(request: NextRequest) {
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
    const { slot } = body;

    if (!slot || typeof slot !== "string") {
      return NextResponse.json(
        { success: false, error: "Slot is required" },
        { status: 400 }
      );
    }

    const result = await InventoryService.unequipItem(player.id, slot);

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.message },
        { status: 400 }
      );
    }

    // Get updated player and equipment data
    const updatedPlayer = await PlayerService.getWithStats(player.id);
    const equipment = await PlayerService.getEquipment(player.id);

    return NextResponse.json({
      success: true,
      data: {
        message: result.message,
        player: updatedPlayer,
        equipment,
      },
    });
  } catch (error) {
    console.error("Unequip item error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to unequip item" },
      { status: 500 }
    );
  }
}
