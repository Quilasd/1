"use client";

import { t, getDifficultyLabel } from "@/lib/i18n";
import { GameCard } from "@/components/ui/GameCard";
import { Button } from "@/components/ui/Button";
import type { Monster, PlayerWithStats, Location } from "@/lib/types";

interface BattleViewProps {
  player: PlayerWithStats;
  currentLocation: Location | null;
  monsters: Monster[];
  onStartBattle: (monsterId: number) => void;
  onLoadMonsters: () => void;
  isLoading?: boolean;
}

export function BattleView({
  player,
  currentLocation,
  monsters,
  onStartBattle,
  onLoadMonsters,
  isLoading = false,
}: BattleViewProps) {
  const hasMonsters = currentLocation?.hasMonsters;

  if (!currentLocation) {
    return (
      <div className="p-4 text-center text-gray-400">
        <div className="animate-pulse">{t.loading}</div>
      </div>
    );
  }

  if (!hasMonsters) {
    return (
      <div className="p-4 pb-24">
        <GameCard>
          <div className="text-center py-8">
            <span className="text-4xl mb-4 block">🏰</span>
            <h3 className="text-lg font-semibold text-white mb-2">{t.world.safeZone}</h3>
            <p className="text-gray-400 text-sm">{t.world.safeZoneDesc}</p>
            <p className="text-gray-500 text-xs mt-2">
              Отправляйтесь в другую локацию для сражений
            </p>
          </div>
        </GameCard>
      </div>
    );
  }

  const canFight = player.hp > 0;

  return (
    <div className="p-4 pb-24 space-y-3">
      {/* Текущая локация */}
      <div className="flex items-center justify-between bg-gray-900/60 rounded-xl p-3 border border-gray-800">
        <div className="flex items-center gap-2">
          <span className="text-2xl">{currentLocation.icon}</span>
          <div>
            <h3 className="font-semibold text-white text-sm">{currentLocation.name}</h3>
            <p className="text-xs text-gray-500">
              {t.world.levelRequired} {currentLocation.levelRequirement}+
            </p>
          </div>
        </div>
        <button 
          onClick={onLoadMonsters}
          className="p-2 bg-gray-800 hover:bg-gray-700 rounded-lg transition-colors"
        >
          <span className="text-sm">🔄</span>
        </button>
      </div>

      {/* Статус игрока */}
      {!canFight && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-3 flex items-center gap-2">
          <span className="text-red-400">⚠️</span>
          <span className="text-red-400 text-sm">{t.battle.needHeal}</span>
        </div>
      )}

      {/* Статы игрока */}
      <div className="grid grid-cols-4 gap-2 text-center">
        <div className="bg-gray-800/50 rounded-lg p-2">
          <div className="text-xs text-gray-400">{t.stats.attack}</div>
          <div className="text-white font-semibold">{player.totalAttack}</div>
        </div>
        <div className="bg-gray-800/50 rounded-lg p-2">
          <div className="text-xs text-gray-400">{t.stats.defense}</div>
          <div className="text-white font-semibold">{player.totalDefense}</div>
        </div>
        <div className="bg-gray-800/50 rounded-lg p-2">
          <div className="text-xs text-gray-400">{t.stats.agility}</div>
          <div className="text-white font-semibold">{player.totalAgility}</div>
        </div>
        <div className="bg-gray-800/50 rounded-lg p-2">
          <div className="text-xs text-gray-400">{t.player.hp}</div>
          <div className="text-white font-semibold">{player.hp}/{player.totalMaxHp}</div>
        </div>
      </div>

      {/* Список монстров */}
      <div>
        <h3 className="text-sm font-semibold text-gray-400 mb-2 flex items-center gap-2">
          <span>👹</span>
          <span>Противники</span>
        </h3>

        {monsters.length === 0 ? (
          <GameCard>
            <div className="text-center py-4">
              <p className="text-gray-400 text-sm">Поиск монстров...</p>
              <Button size="sm" className="mt-2" onClick={onLoadMonsters}>
                Искать
              </Button>
            </div>
          </GameCard>
        ) : (
          <div className="space-y-2">
            {monsters.map((monster) => {
              const levelDiff = monster.level - player.level;
              const difficulty = getDifficultyLabel(levelDiff);

              return (
                <div
                  key={monster.id}
                  className={`
                    bg-gray-900/60 rounded-xl p-3 border transition-all
                    ${monster.isBoss 
                      ? "border-red-500/50 shadow-lg shadow-red-500/10" 
                      : "border-gray-800 hover:border-gray-700"
                    }
                  `}
                >
                  <div className="flex gap-3">
                    {/* Иконка монстра */}
                    <div
                      className={`
                        w-14 h-14 rounded-xl flex items-center justify-center text-2xl shrink-0
                        ${monster.isBoss 
                          ? "bg-gradient-to-br from-red-600 to-red-400 shadow-lg" 
                          : "bg-gray-800"
                        }
                      `}
                    >
                      {monster.icon}
                    </div>

                    {/* Информация */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="font-semibold text-white text-sm truncate">
                          {monster.name}
                        </h4>
                        {monster.isBoss && (
                          <span className="px-1.5 py-0.5 bg-red-500/30 text-red-400 rounded text-[10px] font-bold">
                            {t.monster.boss}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 text-xs mb-2">
                        <span className="text-gray-500">{t.monster.level}{monster.level}</span>
                        <span className={difficulty.color}>{difficulty.label}</span>
                      </div>

                      {/* Статы монстра */}
                      <div className="flex gap-1 text-[10px] mb-2">
                        <span className="bg-red-500/20 text-red-400 px-1.5 py-0.5 rounded">
                          ❤️{monster.hp}
                        </span>
                        <span className="bg-orange-500/20 text-orange-400 px-1.5 py-0.5 rounded">
                          ⚔️{monster.attack}
                        </span>
                        <span className="bg-blue-500/20 text-blue-400 px-1.5 py-0.5 rounded">
                          🛡️{monster.defense}
                        </span>
                      </div>

                      {/* Награды и кнопка */}
                      <div className="flex items-center justify-between">
                        <div className="flex gap-2 text-[10px]">
                          <span className="text-purple-400">✨{monster.xpReward}</span>
                          <span className="text-amber-400">💰{monster.currencyReward}-{monster.currencyRewardMax}</span>
                        </div>
                        
                        <button
                          onClick={() => onStartBattle(monster.id)}
                          disabled={!canFight || isLoading}
                          className={`
                            px-3 py-1 rounded-lg text-xs font-medium transition-all
                            ${!canFight || isLoading
                              ? "bg-gray-700 text-gray-500 cursor-not-allowed"
                              : monster.isBoss
                                ? "bg-red-500 hover:bg-red-400 text-white"
                                : "bg-purple-500 hover:bg-purple-400 text-white"
                            }
                          `}
                        >
                          {isLoading ? "..." : !canFight ? "💤" : "⚔️ Бой"}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
