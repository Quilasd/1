"use client";

import { useState } from "react";
import { t } from "@/lib/i18n";
import { Button } from "@/components/ui/Button";
import type { Location, PlayerWithStats } from "@/lib/types";

interface WorldViewProps {
  player: PlayerWithStats;
  currentLocation: Location | null;
  locations: Location[];
  onTravel: (locationId: number) => Promise<boolean>;
  onExplore: () => void;
}

export function WorldView({ 
  player, 
  currentLocation, 
  locations, 
  onTravel,
  onExplore 
}: WorldViewProps) {
  const [selectedLocation, setSelectedLocation] = useState<Location | null>(null);
  const [traveling, setTraveling] = useState(false);

  if (!currentLocation) {
    return (
      <div className="p-4 text-center text-gray-400">
        <div className="animate-pulse">{t.loading}</div>
      </div>
    );
  }

  const connectedIds = currentLocation.connectedLocations || [];
  const connectedLocations = locations.filter(l => connectedIds.includes(l.id));

  const handleTravel = async (location: Location) => {
    setTraveling(true);
    await onTravel(location.id);
    setTraveling(false);
    setSelectedLocation(null);
  };

  return (
    <div className="p-4 pb-24 space-y-4">
      {/* Текущая локация */}
      <div className="bg-gradient-to-br from-purple-900/30 to-gray-900/60 rounded-2xl p-4 border border-purple-500/20">
        <div className="flex items-start gap-3 mb-3">
          <div className="w-14 h-14 bg-purple-500/20 rounded-xl flex items-center justify-center text-3xl border border-purple-500/30">
            {currentLocation.icon}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-white">{currentLocation.name}</h2>
              <span className="text-xs bg-purple-500/20 text-purple-400 px-2 py-0.5 rounded-full">
                📍 {t.world.here}
              </span>
            </div>
            <p className="text-sm text-gray-400 mt-1">{currentLocation.description}</p>
          </div>
        </div>

        {/* Особенности локации */}
        <div className="flex flex-wrap gap-2 mb-3">
          {currentLocation.hasMonsters && (
            <span className="px-2 py-1 bg-red-500/20 text-red-400 rounded-lg text-xs flex items-center gap-1">
              ⚔️ {t.world.features.monsters}
            </span>
          )}
          {currentLocation.hasShop && (
            <span className="px-2 py-1 bg-amber-500/20 text-amber-400 rounded-lg text-xs flex items-center gap-1">
              🏪 {t.world.features.shop}
            </span>
          )}
          {currentLocation.hasHealing && (
            <span className="px-2 py-1 bg-green-500/20 text-green-400 rounded-lg text-xs flex items-center gap-1">
              💚 {t.world.features.healing}
            </span>
          )}
          {currentLocation.hasWork && (
            <span className="px-2 py-1 bg-blue-500/20 text-blue-400 rounded-lg text-xs flex items-center gap-1">
              ⚒️ {t.world.features.work}
            </span>
          )}
        </div>

        {/* Кнопка исследования */}
        {currentLocation.hasMonsters && (
          <Button fullWidth onClick={onExplore} icon="🔍">
            {t.world.explore}
          </Button>
        )}
      </div>

      {/* Карта мира */}
      <div>
        <h3 className="text-sm font-semibold text-gray-400 mb-3 flex items-center gap-2">
          <span>🗺️</span>
          <span>{t.world.worldMap}</span>
        </h3>
        
        {/* Визуальная карта */}
        <div className="bg-gray-900/40 rounded-2xl p-4 border border-gray-800">
          <div className="grid grid-cols-3 gap-2">
            {locations.map((location) => {
              const isAccessible = player.level >= location.levelRequirement;
              const isCurrent = location.id === currentLocation.id;
              const isConnected = connectedIds.includes(location.id);
              
              return (
                <button
                  key={location.id}
                  onClick={() => !isCurrent && isAccessible && setSelectedLocation(location)}
                  disabled={isCurrent || !isAccessible}
                  className={`
                    relative p-3 rounded-xl text-center transition-all
                    ${isCurrent 
                      ? "bg-purple-500/20 border-2 border-purple-500 scale-105" 
                      : isAccessible
                        ? isConnected
                          ? "bg-gray-800/60 border border-gray-700 hover:border-purple-500/50 active:scale-95"
                          : "bg-gray-800/40 border border-gray-700/50 hover:border-gray-600"
                        : "bg-gray-800/20 border border-gray-800 opacity-50 cursor-not-allowed"
                    }
                  `}
                >
                  <div className="text-2xl mb-1">{location.icon}</div>
                  <div className={`text-[10px] font-medium truncate ${
                    isCurrent ? "text-purple-400" : isAccessible ? "text-white" : "text-gray-500"
                  }`}>
                    {location.name}
                  </div>
                  <div className="text-[9px] text-gray-500">
                    {t.player.level}{location.levelRequirement}
                  </div>
                  
                  {/* Индикатор текущей локации */}
                  {isCurrent && (
                    <div className="absolute -top-1 -right-1 w-3 h-3 bg-purple-500 rounded-full border-2 border-gray-900" />
                  )}
                  
                  {/* Замок для недоступных */}
                  {!isAccessible && (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-lg opacity-50">🔒</span>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Доступные направления */}
      <div>
        <h3 className="text-sm font-semibold text-gray-400 mb-2 flex items-center gap-2">
          <span>🚶</span>
          <span>{t.world.connectedLocations}</span>
        </h3>
        
        <div className="space-y-2">
          {connectedLocations.map((location) => {
            const isAccessible = player.level >= location.levelRequirement;
            
            return (
              <button
                key={location.id}
                onClick={() => isAccessible && setSelectedLocation(location)}
                disabled={!isAccessible}
                className={`
                  w-full flex items-center gap-3 p-3 rounded-xl transition-all
                  ${isAccessible 
                    ? "bg-gray-800/60 border border-gray-700 hover:border-purple-500/50 active:scale-[0.98]" 
                    : "bg-gray-800/30 border border-gray-800 opacity-50 cursor-not-allowed"
                  }
                `}
              >
                <div className="w-10 h-10 bg-gray-700/50 rounded-lg flex items-center justify-center text-xl">
                  {location.icon}
                </div>
                <div className="flex-1 text-left">
                  <div className="text-sm font-medium text-white">{location.name}</div>
                  <div className="text-xs text-gray-500">{t.player.level}{location.levelRequirement}+</div>
                </div>
                {isAccessible ? (
                  <span className="text-purple-400 text-lg">→</span>
                ) : (
                  <span className="text-gray-500 text-sm">🔒</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Модальное окно локации */}
      {selectedLocation && (
        <div 
          className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
          onClick={() => setSelectedLocation(null)}
        >
          <div 
            className="bg-gray-900 rounded-2xl w-full max-w-sm"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b border-gray-800">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-gray-800 rounded-xl flex items-center justify-center text-2xl">
                  {selectedLocation.icon}
                </div>
                <div className="flex-1">
                  <h3 className="font-bold text-white">{selectedLocation.name}</h3>
                  <p className="text-xs text-gray-400">{t.player.level}{selectedLocation.levelRequirement}+</p>
                </div>
                <button
                  onClick={() => setSelectedLocation(null)}
                  className="text-gray-400 hover:text-white p-1"
                >
                  ✕
                </button>
              </div>
            </div>
            
            <div className="p-4 space-y-3">
              <p className="text-sm text-gray-400">{selectedLocation.description}</p>
              
              <div className="flex flex-wrap gap-2">
                {selectedLocation.hasMonsters && (
                  <span className="px-2 py-1 bg-red-500/20 text-red-400 rounded text-xs">
                    ⚔️ {t.world.features.monsters}
                  </span>
                )}
                {selectedLocation.hasShop && (
                  <span className="px-2 py-1 bg-amber-500/20 text-amber-400 rounded text-xs">
                    🏪 {t.world.features.shop}
                  </span>
                )}
                {selectedLocation.hasHealing && (
                  <span className="px-2 py-1 bg-green-500/20 text-green-400 rounded text-xs">
                    💚 {t.world.features.healing}
                  </span>
                )}
              </div>
              
              <Button
                fullWidth
                onClick={() => handleTravel(selectedLocation)}
                loading={traveling}
                disabled={traveling}
                icon="🚶"
              >
                {t.world.travelTo}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
