"use client";

import { t } from "@/lib/i18n";
import { RARITY_COLORS } from "@/lib/config";
import type { PlayerWithStats, Equipment, PlayerStatistics } from "@/lib/types";

interface CharacterViewProps {
  player: PlayerWithStats;
  equipment: Equipment | null;
  statistics: PlayerStatistics | null;
}

// Компонент прогресс-бара
function StatBar({ 
  current, 
  max, 
  color 
}: { 
  current: number; 
  max: number; 
  color: string;
}) {
  const percent = (current / max) * 100;
  return (
    <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
      <div 
        className={`h-full rounded-full transition-all duration-300 ${color}`}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}

export function CharacterView({ player, equipment, statistics }: CharacterViewProps) {
  const attackBonus = player.totalAttack - player.attack;
  const defenseBonus = player.totalDefense - player.defense;
  const agilityBonus = player.totalAgility - player.agility;
  const vitalityBonus = player.totalVitality - player.vitality;
  const luckBonus = player.totalLuck - player.luck;
  
  const xpPercent = (player.xp / player.xpToNextLevel) * 100;
  
  const equipmentSlots = [
    { key: "weapon" as const, icon: "⚔️", label: t.character.slots.weapon },
    { key: "armor" as const, icon: "🛡️", label: t.character.slots.armor },
    { key: "helmet" as const, icon: "⛑️", label: t.character.slots.helmet },
    { key: "boots" as const, icon: "👢", label: t.character.slots.boots },
    { key: "accessory" as const, icon: "💍", label: t.character.slots.accessory },
  ];

  return (
    <div className="p-4 pb-24 space-y-4">
      {/* Профиль персонажа */}
      <div className="bg-gradient-to-br from-purple-900/30 to-gray-900/60 rounded-2xl p-4 border border-purple-500/20">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-20 h-20 bg-gradient-to-br from-purple-600 to-purple-400 rounded-2xl flex items-center justify-center text-3xl font-bold text-white shadow-lg shadow-purple-500/30 border-2 border-purple-400/50">
            {player.characterName.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1">
            <h2 className="text-xl font-bold text-white">{player.characterName}</h2>
            <p className="text-purple-400 font-medium">⭐ {t.player.levelFull} {player.level}</p>
            
            {/* XP Bar */}
            <div className="mt-2">
              <div className="flex justify-between text-xs text-gray-400 mb-1">
                <span>{t.player.xp}</span>
                <span>{player.xp} / {player.xpToNextLevel}</span>
              </div>
              <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-purple-600 to-purple-400 rounded-full transition-all duration-300"
                  style={{ width: `${xpPercent}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Показатели */}
      <div className="bg-gray-900/60 rounded-2xl p-4 border border-gray-800">
        <h3 className="text-sm font-semibold text-gray-400 mb-3">{t.character.vitals}</h3>
        <div className="space-y-3">
          {/* HP */}
          <div>
            <div className="flex justify-between items-center text-sm mb-1">
              <span className="text-red-400 flex items-center gap-1">❤️ {t.player.hp}</span>
              <span className="text-gray-300">{player.hp} / {player.totalMaxHp}</span>
            </div>
            <StatBar current={player.hp} max={player.totalMaxHp} color="bg-gradient-to-r from-red-600 to-red-400" />
          </div>
          
          {/* MP */}
          <div>
            <div className="flex justify-between items-center text-sm mb-1">
              <span className="text-blue-400 flex items-center gap-1">🔷 {t.player.mp}</span>
              <span className="text-gray-300">{player.mp} / {player.totalMaxMp}</span>
            </div>
            <StatBar current={player.mp} max={player.totalMaxMp} color="bg-gradient-to-r from-blue-600 to-blue-400" />
          </div>
          
          {/* Energy */}
          <div>
            <div className="flex justify-between items-center text-sm mb-1">
              <span className="text-amber-400 flex items-center gap-1">⚡ {t.player.energy}</span>
              <span className="text-gray-300">{player.energy} / {player.maxEnergy}</span>
            </div>
            <StatBar current={player.energy} max={player.maxEnergy} color="bg-gradient-to-r from-amber-600 to-amber-400" />
          </div>
        </div>
      </div>
      
      {/* Характеристики */}
      <div className="bg-gray-900/60 rounded-2xl p-4 border border-gray-800">
        <h3 className="text-sm font-semibold text-gray-400 mb-3">{t.character.stats}</h3>
        <div className="grid grid-cols-2 gap-2">
          <StatItem icon="⚔️" label={t.stats.attack} value={player.totalAttack} bonus={attackBonus} />
          <StatItem icon="🛡️" label={t.stats.defense} value={player.totalDefense} bonus={defenseBonus} />
          <StatItem icon="💨" label={t.stats.agility} value={player.totalAgility} bonus={agilityBonus} />
          <StatItem icon="💪" label={t.stats.vitality} value={player.totalVitality} bonus={vitalityBonus} />
          <StatItem icon="🍀" label={t.stats.luck} value={player.totalLuck} bonus={luckBonus} />
        </div>
      </div>
      
      {/* Экипировка */}
      <div className="bg-gray-900/60 rounded-2xl p-4 border border-gray-800">
        <h3 className="text-sm font-semibold text-gray-400 mb-3">{t.character.equipment}</h3>
        <div className="space-y-2">
          {equipmentSlots.map(({ key, icon, label }) => {
            const item = equipment?.[key];
            
            return (
              <div
                key={key}
                className="flex items-center gap-3 p-2 bg-gray-800/50 rounded-xl"
              >
                <div className="w-10 h-10 bg-gray-700/50 rounded-lg flex items-center justify-center text-xl">
                  {icon}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs text-gray-500">{label}</div>
                  {item ? (
                    <div 
                      className="text-sm font-medium truncate"
                      style={{ color: RARITY_COLORS[item.rarity] }}
                    >
                      {item.icon} {item.name}
                    </div>
                  ) : (
                    <div className="text-sm text-gray-600">{t.character.emptySlot}</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      
      {/* Статистика */}
      {statistics && (
        <div className="bg-gray-900/60 rounded-2xl p-4 border border-gray-800">
          <h3 className="text-sm font-semibold text-gray-400 mb-3">{t.character.statistics}</h3>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <StatBlock label={t.character.statsLabels.monstersKilled} value={statistics.monstersKilled} />
            <StatBlock label={t.character.statsLabels.bossesKilled} value={statistics.bossesKilled} />
            <StatBlock label={t.character.statsLabels.battlesWon} value={statistics.battlesWon} color="text-green-400" />
            <StatBlock label={t.character.statsLabels.battlesLost} value={statistics.battlesLost} color="text-red-400" />
            <StatBlock label={t.character.statsLabels.questsCompleted} value={statistics.questsCompleted} />
            <StatBlock label={t.character.statsLabels.workCompleted} value={statistics.workCompleted} />
          </div>
          <div className="mt-2 pt-2 border-t border-gray-800">
            <div className="flex justify-between items-center">
              <span className="text-gray-500 text-xs">{t.character.statsLabels.totalCurrencyEarned}</span>
              <span className="text-amber-400 font-semibold">💰 {statistics.totalCurrencyEarned.toLocaleString()}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatItem({ 
  icon, 
  label, 
  value, 
  bonus 
}: { 
  icon: string; 
  label: string; 
  value: number; 
  bonus: number;
}) {
  return (
    <div className="flex items-center justify-between p-2 bg-gray-800/50 rounded-lg">
      <div className="flex items-center gap-2">
        <span>{icon}</span>
        <span className="text-gray-400 text-xs">{label}</span>
      </div>
      <div className="flex items-center gap-1">
        <span className="text-white font-semibold text-sm">{value}</span>
        {bonus > 0 && (
          <span className="text-green-400 text-xs">+{bonus}</span>
        )}
      </div>
    </div>
  );
}

function StatBlock({ 
  label, 
  value, 
  color = "text-white" 
}: { 
  label: string; 
  value: number; 
  color?: string;
}) {
  return (
    <div className="p-2 bg-gray-800/50 rounded-lg">
      <div className="text-gray-500 text-xs truncate">{label}</div>
      <div className={`font-semibold ${color}`}>{value.toLocaleString()}</div>
    </div>
  );
}
