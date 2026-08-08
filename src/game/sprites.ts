// Sprite asset registry & loader for the 2D game world.
// Centralizes image paths, lazy-loading/caching, and monster/NPC → sprite
// mapping so the renderer (engine.ts) can draw proper anime-fantasy
// artwork instead of primitive shapes or emoji icons.

export const SPRITE_PATHS = {
  heroFront: "/sprites/characters/hero_front.png",
  heroBack: "/sprites/characters/hero_back.png",
  slime: "/sprites/monsters/slime.png",
  wolf: "/sprites/monsters/wolf.png",
  skeleton: "/sprites/monsters/skeleton.png",
  crystalGuardian: "/sprites/monsters/crystal_guardian.png",
  merchant: "/sprites/npc/merchant.png",
  guard: "/sprites/npc/guard.png",
} as const;

const imageCache = new Map<string, HTMLImageElement>();

/** Lazily creates & caches an HTMLImageElement for a given src. */
export function loadImage(src: string): HTMLImageElement {
  let img = imageCache.get(src);
  if (!img) {
    img = new Image();
    img.src = src;
    imageCache.set(src, img);
  }
  return img;
}

/** True once the browser has decoded the image and it has real dimensions. */
export function isImageReady(img: HTMLImageElement): boolean {
  return img.complete && img.naturalWidth > 0 && img.naturalHeight > 0;
}

/** Preload all core sprites (call once on mount so first frames aren't blank). */
export function preloadAllSprites(): void {
  Object.values(SPRITE_PATHS).forEach((src) => loadImage(src));
}

export interface MonsterVisual {
  src: string;
  hue: number; // hue-rotate degrees, tints reused sprites for variety
  saturate: number;
  brightness: number;
  heightScale: number; // relative size multiplier
}

const DEFAULT_MONSTER_VISUAL: Omit<MonsterVisual, "src"> = {
  hue: 0,
  saturate: 1,
  brightness: 1,
  heightScale: 1,
};

// Explicit mapping for the seeded monster roster (Russian names) so each
// creature reads as thematically consistent while reusing a small,
// hand-curated sprite set.
const MONSTER_VISUALS: Record<string, MonsterVisual> = {
  "Зелёный слизень": { src: SPRITE_PATHS.slime, hue: 0, saturate: 1, brightness: 1, heightScale: 0.85 },
  "Водяной дух": { src: SPRITE_PATHS.slime, hue: 165, saturate: 1.15, brightness: 1.1, heightScale: 0.95 },
  "Илистый краб": { src: SPRITE_PATHS.skeleton, hue: 300, saturate: 0.6, brightness: 1.05, heightScale: 0.8 },
  "Полевая крыса": { src: SPRITE_PATHS.wolf, hue: 30, saturate: 0.7, brightness: 0.95, heightScale: 0.7 },
  "Лесной волк": { src: SPRITE_PATHS.wolf, hue: 0, saturate: 1, brightness: 1, heightScale: 1 },
  "Ядовитый паук": { src: SPRITE_PATHS.wolf, hue: 250, saturate: 1.3, brightness: 0.85, heightScale: 0.85 },
  "Древесный росток": { src: SPRITE_PATHS.crystalGuardian, hue: 70, saturate: 0.9, brightness: 0.95, heightScale: 1 },
  "Осколок голема": { src: SPRITE_PATHS.crystalGuardian, hue: 190, saturate: 0.3, brightness: 0.9, heightScale: 0.9 },
  "Пещерная летучая мышь": { src: SPRITE_PATHS.wolf, hue: 260, saturate: 0.5, brightness: 0.75, heightScale: 0.7 },
  "Неупокоенный дух": { src: SPRITE_PATHS.slime, hue: 190, saturate: 0.2, brightness: 1.3, heightScale: 1 },
  "Скелет-воин": { src: SPRITE_PATHS.skeleton, hue: 0, saturate: 1, brightness: 1, heightScale: 1 },
  "Проклятое пугало": { src: SPRITE_PATHS.skeleton, hue: 30, saturate: 0.8, brightness: 0.9, heightScale: 1.05 },
  "Теневой ползун": { src: SPRITE_PATHS.wolf, hue: 280, saturate: 0.7, brightness: 0.55, heightScale: 0.9 },
  "Кристальный страж": { src: SPRITE_PATHS.crystalGuardian, hue: 0, saturate: 1, brightness: 1, heightScale: 1.2 },
  "Змей пустоты": { src: SPRITE_PATHS.wolf, hue: 285, saturate: 1.2, brightness: 0.8, heightScale: 1 },
  "Тёмный рыцарь": { src: SPRITE_PATHS.skeleton, hue: 220, saturate: 0.3, brightness: 0.65, heightScale: 1.15 },
  "Багровый маг": { src: SPRITE_PATHS.skeleton, hue: 340, saturate: 1.2, brightness: 0.95, heightScale: 1.1 },
  "Кровавый страж": { src: SPRITE_PATHS.crystalGuardian, hue: 340, saturate: 1.3, brightness: 0.85, heightScale: 1.5 },
};

// Deterministic fallback for any monster not in the explicit table
// (keeps the system extensible if new monsters are added to seed data).
const FALLBACK_SPRITES = [SPRITE_PATHS.slime, SPRITE_PATHS.wolf, SPRITE_PATHS.skeleton, SPRITE_PATHS.crystalGuardian];

function hashString(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = (h * 31 + s.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

export function getMonsterVisual(name: string): MonsterVisual {
  const known = MONSTER_VISUALS[name];
  if (known) return known;
  const h = hashString(name);
  const src = FALLBACK_SPRITES[h % FALLBACK_SPRITES.length];
  return {
    ...DEFAULT_MONSTER_VISUAL,
    src,
    hue: h % 360,
  };
}
