"use client";

import { useState, useEffect, useRef } from "react";
import { t } from "@/lib/i18n";
import { Button } from "@/components/ui/Button";
import type { BattleData } from "@/hooks/useGame";
import type { PlayerWithStats } from "@/lib/types";

interface ActiveBattleProps {
  battle: BattleData;
  player: PlayerWithStats;
  isLoading: boolean;
  onAction: (action: "attack" | "defend" | "escape") => Promise<void>;
  onClose: () => void;
}

// Компонент для всплывающего урона
function FloatingDamage({ 
  damage, 
  isCrit, 
  isPlayer 
}: { 
  damage: number; 
  isCrit: boolean; 
  isPlayer: boolean;
}) {
  return (
    <div 
      className={`
        absolute text-lg font-bold animate-bounce pointer-events-none
        ${isPlayer ? "right-0 text-red-400" : "left-0 text-green-400"}
        ${isCrit ? "text-xl text-amber-400" : ""}
      `}
      style={{ top: "-20px" }}
    >
      -{damage} {isCrit && "💥"}
    </div>
  );
}

// HP Bar компонент
function HPBar({ current, max, color = "red" }: { current: number; max: number; color?: string }) {
  const percent = Math.max(0, (current / max) * 100);
  const gradients: Record<string, string> = {
    red: "from-red-600 to-red-400",
    green: "from-green-600 to-green-400",
    blue: "from-blue-600 to-blue-400",
  };
  
  return (
    <div className="w-full">
      <div className="h-2 bg-gray-800 rounded-full overflow-hidden border border-gray-700">
        <div 
          className={`h-full bg-gradient-to-r ${gradients[color]} rounded-full transition-all duration-500`}
          style={{ width: `${percent}%` }}
        />
      </div>
      <div className="text-center text-xs text-gray-400 mt-0.5">
        {current} / {max}
      </div>
    </div>
  );
}

export function ActiveBattle({
  battle,
  player,
  isLoading,
  onAction,
  onClose,
}: ActiveBattleProps) {
  const logRef = useRef<HTMLDivElement>(null);
  const [showRewards, setShowRewards] = useState(false);
  const [playerShake, setPlayerShake] = useState(false);
  const [enemyShake, setEnemyShake] = useState(false);

  // Прокрутка лога вниз
  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [battle.battle.battleLog]);

  // Показ наград при победе
  useEffect(() => {
    if (battle.battle.status === "victory" && battle.rewards) {
      setShowRewards(true);
    }
  }, [battle.battle.status, battle.rewards]);

  // Анимация урона
  useEffect(() => {
    const lastLog = battle.battle.battleLog[battle.battle.battleLog.length - 1] || "";
    if (lastLog.includes("атаковал вас") || lastLog.includes("attacked you")) {
      setPlayerShake(true);
      setTimeout(() => setPlayerShake(false), 300);
    }
    if (lastLog.includes("Вы атаковали") || lastLog.includes("You attacked")) {
      setEnemyShake(true);
      setTimeout(() => setEnemyShake(false), 300);
    }
  }, [battle.battle.battleLog]);

  const isBattleActive = battle.battle.status === "active";
  const isVictory = battle.battle.status === "victory";
  const isDefeat = battle.battle.status === "defeat";
  const isEscaped = battle.battle.status === "escaped";

  // Перевод лога боя
  const translateLog = (log: string): string => {
    return log
      .replace("Battle started against", "⚔️ Бой начался против")
      .replace("You attacked", "⚔️ Вы атаковали")
      .replace("for", "на")
      .replace("damage", "урона")
      .replace("CRITICAL HIT!", "💥 КРИТИЧЕСКИЙ УДАР!")
      .replace("attacked you", "атакует вас")
      .replace("Your defense reduced the incoming damage!", "🛡️ Ваша защита снизила урон!")
      .replace("You take a defensive stance", "🛡️ Вы приняли защитную стойку")
      .replace("Victory! You defeated", "🎉 Победа! Вы победили")
      .replace("You were defeated by", "💀 Вы были побеждены")
      .replace("You successfully escaped from", "🏃 Вы сбежали от")
      .replace("You tried to escape but", "🏃 Вы пытались сбежать, но")
      .replace("blocked your path!", "преградил путь!");
  };

  // Экран победы
  if (isVictory && showRewards) {
    return (
      <div className="fixed inset-0 bg-black/95 z-50 flex flex-col items-center justify-center p-4">
        <div className="text-center max-w-sm w-full animate-fade-in">
          {/* Иконка победы */}
          <div className="relative mb-4">
            <div className="text-6xl animate-bounce">🏆</div>
            <div className="absolute inset-0 bg-amber-500/20 blur-3xl -z-10" />
          </div>
          
          <h1 className="text-2xl font-bold text-amber-400 mb-1">{t.battle.victory}</h1>
          <p className="text-gray-400 mb-6">
            {battle.monster.icon} {battle.monster.name} {t.battle.victoryMessage}
          </p>

          {/* Награды */}
          <div className="bg-gray-900/80 border border-amber-500/30 rounded-2xl p-4 mb-4">
            <h3 className="text-sm font-semibold text-amber-400 mb-3">{t.battle.rewards}</h3>
            
            <div className="grid grid-cols-2 gap-3 mb-3">
              <div className="bg-purple-500/10 rounded-xl p-3 border border-purple-500/20">
                <div className="text-purple-400 text-lg font-bold">+{battle.rewards?.xp || 0}</div>
                <div className="text-xs text-gray-400">{t.battle.xpGained}</div>
              </div>
              <div className="bg-amber-500/10 rounded-xl p-3 border border-amber-500/20">
                <div className="text-amber-400 text-lg font-bold">+{battle.rewards?.currency || 0}</div>
                <div className="text-xs text-gray-400">{t.battle.goldGained}</div>
              </div>
            </div>
            
            {battle.rewards?.items && battle.rewards.items.length > 0 && (
              <div className="border-t border-gray-800 pt-3">
                <div className="text-xs text-gray-400 mb-2">{t.battle.itemsFound}</div>
                <div className="space-y-1">
                  {battle.rewards.items.map((item, i) => (
                    <div
                      key={i}
                      className="flex items-center gap-2 bg-gray-800/50 rounded-lg px-3 py-2"
                    >
                      <span className="text-lg">{item.icon}</span>
                      <span className="text-white text-sm flex-1">{item.name}</span>
                      <span className="text-gray-400 text-sm">×{item.quantity}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {battle.playerLeveledUp && (
              <div className="mt-3 p-3 bg-purple-500/20 border border-purple-500/50 rounded-xl">
                <div className="text-lg font-bold text-purple-400">⭐ {t.battle.levelUp}</div>
                <div className="text-white text-sm">{t.battle.nowLevel} {battle.newPlayerLevel}!</div>
              </div>
            )}
          </div>

          <Button fullWidth onClick={onClose} icon="✓">
            {t.continue}
          </Button>
        </div>
      </div>
    );
  }

  // Экран поражения
  if (isDefeat) {
    return (
      <div className="fixed inset-0 bg-black/95 z-50 flex flex-col items-center justify-center p-4">
        <div className="text-center max-w-sm w-full animate-fade-in">
          <div className="text-6xl mb-4 opacity-80">💀</div>
          <h1 className="text-2xl font-bold text-red-400 mb-1">{t.battle.defeat}</h1>
          <p className="text-gray-400 mb-6">
            {t.battle.defeatMessage}
          </p>
          <Button fullWidth variant="danger" onClick={onClose} icon="↩">
            {t.battle.returnToLocation}
          </Button>
        </div>
      </div>
    );
  }

  // Экран побега
  if (isEscaped) {
    return (
      <div className="fixed inset-0 bg-black/95 z-50 flex flex-col items-center justify-center p-4">
        <div className="text-center max-w-sm w-full animate-fade-in">
          <div className="text-6xl mb-4">🏃</div>
          <h1 className="text-2xl font-bold text-amber-400 mb-1">{t.battle.escaped_title}</h1>
          <p className="text-gray-400 mb-6">
            {t.battle.escapedMessage} {battle.monster.icon} {battle.monster.name}
          </p>
          <Button fullWidth variant="secondary" onClick={onClose} icon="↩">
            {t.battle.returnToLocation}
          </Button>
        </div>
      </div>
    );
  }

  // Активный бой
  return (
    <div className="fixed inset-0 bg-gradient-to-b from-gray-950 via-gray-900 to-gray-950 z-50 flex flex-col overflow-hidden">
      {/* Заголовок */}
      <div className="bg-gray-900/80 backdrop-blur-sm p-3 border-b border-purple-500/20">
        <div className="flex items-center justify-between">
          <span className="text-purple-400 font-semibold">⚔️ {t.battle.title}</span>
          <span className="text-xs text-gray-500 bg-gray-800 px-2 py-1 rounded">
            {t.battle.turn} {battle.battle.turn}
          </span>
        </div>
      </div>

      {/* Арена боя */}
      <div className="flex-1 flex flex-col justify-center px-4 py-2">
        {/* Участники боя */}
        <div className="flex justify-between items-start gap-3 mb-4">
          {/* Игрок */}
          <div className={`flex-1 text-center ${playerShake ? "animate-shake" : ""}`}>
            <div className="relative inline-block">
              <div className="w-16 h-16 mx-auto bg-gradient-to-br from-purple-600 to-purple-400 rounded-2xl flex items-center justify-center text-2xl font-bold text-white shadow-lg shadow-purple-500/30 border-2 border-purple-400/50">
                {player.characterName.charAt(0).toUpperCase()}
              </div>
              <div className="absolute -bottom-1 -right-1 bg-purple-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                {player.level}
              </div>
            </div>
            <h3 className="font-semibold text-white text-sm mt-2 truncate">
              {player.characterName}
            </h3>
            <div className="mt-2 px-2">
              <HPBar current={battle.battle.playerHp} max={battle.battle.playerMaxHp} color="green" />
            </div>
          </div>

          {/* VS */}
          <div className="flex flex-col items-center justify-center py-4">
            <div className="text-xl font-bold text-gray-600 bg-gray-800/50 w-10 h-10 rounded-full flex items-center justify-center">
              ⚔️
            </div>
          </div>

          {/* Монстр */}
          <div className={`flex-1 text-center ${enemyShake ? "animate-shake" : ""}`}>
            <div className="relative inline-block">
              <div className="w-16 h-16 mx-auto bg-gradient-to-br from-red-600 to-red-400 rounded-2xl flex items-center justify-center text-3xl shadow-lg shadow-red-500/30 border-2 border-red-400/50">
                {battle.monster.icon}
              </div>
              <div className="absolute -bottom-1 -right-1 bg-red-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                {battle.monster.level}
              </div>
            </div>
            <h3 className="font-semibold text-white text-sm mt-2 truncate">
              {battle.monster.name}
            </h3>
            <div className="mt-2 px-2">
              <HPBar current={battle.battle.monsterHp} max={battle.battle.monsterMaxHp} color="red" />
            </div>
          </div>
        </div>

        {/* Лог боя */}
        <div className="mb-4">
          <div
            ref={logRef}
            className="bg-gray-900/60 border border-gray-800 rounded-xl p-3 h-28 overflow-y-auto"
          >
            {battle.battle.battleLog.map((log, i) => (
              <div
                key={i}
                className={`text-xs py-0.5 ${
                  log.includes("CRITICAL") || log.includes("КРИТ")
                    ? "text-amber-400 font-semibold"
                    : log.includes("Victory") || log.includes("Победа")
                    ? "text-green-400 font-semibold"
                    : log.includes("defeated") || log.includes("побеждены")
                    ? "text-red-400"
                    : "text-gray-400"
                }`}
              >
                {translateLog(log)}
              </div>
            ))}
          </div>
        </div>

        {/* Кнопки действий */}
        {isBattleActive && (
          <div className="grid grid-cols-4 gap-2">
            <button
              onClick={() => onAction("attack")}
              disabled={isLoading}
              className="flex flex-col items-center gap-1 p-3 bg-red-500/20 hover:bg-red-500/30 border border-red-500/30 rounded-xl transition-all disabled:opacity-50 active:scale-95"
            >
              <span className="text-2xl">⚔️</span>
              <span className="text-[10px] text-red-400 font-medium">{t.battle.attack}</span>
            </button>
            
            <button
              onClick={() => onAction("defend")}
              disabled={isLoading}
              className="flex flex-col items-center gap-1 p-3 bg-blue-500/20 hover:bg-blue-500/30 border border-blue-500/30 rounded-xl transition-all disabled:opacity-50 active:scale-95"
            >
              <span className="text-2xl">🛡️</span>
              <span className="text-[10px] text-blue-400 font-medium">{t.battle.defend}</span>
            </button>
            
            <button
              onClick={() => onAction("escape")}
              disabled={isLoading}
              className="flex flex-col items-center gap-1 p-3 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/30 rounded-xl transition-all disabled:opacity-50 active:scale-95"
            >
              <span className="text-2xl">🏃</span>
              <span className="text-[10px] text-amber-400 font-medium">{t.battle.escape}</span>
            </button>
            
            <button
              disabled
              className="flex flex-col items-center gap-1 p-3 bg-gray-800/50 border border-gray-700 rounded-xl opacity-50 cursor-not-allowed"
            >
              <span className="text-2xl">🎒</span>
              <span className="text-[10px] text-gray-500 font-medium">{t.battle.items}</span>
            </button>
          </div>
        )}
        
        {isLoading && (
          <div className="text-center text-gray-400 text-sm mt-2 animate-pulse">
            {t.loading}
          </div>
        )}
      </div>
    </div>
  );
}
