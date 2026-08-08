"use client";

import { t } from "@/lib/i18n";
import type { PlayerWithStats } from "@/lib/types";

interface PlayerHeaderProps {
  player: PlayerWithStats;
}

export function PlayerHeader({ player }: PlayerHeaderProps) {
  const hpPercent = (player.hp / player.totalMaxHp) * 100;
  const mpPercent = (player.mp / player.totalMaxMp) * 100;
  const energyPercent = (player.energy / player.maxEnergy) * 100;
  const xpPercent = (player.xp / player.xpToNextLevel) * 100;

  return (
    <div className="bg-gradient-to-b from-gray-900 via-gray-900/95 to-transparent p-3 sticky top-0 z-30">
      {/* Верхняя строка: Аватар, Имя, Уровень, Золото */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 bg-gradient-to-br from-purple-600 to-purple-400 rounded-full flex items-center justify-center text-lg font-bold shadow-lg shadow-purple-500/20">
            {player.characterName.charAt(0).toUpperCase()}
          </div>
          <div>
            <h1 className="font-bold text-white text-sm leading-tight">{player.characterName}</h1>
            <div className="flex items-center gap-1 text-xs">
              <span className="text-purple-400">⭐ {t.player.level}{player.level}</span>
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-1 bg-amber-500/10 px-2 py-1 rounded-lg border border-amber-500/20">
          <span className="text-amber-400 text-sm">💰</span>
          <span className="text-amber-400 font-semibold text-sm">
            {player.currency.toLocaleString()}
          </span>
        </div>
      </div>
      
      {/* Полоски ресурсов */}
      <div className="grid grid-cols-2 gap-2">
        {/* HP */}
        <div className="space-y-0.5">
          <div className="flex justify-between items-center text-[10px]">
            <span className="text-red-400">❤️ {t.player.hp}</span>
            <span className="text-gray-400">{player.hp}/{player.totalMaxHp}</span>
          </div>
          <div className="h-1.5 bg-gray-800 rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-red-600 to-red-400 rounded-full transition-all duration-300"
              style={{ width: `${hpPercent}%` }}
            />
          </div>
        </div>
        
        {/* MP */}
        <div className="space-y-0.5">
          <div className="flex justify-between items-center text-[10px]">
            <span className="text-blue-400">🔷 {t.player.mp}</span>
            <span className="text-gray-400">{player.mp}/{player.totalMaxMp}</span>
          </div>
          <div className="h-1.5 bg-gray-800 rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-blue-600 to-blue-400 rounded-full transition-all duration-300"
              style={{ width: `${mpPercent}%` }}
            />
          </div>
        </div>
        
        {/* Energy */}
        <div className="space-y-0.5">
          <div className="flex justify-between items-center text-[10px]">
            <span className="text-amber-400">⚡ {t.player.energy}</span>
            <span className="text-gray-400">{player.energy}/{player.maxEnergy}</span>
          </div>
          <div className="h-1.5 bg-gray-800 rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-amber-600 to-amber-400 rounded-full transition-all duration-300"
              style={{ width: `${energyPercent}%` }}
            />
          </div>
        </div>
        
        {/* XP */}
        <div className="space-y-0.5">
          <div className="flex justify-between items-center text-[10px]">
            <span className="text-purple-400">✨ {t.player.xp}</span>
            <span className="text-gray-400">{player.xp}/{player.xpToNextLevel}</span>
          </div>
          <div className="h-1.5 bg-gray-800 rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-purple-600 to-purple-400 rounded-full transition-all duration-300"
              style={{ width: `${xpPercent}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
