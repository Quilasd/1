"use client";

import { useState } from "react";
import { t } from "@/lib/i18n";
import { Button } from "@/components/ui/Button";
import { GAME_CONFIG } from "@/lib/config";

interface CharacterCreationProps {
  onCreateCharacter: (name: string) => Promise<boolean>;
  isLoading: boolean;
}

export function CharacterCreation({ onCreateCharacter, isLoading }: CharacterCreationProps) {
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    
    const trimmedName = name.trim();
    
    if (trimmedName.length < 2) {
      setError("Имя должно содержать минимум 2 символа");
      return;
    }
    
    if (trimmedName.length > 32) {
      setError("Имя должно быть не длиннее 32 символов");
      return;
    }
    
    const success = await onCreateCharacter(trimmedName);
    if (!success) {
      setError("Не удалось создать персонажа. Попробуйте снова.");
    }
  };
  
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-gradient-to-b from-gray-900 via-purple-900/20 to-gray-900">
      {/* Логотип/Заголовок */}
      <div className="text-center mb-10 animate-fade-in">
        <div className="text-5xl mb-4">⚔️</div>
        <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent mb-2">
          {GAME_CONFIG.GAME_NAME}
        </h1>
        <p className="text-gray-400 text-sm">{GAME_CONFIG.GAME_DESCRIPTION}</p>
      </div>
      
      {/* Форма создания */}
      <div className="w-full max-w-sm">
        <div className="bg-gray-900/80 border border-purple-500/20 rounded-2xl p-6 backdrop-blur-sm">
          <h2 className="text-xl font-bold text-center mb-6 text-white">
            {t.creation.title}
          </h2>
          
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Превью аватара */}
            <div className="flex justify-center">
              <div className="w-24 h-24 bg-gradient-to-br from-purple-600 to-purple-400 rounded-2xl flex items-center justify-center text-4xl font-bold text-white shadow-lg shadow-purple-500/30 border-2 border-purple-400/50">
                {name.trim().charAt(0).toUpperCase() || "?"}
              </div>
            </div>
            
            {/* Поле ввода имени */}
            <div>
              <label className="block text-sm text-gray-400 mb-2">
                {t.creation.characterName}
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t.creation.enterName}
                maxLength={32}
                className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 transition-colors"
              />
              <p className="text-xs text-gray-500 mt-1 text-right">
                {name.length}/32 {t.creation.nameHint}
              </p>
            </div>
            
            {/* Ошибка */}
            {error && (
              <p className="text-red-400 text-sm text-center bg-red-500/10 border border-red-500/20 rounded-lg p-2">
                {error}
              </p>
            )}
            
            {/* Кнопка создания */}
            <Button
              type="submit"
              fullWidth
              size="lg"
              loading={isLoading}
              icon="⚔️"
            >
              {t.creation.beginAdventure}
            </Button>
          </form>
        </div>
        
        {/* Подсказка */}
        <p className="text-center text-gray-500 text-xs mt-6">
          {t.creation.adventureAwaits} {GAME_CONFIG.GAME_NAME}
        </p>
      </div>
    </div>
  );
}
