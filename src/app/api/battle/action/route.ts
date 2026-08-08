import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/telegram";
import { PlayerService } from "@/services/player.service";
import { BattleService, BattleAction } from "@/services/battle.service";

// POST /api/battle/action - Perform battle action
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
    const { action, itemId } = body;

    const validActions: BattleAction[] = ["attack", "defend", "escape", "use_item"];
    if (!action || !validActions.includes(action)) {
      return NextResponse.json(
        { success: false, error: "Invalid action" },
        { status: 400 }
      );
    }

    if (action === "use_item" && !itemId) {
      return NextResponse.json(
        { success: false, error: "Item ID required for use_item action" },
        { status: 400 }
      );
    }

    const result = await BattleService.processAction(player.id, action, itemId);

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
    console.error("Battle action error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to process action" },
      { status: 500 }
    );
  }
}
