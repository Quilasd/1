import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/telegram";
import { PlayerService } from "@/services/player.service";
import { BattleService } from "@/services/battle.service";

// GET /api/battle - Get current active battle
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

    const activeBattle = await BattleService.getActiveBattle(player.id);

    return NextResponse.json({
      success: true,
      data: {
        battle: activeBattle,
      },
    });
  } catch (error) {
    console.error("Get battle error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to get battle" },
      { status: 500 }
    );
  }
}

// POST /api/battle - Start a new battle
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
    const { monsterId } = body;

    if (!monsterId || typeof monsterId !== "number") {
      return NextResponse.json(
        { success: false, error: "Monster ID is required" },
        { status: 400 }
      );
    }

    const result = await BattleService.startBattle(player.id, monsterId);

    if ("error" in result) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error("Start battle error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to start battle" },
      { status: 500 }
    );
  }
}

// DELETE /api/battle - Abandon current battle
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

    const abandoned = await BattleService.abandonBattle(player.id);

    if (!abandoned) {
      return NextResponse.json(
        { success: false, error: "No active battle to abandon" },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      data: { message: "Battle abandoned" },
    });
  } catch (error) {
    console.error("Abandon battle error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to abandon battle" },
      { status: 500 }
    );
  }
}
