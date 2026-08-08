"use client";

import { useState, useCallback, useEffect } from "react";
import { t } from "@/lib/i18n";
import { useGame } from "@/hooks/useGame";
import { CharacterCreation } from "@/components/game/CharacterCreation";
import { PlayerHeader } from "@/components/game/PlayerHeader";
import { Navigation } from "@/components/game/Navigation";
import { WorldView } from "@/components/game/WorldView";
import { BattleView } from "@/components/game/BattleView";
import { InventoryView } from "@/components/game/InventoryView";
import { CharacterView } from "@/components/game/CharacterView";
import { ActiveBattle } from "@/components/game/ActiveBattle";
import { GameCanvas } from "@/components/game/GameCanvas";
import { GAME_CONFIG } from "@/lib/config";
import type { Monster } from "@/lib/types";

export default function GamePage() {
  const {
    isLoading,
    isAuthenticated,
    isNewPlayer,
    error,
    player,
    equipment,
    statistics,
    currentLocation,
    locations,
    createCharacter,
    travelTo,
    loadLocationDetails,
    // Бой
    activeBattle,
    battleLoading,
    startBattle,
    battleAction,
    closeBattle,
    // Инвентарь
    inventory,
    inventoryLoading,
    loadInventory,
    useItem,
    equipItem,
    sellItem,
    refreshPlayer,
  } = useGame();

  const [activeTab, setActiveTab] = useState("explore");
  const [monsters, setMonsters] = useState<Monster[]>([]);
  const [allMonsters, setAllMonsters] = useState<Monster[]>([]);

  // Загрузка монстров для текущей локации (battle tab)
  const loadMonsters = useCallback(async () => {
    if (currentLocation?.hasMonsters) {
      const details = await loadLocationDetails(currentLocation.id);
      if (details?.monsters) {
        setMonsters(details.monsters);
      }
    } else {
      setMonsters([]);
    }
  }, [currentLocation, loadLocationDetails]);

  // Загрузка всех монстров для 2D-сцены
  useEffect(() => {
    const loadAll = async () => {
      // Загружаем монстров из первой монстровой локации для 2D-карты
      const details2 = await loadLocationDetails(2); // Изумрудные луга
      if (details2?.monsters) {
        setAllMonsters(details2.monsters);
      }
    };
    if (player && allMonsters.length === 0) {
      loadAll();
    }
  }, [player, allMonsters.length, loadLocationDetails]);

  useEffect(() => {
    if (activeTab === "battle" && currentLocation) {
      loadMonsters();
    }
  }, [activeTab, currentLocation, loadMonsters]);

  // Экран загрузки
  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-b from-gray-900 via-purple-900/20 to-gray-900">
        <div className="text-center">
          <div className="text-5xl mb-4 animate-pulse">⚔️</div>
          <h1 className="text-2xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent mb-4">
            {GAME_CONFIG.GAME_NAME}
          </h1>
          <div className="flex items-center justify-center gap-2 text-gray-400">
            <div className="w-4 h-4 border-2 border-purple-400 border-t-transparent rounded-full animate-spin" />
            <span>{t.loading}</span>
          </div>
        </div>
      </div>
    );
  }

  // Экран ошибки
  if (error && !isAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-gradient-to-b from-gray-900 via-red-900/10 to-gray-900">
        <div className="text-center max-w-sm">
          <span className="text-5xl mb-4 block">⚠️</span>
          <h1 className="text-xl font-bold text-white mb-2">{t.errors.connectionError}</h1>
          <p className="text-gray-400 mb-6 text-sm">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-3 bg-purple-500 hover:bg-purple-400 text-white rounded-xl font-semibold transition-colors"
          >
            {t.errors.tryAgain}
          </button>
        </div>
      </div>
    );
  }

  // Создание персонажа
  if (isNewPlayer || !player) {
    return (
      <CharacterCreation
        onCreateCharacter={createCharacter}
        isLoading={isLoading}
      />
    );
  }

  // Обработчики
  const handleTravel = async (locationId: number) => {
    const success = await travelTo(locationId);
    if (success) {
      setActiveTab("world");
    }
    return success;
  };

  const handleExplore = () => {
    setActiveTab("battle");
  };

  const handleStartBattle = async (monsterId: number) => {
    // Находим монстра чтобы узнать его локацию
    const monster = allMonsters.find(m => m.id === monsterId) || monsters.find(m => m.id === monsterId);
    
    // Если игрок не в локации монстра — перемещаем туда
    if (monster && player.currentLocationId !== monster.locationId) {
      await travelTo(monster.locationId);
    }
    
    const result = await startBattle(monsterId);
    if (!result.success) {
      console.error(result.error);
    }
  };

  const handleBattleAction = async (action: "attack" | "defend" | "escape") => {
    await battleAction(action);
  };

  const handleCloseBattle = () => {
    closeBattle();
    refreshPlayer();
  };

  const handleTravelFromCanvas = (locationId: number) => {
    travelTo(locationId);
  };

  // Рендер 2D-сцены
  const isExploreMode = activeTab === "explore";

  // Рендер контента вкладки
  const renderContent = () => {
    switch (activeTab) {
      case "world":
        return (
          <WorldView
            player={player}
            currentLocation={currentLocation}
            locations={locations}
            onTravel={handleTravel}
            onExplore={handleExplore}
          />
        );
      case "battle":
        return (
          <BattleView
            player={player}
            currentLocation={currentLocation}
            monsters={monsters}
            onStartBattle={handleStartBattle}
            onLoadMonsters={loadMonsters}
            isLoading={battleLoading}
          />
        );
      case "inventory":
        return (
          <InventoryView
            player={player}
            inventory={inventory}
            isLoading={inventoryLoading}
            onLoadInventory={loadInventory}
            onUseItem={useItem}
            onEquipItem={equipItem}
            onSellItem={sellItem}
          />
        );
      case "character":
        return (
          <CharacterView
            player={player}
            equipment={equipment}
            statistics={statistics}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-900 via-gray-900 to-gray-950">
      {/* Оверлей активного боя */}
      {activeBattle && (
        <ActiveBattle
          battle={activeBattle}
          player={player}
          isLoading={battleLoading}
          onAction={handleBattleAction}
          onClose={handleCloseBattle}
        />
      )}

      {/* 2D Game Scene — показывается в режиме explore */}
      {isExploreMode && (
        <GameCanvas
          player={player}
          monsters={allMonsters}
          onStartBattle={handleStartBattle}
          onTravelToLocation={handleTravelFromCanvas}
        />
      )}

      {/* Обычные вкладки UI */}
      {!isExploreMode && (
        <>
          <PlayerHeader player={player} />
          <main className="pb-16">{renderContent()}</main>
        </>
      )}

      {/* Навигация — всегда видна */}
      <Navigation activeTab={activeTab} onTabChange={setActiveTab} />
    </div>
  );
}
