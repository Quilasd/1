"use client";

import { useState, useEffect, useCallback } from "react";
import type {
  PlayerWithStats,
  Equipment,
  PlayerStatistics,
  Location,
  Monster,
  TelegramUser,
  InventoryItem,
} from "@/lib/types";

// Battle state from API
export interface BattleState {
  id: number;
  playerId: number;
  monsterId: number;
  status: "active" | "victory" | "defeat" | "escaped";
  playerHp: number;
  playerMaxHp: number;
  monsterHp: number;
  monsterMaxHp: number;
  turn: number;
  battleLog: string[];
}

export interface BattleData {
  battle: BattleState;
  monster: {
    id: number;
    name: string;
    icon: string;
    level: number;
    attack: number;
    defense: number;
  };
  rewards?: {
    xp: number;
    currency: number;
    items: { id: number; name: string; icon: string; quantity: number }[];
  };
  playerLeveledUp?: boolean;
  newPlayerLevel?: number;
}

interface GameState {
  isLoading: boolean;
  isAuthenticated: boolean;
  isNewPlayer: boolean;
  error: string | null;

  telegramUser: TelegramUser | null;
  player: PlayerWithStats | null;
  equipment: Equipment | null;
  statistics: PlayerStatistics | null;

  currentLocation: Location | null;
  locations: Location[];
  monsters: Monster[];

  // Battle
  activeBattle: BattleData | null;
  battleLoading: boolean;

  // Inventory
  inventory: InventoryItem[];
  inventoryLoading: boolean;
}

const API_BASE = "/api";

// Get Telegram init data
function getTelegramInitData(): string | null {
  if (typeof window === "undefined") return null;

  const tg = (
    window as unknown as { Telegram?: { WebApp?: { initData?: string } } }
  ).Telegram?.WebApp;
  if (tg?.initData) {
    return tg.initData;
  }

  return null;
}

// API request helper
async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<{ success: boolean; data?: T; error?: string }> {
  const initData = getTelegramInitData();

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...((options.headers as Record<string, string>) || {}),
  };

  if (initData) {
    headers["Authorization"] = `tma ${initData}`;
  }

  try {
    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
    });

    const data = await response.json();
    return data;
  } catch (error) {
    console.error("API request failed:", error);
    return { success: false, error: "Network error" };
  }
}

export function useGame() {
  const [state, setState] = useState<GameState>({
    isLoading: true,
    isAuthenticated: false,
    isNewPlayer: false,
    error: null,
    telegramUser: null,
    player: null,
    equipment: null,
    statistics: null,
    currentLocation: null,
    locations: [],
    monsters: [],
    activeBattle: null,
    battleLoading: false,
    inventory: [],
    inventoryLoading: false,
  });

  // Initialize game
  const initialize = useCallback(async () => {
    setState((prev) => ({ ...prev, isLoading: true, error: null }));

    try {
      // Authenticate
      const authResult = await apiRequest<{
        user: TelegramUser;
        player: PlayerWithStats | null;
        isNewPlayer: boolean;
      }>("/auth", { method: "POST" });

      if (!authResult.success) {
        setState((prev) => ({
          ...prev,
          isLoading: false,
          error: authResult.error || "Authentication failed",
        }));
        return;
      }

      const { user, player, isNewPlayer } = authResult.data!;

      if (isNewPlayer || !player) {
        setState((prev) => ({
          ...prev,
          isLoading: false,
          isAuthenticated: true,
          isNewPlayer: true,
          telegramUser: user,
        }));
        return;
      }

      // Load player data
      const playerResult = await apiRequest<{
        player: PlayerWithStats;
        equipment: Equipment;
        statistics: PlayerStatistics;
      }>("/player");

      if (!playerResult.success) {
        setState((prev) => ({
          ...prev,
          isLoading: false,
          error: playerResult.error || "Failed to load player data",
        }));
        return;
      }

      // Load locations
      const locationsResult = await apiRequest<{
        locations: Location[];
        currentLocationId: number;
      }>("/locations");

      let currentLocation: Location | null = null;
      let locations: Location[] = [];

      if (locationsResult.success && locationsResult.data) {
        locations = locationsResult.data.locations;
        currentLocation =
          locations.find(
            (l) => l.id === locationsResult.data!.currentLocationId
          ) || null;
      }

      // Check for active battle
      const battleResult = await apiRequest<{ battle: BattleData | null }>(
        "/battle"
      );

      setState((prev) => ({
        ...prev,
        isLoading: false,
        isAuthenticated: true,
        isNewPlayer: false,
        telegramUser: user,
        player: playerResult.data!.player,
        equipment: playerResult.data!.equipment,
        statistics: playerResult.data!.statistics,
        locations,
        currentLocation,
        activeBattle: battleResult.data?.battle || null,
      }));
    } catch (error) {
      console.error("Initialization error:", error);
      setState((prev) => ({
        ...prev,
        isLoading: false,
        error: "Failed to initialize game",
      }));
    }
  }, []);

  // Create character
  const createCharacter = useCallback(
    async (characterName: string) => {
      setState((prev) => ({ ...prev, isLoading: true, error: null }));

      const result = await apiRequest<{
        player: PlayerWithStats;
        equipment: Equipment;
      }>("/player", {
        method: "POST",
        body: JSON.stringify({ characterName }),
      });

      if (!result.success) {
        setState((prev) => ({
          ...prev,
          isLoading: false,
          error: result.error || "Failed to create character",
        }));
        return false;
      }

      await initialize();
      return true;
    },
    [initialize]
  );

  // Refresh player data
  const refreshPlayer = useCallback(async () => {
    const result = await apiRequest<{
      player: PlayerWithStats;
      equipment: Equipment;
      statistics: PlayerStatistics;
    }>("/player");

    if (result.success && result.data) {
      setState((prev) => ({
        ...prev,
        player: result.data!.player,
        equipment: result.data!.equipment,
        statistics: result.data!.statistics,
      }));
    }
  }, []);

  // Travel to location
  const travelTo = useCallback(
    async (locationId: number) => {
      const result = await apiRequest<{
        message: string;
        location: Location;
      }>(`/locations/${locationId}`, { method: "POST" });

      if (result.success && result.data) {
        setState((prev) => ({
          ...prev,
          currentLocation: result.data!.location,
          monsters: [],
        }));
        await refreshPlayer();
        return true;
      }

      return false;
    },
    [refreshPlayer]
  );

  // Load location details (monsters)
  const loadLocationDetails = useCallback(async (locationId: number) => {
    const result = await apiRequest<{
      location: Location;
      monsters: Monster[];
    }>(`/locations/${locationId}`);

    if (result.success && result.data) {
      setState((prev) => ({
        ...prev,
        monsters: result.data!.monsters,
      }));
      return result.data;
    }

    return null;
  }, []);

  // ==================== BATTLE ====================

  // Start battle
  const startBattle = useCallback(async (monsterId: number) => {
    setState((prev) => ({ ...prev, battleLoading: true }));

    const result = await apiRequest<BattleData>("/battle", {
      method: "POST",
      body: JSON.stringify({ monsterId }),
    });

    if (result.success && result.data) {
      setState((prev) => ({
        ...prev,
        activeBattle: result.data!,
        battleLoading: false,
      }));
      return { success: true, data: result.data };
    }

    setState((prev) => ({ ...prev, battleLoading: false }));
    return { success: false, error: result.error };
  }, []);

  // Battle action
  const battleAction = useCallback(
    async (action: "attack" | "defend" | "escape" | "use_item", itemId?: number) => {
      setState((prev) => ({ ...prev, battleLoading: true }));

      const result = await apiRequest<BattleData>("/battle/action", {
        method: "POST",
        body: JSON.stringify({ action, itemId }),
      });

      if (result.success && result.data) {
        const battleData = result.data;

        setState((prev) => ({
          ...prev,
          activeBattle: battleData,
          battleLoading: false,
          // Update player HP from battle
          player: prev.player
            ? {
                ...prev.player,
                hp: battleData.battle.playerHp,
                level: battleData.newPlayerLevel || prev.player.level,
              }
            : null,
        }));

        // If battle ended, refresh player data
        if (battleData.battle.status !== "active") {
          await refreshPlayer();
        }

        return { success: true, data: battleData };
      }

      setState((prev) => ({ ...prev, battleLoading: false }));
      return { success: false, error: result.error };
    },
    [refreshPlayer]
  );

  // End/close battle (after victory/defeat screen)
  const closeBattle = useCallback(() => {
    setState((prev) => ({ ...prev, activeBattle: null }));
  }, []);

  // Abandon battle
  const abandonBattle = useCallback(async () => {
    const result = await apiRequest("/battle", { method: "DELETE" });

    if (result.success) {
      setState((prev) => ({ ...prev, activeBattle: null }));
      await refreshPlayer();
      return true;
    }

    return false;
  }, [refreshPlayer]);

  // ==================== INVENTORY ====================

  // Load inventory
  const loadInventory = useCallback(async (category?: string) => {
    setState((prev) => ({ ...prev, inventoryLoading: true }));

    const url = category ? `/inventory?category=${category}` : "/inventory";
    const result = await apiRequest<{
      inventory: InventoryItem[];
      currency: number;
    }>(url);

    if (result.success && result.data) {
      setState((prev) => ({
        ...prev,
        inventory: result.data!.inventory,
        inventoryLoading: false,
        player: prev.player
          ? { ...prev.player, currency: result.data!.currency }
          : null,
      }));
      return result.data.inventory;
    }

    setState((prev) => ({ ...prev, inventoryLoading: false }));
    return [];
  }, []);

  // Use item
  const useItem = useCallback(
    async (itemId: number) => {
      const result = await apiRequest<{
        message: string;
        effects: { hp?: number; mp?: number; energy?: number };
        player: PlayerWithStats;
      }>("/inventory/use", {
        method: "POST",
        body: JSON.stringify({ itemId }),
      });

      if (result.success && result.data) {
        setState((prev) => ({
          ...prev,
          player: result.data!.player,
        }));
        // Reload inventory
        await loadInventory();
        return { success: true, message: result.data.message };
      }

      return { success: false, error: result.error };
    },
    [loadInventory]
  );

  // Equip item
  const equipItem = useCallback(
    async (itemId: number) => {
      const result = await apiRequest<{
        message: string;
        player: PlayerWithStats;
        equipment: Equipment;
      }>("/inventory/equip", {
        method: "POST",
        body: JSON.stringify({ itemId }),
      });

      if (result.success && result.data) {
        setState((prev) => ({
          ...prev,
          player: result.data!.player,
          equipment: result.data!.equipment,
        }));
        await loadInventory();
        return { success: true, message: result.data.message };
      }

      return { success: false, error: result.error };
    },
    [loadInventory]
  );

  // Unequip item
  const unequipItem = useCallback(
    async (slot: string) => {
      const result = await apiRequest<{
        message: string;
        player: PlayerWithStats;
        equipment: Equipment;
      }>("/inventory/equip", {
        method: "DELETE",
        body: JSON.stringify({ slot }),
      });

      if (result.success && result.data) {
        setState((prev) => ({
          ...prev,
          player: result.data!.player,
          equipment: result.data!.equipment,
        }));
        await loadInventory();
        return { success: true, message: result.data.message };
      }

      return { success: false, error: result.error };
    },
    [loadInventory]
  );

  // Sell item
  const sellItem = useCallback(
    async (itemId: number, quantity: number = 1) => {
      const result = await apiRequest<{
        message: string;
        currencyGained: number;
        playerCurrency: number;
      }>("/inventory/sell", {
        method: "POST",
        body: JSON.stringify({ itemId, quantity }),
      });

      if (result.success && result.data) {
        setState((prev) => ({
          ...prev,
          player: prev.player
            ? { ...prev.player, currency: result.data!.playerCurrency }
            : null,
        }));
        await loadInventory();
        return { success: true, message: result.data.message };
      }

      return { success: false, error: result.error };
    },
    [loadInventory]
  );

  // Initialize on mount
  useEffect(() => {
    initialize();
  }, [initialize]);

  // Seed database on first load (development)
  useEffect(() => {
    apiRequest("/seed", { method: "POST" }).catch(console.error);
  }, []);

  return {
    ...state,
    initialize,
    createCharacter,
    refreshPlayer,
    travelTo,
    loadLocationDetails,
    // Battle
    startBattle,
    battleAction,
    closeBattle,
    abandonBattle,
    // Inventory
    loadInventory,
    useItem,
    equipItem,
    unequipItem,
    sellItem,
  };
}
