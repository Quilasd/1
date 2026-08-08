// Система локализации для MMORPG
// Все пользовательские строки на русском языке

export const t = {
  // Общие
  loading: "Загрузка...",
  error: "Ошибка",
  continue: "Продолжить",
  cancel: "Отмена",
  confirm: "Подтвердить",
  back: "Назад",
  save: "Сохранить",
  close: "Закрыть",
  
  // Навигация
  nav: {
    world: "Мир",
    battle: "Бой",
    inventory: "Инвентарь",
    character: "Персонаж",
  },
  
  // Игрок
  player: {
    level: "Ур.",
    levelFull: "Уровень",
    xp: "Опыт",
    hp: "ОЗ",
    mp: "МП",
    energy: "Энергия",
    currency: "Золото",
  },
  
  // Характеристики
  stats: {
    attack: "Атака",
    defense: "Защита",
    agility: "Ловкость",
    vitality: "Живучесть",
    luck: "Удача",
    totalAttack: "Общая атака",
    totalDefense: "Общая защита",
  },
  
  // Бой
  battle: {
    title: "Бой",
    turn: "Ход",
    vs: "ПРОТИВ",
    attack: "Атака",
    defend: "Защита",
    escape: "Бежать",
    items: "Предметы",
    skills: "Навыки",
    
    // Лог боя
    battleStarted: "Бой начался против",
    youAttack: "Вы атаковали",
    youDefend: "Вы приняли защитную стойку",
    criticalHit: "КРИТ!",
    damage: "урона",
    enemyAttack: "атакует вас",
    escaped: "Вы сбежали от",
    escapeFailed: "Не удалось сбежать!",
    
    // Результаты
    victory: "ПОБЕДА!",
    defeat: "ПОРАЖЕНИЕ",
    escaped_title: "ПОБЕГ",
    victoryMessage: "побеждён!",
    defeatMessage: "Вы были побеждены...",
    escapedMessage: "Вы успешно сбежали от",
    
    // Награды
    rewards: "Награды",
    xpGained: "Опыт",
    goldGained: "Золото",
    itemsFound: "Получено",
    levelUp: "НОВЫЙ УРОВЕНЬ!",
    nowLevel: "Теперь вы уровень",
    
    // Состояния
    needHeal: "Нужно лечение",
    cannotFight: "Нельзя сражаться",
    noActiveBattle: "Нет активного боя",
    alreadyInBattle: "У вас уже есть активный бой",
    
    // Сложность
    easy: "Легко",
    normal: "Нормально",
    hard: "Сложно",
    dangerous: "Опасно",
    deadly: "Смертельно",
    
    returnToLocation: "Вернуться",
  },
  
  // Инвентарь
  inventory: {
    title: "Инвентарь",
    yourGold: "Ваше золото",
    items: "Предметы",
    space: "Слотов",
    search: "Поиск предметов...",
    sort: "Сортировка",
    
    // Категории
    categories: {
      all: "Все",
      equipment: "Снаряжение",
      weapon: "Оружие",
      armor: "Броня",
      helmet: "Шлемы",
      boots: "Обувь",
      accessory: "Аксессуары",
      consumable: "Расходники",
      resource: "Ресурсы",
      quest_item: "Квестовые",
    },
    
    // Сортировка
    sortOptions: {
      name: "По названию",
      rarity: "По редкости",
      quantity: "По количеству",
      value: "По стоимости",
    },
    sortAsc: "По возрастанию",
    sortDesc: "По убыванию",
    
    // Действия
    use: "Использовать",
    equip: "Экипировать",
    unequip: "Снять",
    sell: "Продать",
    drop: "Выбросить",
    sellFor: "Продать за",
    
    // Пустые состояния
    empty: "Инвентарь пуст",
    emptyCategory: "В этой категории нет предметов",
    emptyHint: "Побеждайте монстров, чтобы найти добычу!",
    
    // Детали предмета
    quantity: "Количество",
    sellPrice: "Цена продажи",
    requiredLevel: "Требуемый уровень",
    effects: "Эффекты",
    restoresHp: "Восстанавливает ОЗ",
    restoresMp: "Восстанавливает МП",
    restoresEnergy: "Восстанавливает энергию",
  },
  
  // Редкость
  rarity: {
    common: "Обычный",
    uncommon: "Необычный",
    rare: "Редкий",
    epic: "Эпический",
    legendary: "Легендарный",
    mythic: "Мифический",
  },
  
  // Типы предметов
  itemType: {
    weapon: "Оружие",
    armor: "Броня",
    helmet: "Шлем",
    boots: "Обувь",
    accessory: "Аксессуар",
    consumable: "Расходник",
    resource: "Ресурс",
    quest_item: "Квестовый",
  },
  
  // Мир
  world: {
    title: "Мир",
    currentLocation: "Текущая локация",
    travel: "Путешествие",
    travelTo: "Отправиться",
    explore: "Исследовать",
    worldMap: "Карта мира",
    connectedLocations: "Доступные направления",
    
    // Особенности локаций
    features: {
      monsters: "Монстры",
      shop: "Магазин",
      healing: "Лечение",
      work: "Работа",
    },
    
    // Требования
    levelRequired: "Требуется уровень",
    locked: "Заблокировано",
    accessible: "Доступно",
    here: "Вы здесь",
    
    // Зоны
    safeZone: "Безопасная зона",
    safeZoneDesc: "Здесь нет монстров",
    dangerZone: "Опасная зона",
    
    // Типы локаций
    locationType: {
      city: "Город",
      field: "Поле",
      forest: "Лес",
      dungeon: "Подземелье",
      water: "Водоём",
      mine: "Шахта",
      ruins: "Руины",
    },
  },
  
  // Персонаж
  character: {
    title: "Персонаж",
    stats: "Характеристики",
    equipment: "Снаряжение",
    statistics: "Статистика",
    vitals: "Показатели",
    
    // Слоты экипировки
    slots: {
      weapon: "Оружие",
      armor: "Броня",
      helmet: "Шлем",
      boots: "Обувь",
      accessory: "Аксессуар",
    },
    emptySlot: "Пусто",
    
    // Статистика
    statsLabels: {
      monstersKilled: "Монстров убито",
      bossesKilled: "Боссов убито",
      battlesWon: "Побед",
      battlesLost: "Поражений",
      questsCompleted: "Квестов выполнено",
      workCompleted: "Работ выполнено",
      totalCurrencyEarned: "Всего заработано",
    },
  },
  
  // Монстры
  monster: {
    boss: "БОСС",
    level: "Ур.",
  },
  
  // Создание персонажа
  creation: {
    title: "Создание персонажа",
    enterName: "Введите имя...",
    nameHint: "символов",
    characterName: "Имя персонажа",
    beginAdventure: "Начать приключение",
    adventureAwaits: "Приключение ждёт вас в мире",
  },
  
  // Ошибки
  errors: {
    connectionError: "Ошибка соединения",
    tryAgain: "Попробовать снова",
    unauthorized: "Не авторизован",
    playerNotFound: "Персонаж не найден",
    itemNotFound: "Предмет не найден",
    notEnoughItems: "Недостаточно предметов",
    cannotSell: "Нельзя продать",
    cannotUse: "Нельзя использовать",
    cannotEquip: "Нельзя экипировать",
  },
  
  // Уведомления
  notifications: {
    itemUsed: "Использовано",
    itemEquipped: "Экипировано",
    itemUnequipped: "Снято",
    itemSold: "Продано",
    traveledTo: "Вы прибыли в",
  },
};

// Вспомогательные функции
export function getRarityName(rarity: string): string {
  return t.rarity[rarity as keyof typeof t.rarity] || rarity;
}

export function getItemTypeName(type: string): string {
  return t.itemType[type as keyof typeof t.itemType] || type;
}

export function getCategoryName(category: string): string {
  return t.inventory.categories[category as keyof typeof t.inventory.categories] || category;
}

export function getDifficultyLabel(levelDiff: number): { label: string; color: string } {
  if (levelDiff >= 5) return { label: `💀 ${t.battle.deadly}`, color: "text-red-500" };
  if (levelDiff >= 3) return { label: `💀 ${t.battle.dangerous}`, color: "text-red-400" };
  if (levelDiff >= 1) return { label: `⚠️ ${t.battle.hard}`, color: "text-orange-400" };
  if (levelDiff <= -3) return { label: t.battle.easy, color: "text-gray-500" };
  return { label: t.battle.normal, color: "text-green-400" };
}
