"use client";

import { useState, useEffect, useMemo } from "react";
import { t, getRarityName, getItemTypeName } from "@/lib/i18n";
import { GameCard } from "@/components/ui/GameCard";
import { Button } from "@/components/ui/Button";
import type { PlayerWithStats, InventoryItem } from "@/lib/types";
import { RARITY_COLORS } from "@/lib/config";

interface InventoryViewProps {
  player: PlayerWithStats;
  inventory: InventoryItem[];
  isLoading: boolean;
  onLoadInventory: (category?: string) => Promise<InventoryItem[]>;
  onUseItem: (itemId: number) => Promise<{ success: boolean; error?: string }>;
  onEquipItem: (itemId: number) => Promise<{ success: boolean; error?: string }>;
  onSellItem: (itemId: number, quantity: number) => Promise<{ success: boolean; error?: string }>;
}

const CATEGORIES = [
  { id: "all", label: t.inventory.categories.all, icon: "📦" },
  { id: "equipment", label: t.inventory.categories.equipment, icon: "⚔️" },
  { id: "consumable", label: t.inventory.categories.consumable, icon: "🧪" },
  { id: "resource", label: t.inventory.categories.resource, icon: "💎" },
];

const SORT_OPTIONS = [
  { id: "name", label: t.inventory.sortOptions.name },
  { id: "rarity", label: t.inventory.sortOptions.rarity },
  { id: "quantity", label: t.inventory.sortOptions.quantity },
  { id: "value", label: t.inventory.sortOptions.value },
];

const RARITY_ORDER = ["common", "uncommon", "rare", "epic", "legendary", "mythic"];

export function InventoryView({
  player,
  inventory,
  isLoading,
  onLoadInventory,
  onUseItem,
  onEquipItem,
  onSellItem,
}: InventoryViewProps) {
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("name");
  const [sortDesc, setSortDesc] = useState(false);
  const [showSortMenu, setShowSortMenu] = useState(false);

  // Загрузка инвентаря при смене категории
  useEffect(() => {
    onLoadInventory(selectedCategory);
  }, [selectedCategory, onLoadInventory]);

  // Фильтрация и сортировка
  const filteredItems = useMemo(() => {
    let items = [...inventory];

    // Фильтр по категории
    if (selectedCategory !== "all") {
      if (selectedCategory === "equipment") {
        items = items.filter(inv => 
          ["weapon", "armor", "helmet", "boots", "accessory"].includes(inv.item.type)
        );
      } else {
        items = items.filter(inv => inv.item.type === selectedCategory);
      }
    }

    // Поиск
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      items = items.filter(inv => 
        inv.item.name.toLowerCase().includes(query)
      );
    }

    // Сортировка
    items.sort((a, b) => {
      let comparison = 0;
      switch (sortBy) {
        case "name":
          comparison = a.item.name.localeCompare(b.item.name);
          break;
        case "rarity":
          comparison = RARITY_ORDER.indexOf(a.item.rarity) - RARITY_ORDER.indexOf(b.item.rarity);
          break;
        case "quantity":
          comparison = a.quantity - b.quantity;
          break;
        case "value":
          comparison = a.item.sellPrice - b.item.sellPrice;
          break;
      }
      return sortDesc ? -comparison : comparison;
    });

    return items;
  }, [inventory, selectedCategory, searchQuery, sortBy, sortDesc]);

  const handleUse = async (item: InventoryItem) => {
    setActionLoading(true);
    await onUseItem(item.itemId);
    setActionLoading(false);
    setSelectedItem(null);
  };

  const handleEquip = async (item: InventoryItem) => {
    setActionLoading(true);
    await onEquipItem(item.itemId);
    setActionLoading(false);
    setSelectedItem(null);
  };

  const handleSell = async (item: InventoryItem) => {
    setActionLoading(true);
    await onSellItem(item.itemId, 1);
    setActionLoading(false);
    setSelectedItem(null);
  };

  const totalItems = inventory.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <div className="p-4 pb-24 space-y-3">
      {/* Заголовок с золотом */}
      <div className="flex items-center justify-between bg-gray-900/60 rounded-xl p-3 border border-gray-800">
        <div>
          <div className="text-xs text-gray-400">{t.inventory.yourGold}</div>
          <div className="text-xl font-bold text-amber-400">💰 {player.currency.toLocaleString()}</div>
        </div>
        <div className="text-right">
          <div className="text-xs text-gray-400">{t.inventory.items}</div>
          <div className="text-lg font-semibold text-white">{totalItems}</div>
        </div>
      </div>

      {/* Поиск и сортировка */}
      <div className="flex gap-2">
        <div className="flex-1 relative">
          <input
            type="text"
            placeholder={t.inventory.search}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white"
            >
              ✕
            </button>
          )}
        </div>
        <div className="relative">
          <button
            onClick={() => setShowSortMenu(!showSortMenu)}
            className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-400 hover:text-white flex items-center gap-1"
          >
            <span>{sortDesc ? "↓" : "↑"}</span>
            <span>⇅</span>
          </button>
          {showSortMenu && (
            <div className="absolute right-0 top-full mt-1 bg-gray-800 border border-gray-700 rounded-lg py-1 z-10 min-w-[140px]">
              {SORT_OPTIONS.map(opt => (
                <button
                  key={opt.id}
                  onClick={() => {
                    if (sortBy === opt.id) {
                      setSortDesc(!sortDesc);
                    } else {
                      setSortBy(opt.id);
                      setSortDesc(false);
                    }
                    setShowSortMenu(false);
                  }}
                  className={`w-full px-3 py-1.5 text-left text-sm hover:bg-gray-700 ${
                    sortBy === opt.id ? "text-purple-400" : "text-gray-400"
                  }`}
                >
                  {opt.label} {sortBy === opt.id && (sortDesc ? "↓" : "↑")}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Категории */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-4 px-4">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setSelectedCategory(cat.id)}
            className={`
              flex items-center gap-1 px-2.5 py-1.5 rounded-lg whitespace-nowrap transition-all text-xs
              ${selectedCategory === cat.id
                ? "bg-purple-500/20 text-purple-400 border border-purple-500/50"
                : "bg-gray-800 text-gray-400 border border-gray-700 hover:border-gray-600"
              }
            `}
          >
            <span>{cat.icon}</span>
            <span>{cat.label}</span>
          </button>
        ))}
      </div>

      {/* Список предметов */}
      {isLoading ? (
        <div className="text-center py-8 text-gray-400">{t.loading}</div>
      ) : filteredItems.length === 0 ? (
        <div className="text-center py-12">
          <span className="text-4xl block mb-3 opacity-50">📦</span>
          <p className="text-gray-400">{t.inventory.emptyCategory}</p>
          <p className="text-gray-600 text-sm mt-1">{t.inventory.emptyHint}</p>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-2">
          {filteredItems.map((inv) => (
            <button
              key={inv.id}
              onClick={() => setSelectedItem(inv)}
              className="bg-gray-900/60 border border-gray-800 hover:border-gray-700 rounded-xl p-2 text-center transition-all active:scale-95"
              style={{ borderColor: `${RARITY_COLORS[inv.item.rarity]}30` }}
            >
              <div 
                className="w-10 h-10 mx-auto rounded-lg flex items-center justify-center text-xl mb-1"
                style={{ backgroundColor: `${RARITY_COLORS[inv.item.rarity]}15` }}
              >
                {inv.item.icon}
              </div>
              <div 
                className="text-xs font-medium truncate"
                style={{ color: RARITY_COLORS[inv.item.rarity] }}
              >
                {inv.item.name}
              </div>
              {inv.quantity > 1 && (
                <div className="text-[10px] text-gray-400">×{inv.quantity}</div>
              )}
            </button>
          ))}
        </div>
      )}

      {/* Модальное окно предмета */}
      {selectedItem && (
        <div 
          className="fixed inset-0 bg-black/80 z-50 flex items-end"
          onClick={() => setSelectedItem(null)}
        >
          <div 
            className="bg-gray-900 w-full rounded-t-3xl max-h-[80vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Заголовок */}
            <div className="sticky top-0 bg-gray-900 p-4 border-b border-gray-800">
              <div className="flex items-center gap-3">
                <div 
                  className="w-14 h-14 rounded-xl flex items-center justify-center text-3xl"
                  style={{ backgroundColor: `${RARITY_COLORS[selectedItem.item.rarity]}20` }}
                >
                  {selectedItem.item.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 
                    className="font-semibold truncate"
                    style={{ color: RARITY_COLORS[selectedItem.item.rarity] }}
                  >
                    {selectedItem.item.name}
                  </h3>
                  <p className="text-xs text-gray-400">
                    {getRarityName(selectedItem.item.rarity)} • {getItemTypeName(selectedItem.item.type)}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedItem(null)}
                  className="text-gray-400 hover:text-white p-2"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Контент */}
            <div className="p-4 space-y-4">
              {/* Описание */}
              {selectedItem.item.description && (
                <p className="text-gray-400 text-sm">{selectedItem.item.description}</p>
              )}

              {/* Количество */}
              <div className="flex justify-between text-sm">
                <span className="text-gray-400">{t.inventory.quantity}</span>
                <span className="text-white font-semibold">{selectedItem.quantity}</span>
              </div>

              {/* Статы для экипировки */}
              {["weapon", "armor", "helmet", "boots", "accessory"].includes(selectedItem.item.type) && (
                <div className="bg-gray-800/50 rounded-xl p-3 space-y-2">
                  <h4 className="text-xs font-semibold text-gray-400">{t.character.stats}</h4>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    {selectedItem.item.attackBonus > 0 && (
                      <div className="flex justify-between">
                        <span className="text-gray-400">{t.stats.attack}</span>
                        <span className="text-green-400">+{selectedItem.item.attackBonus}</span>
                      </div>
                    )}
                    {selectedItem.item.defenseBonus > 0 && (
                      <div className="flex justify-between">
                        <span className="text-gray-400">{t.stats.defense}</span>
                        <span className="text-green-400">+{selectedItem.item.defenseBonus}</span>
                      </div>
                    )}
                    {selectedItem.item.agilityBonus > 0 && (
                      <div className="flex justify-between">
                        <span className="text-gray-400">{t.stats.agility}</span>
                        <span className="text-green-400">+{selectedItem.item.agilityBonus}</span>
                      </div>
                    )}
                    {selectedItem.item.hpBonus > 0 && (
                      <div className="flex justify-between">
                        <span className="text-gray-400">{t.player.hp}</span>
                        <span className="text-green-400">+{selectedItem.item.hpBonus}</span>
                      </div>
                    )}
                  </div>
                  {selectedItem.item.levelRequirement > 1 && (
                    <div className="flex justify-between text-sm pt-2 border-t border-gray-700">
                      <span className="text-gray-400">{t.inventory.requiredLevel}</span>
                      <span className={player.level >= selectedItem.item.levelRequirement ? "text-green-400" : "text-red-400"}>
                        {selectedItem.item.levelRequirement}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Эффекты для расходников */}
              {selectedItem.item.type === "consumable" && (
                <div className="bg-gray-800/50 rounded-xl p-3 space-y-2">
                  <h4 className="text-xs font-semibold text-gray-400">{t.inventory.effects}</h4>
                  <div className="space-y-1 text-sm">
                    {selectedItem.item.hpRestore > 0 && (
                      <div className="flex justify-between">
                        <span className="text-gray-400">{t.inventory.restoresHp}</span>
                        <span className="text-green-400">+{selectedItem.item.hpRestore}</span>
                      </div>
                    )}
                    {selectedItem.item.mpRestore > 0 && (
                      <div className="flex justify-between">
                        <span className="text-gray-400">{t.inventory.restoresMp}</span>
                        <span className="text-blue-400">+{selectedItem.item.mpRestore}</span>
                      </div>
                    )}
                    {selectedItem.item.energyRestore > 0 && (
                      <div className="flex justify-between">
                        <span className="text-gray-400">{t.inventory.restoresEnergy}</span>
                        <span className="text-amber-400">+{selectedItem.item.energyRestore}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Цена продажи */}
              {selectedItem.item.sellPrice > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">{t.inventory.sellPrice}</span>
                  <span className="text-amber-400">💰 {selectedItem.item.sellPrice}</span>
                </div>
              )}

              {/* Действия */}
              <div className="space-y-2 pt-2">
                {selectedItem.item.type === "consumable" && (
                  <Button
                    fullWidth
                    onClick={() => handleUse(selectedItem)}
                    disabled={actionLoading}
                    loading={actionLoading}
                    icon="✨"
                  >
                    {t.inventory.use}
                  </Button>
                )}

                {["weapon", "armor", "helmet", "boots", "accessory"].includes(selectedItem.item.type) && (
                  <Button
                    fullWidth
                    onClick={() => handleEquip(selectedItem)}
                    disabled={actionLoading || player.level < selectedItem.item.levelRequirement}
                    loading={actionLoading}
                    icon="🛡️"
                  >
                    {player.level < selectedItem.item.levelRequirement
                      ? `${t.inventory.requiredLevel} ${selectedItem.item.levelRequirement}`
                      : t.inventory.equip}
                  </Button>
                )}

                {selectedItem.item.sellPrice > 0 && (
                  <Button
                    fullWidth
                    variant="secondary"
                    onClick={() => handleSell(selectedItem)}
                    disabled={actionLoading}
                    loading={actionLoading}
                    icon="💰"
                  >
                    {t.inventory.sellFor} {selectedItem.item.sellPrice}
                  </Button>
                )}

                <Button
                  fullWidth
                  variant="secondary"
                  onClick={() => setSelectedItem(null)}
                >
                  {t.cancel}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
