"use client";

import { t } from "@/lib/i18n";

interface NavigationProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

const TABS = [
  { id: "explore", icon: "🎮", label: "Игра" },
  { id: "world", icon: "🗺️", label: t.nav.world },
  { id: "battle", icon: "⚔️", label: t.nav.battle },
  { id: "inventory", icon: "🎒", label: t.nav.inventory },
  { id: "character", icon: "👤", label: t.nav.character },
];

export function Navigation({ activeTab, onTabChange }: NavigationProps) {
  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-gray-900/95 border-t border-purple-500/20 backdrop-blur-lg z-40">
      <div className="flex justify-around items-center py-1 px-1 safe-area-inset">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={`
              flex flex-col items-center gap-0.5 px-2 py-2 rounded-xl transition-all min-w-[50px]
              ${activeTab === tab.id 
                ? "text-purple-400 bg-purple-500/15 scale-105" 
                : "text-gray-500 hover:text-gray-300 active:scale-95"
              }
            `}
          >
            <span className="text-lg">{tab.icon}</span>
            <span className="text-[9px] font-medium">{tab.label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
}
