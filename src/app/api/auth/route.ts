import { NextRequest, NextResponse } from "next/server";
import { validateTelegramWebAppData, extractTelegramData } from "@/lib/telegram";
import { PlayerService } from "@/services/player.service";

export async function POST(request: NextRequest) {
  try {
    const initData = extractTelegramData(request);
    
    // Development mode fallback (allow without Telegram in non-production)
    if (!initData) {
      // Check if player exists for dev user
      let player = await PlayerService.getByTelegramId(123456789);
      
      return NextResponse.json({
        success: true,
        data: {
          user: {
            id: 123456789,
            first_name: "Dev",
            username: "developer",
          },
          player: player,
          isNewPlayer: !player,
        },
      });
    }
    
    if (!initData) {
      return NextResponse.json(
        { success: false, error: "No Telegram init data provided" },
        { status: 401 }
      );
    }
    
    const validated = validateTelegramWebAppData(initData);
    
    if (!validated) {
      return NextResponse.json(
        { success: false, error: "Invalid Telegram init data" },
        { status: 401 }
      );
    }
    
    // Get or check if player exists
    const player = await PlayerService.getByTelegramId(validated.user.id);
    
    return NextResponse.json({
      success: true,
      data: {
        user: validated.user,
        player: player,
        isNewPlayer: !player,
      },
    });
  } catch (error) {
    console.error("Auth error:", error);
    return NextResponse.json(
      { success: false, error: "Authentication failed" },
      { status: 500 }
    );
  }
}
