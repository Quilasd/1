// 2D Game Engine — lightweight Canvas-based RPG engine
// Styled: anime medieval fantasy, sprite-based characters/monsters/NPCs
// over hand-painted procedural tiles & scenery.

import { loadImage, isImageReady, getMonsterVisual, SPRITE_PATHS } from "./sprites";

export interface Vec2 { x: number; y: number }
export interface Rect { x: number; y: number; w: number; h: number }

export interface GameEntity {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  type: "player" | "monster" | "npc" | "tree" | "rock" | "building" | "wall" | "zone" | "decor";
  solid: boolean;
  data?: Record<string, unknown>;
  render: (ctx: CanvasRenderingContext2D, camera: Vec2, entity: GameEntity, tick: number) => void;
}

export function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function distance(a: Vec2, b: Vec2): number {
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
}

export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

// Seeded pseudo-random (deterministic decorations)
function seededRand(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

// ===================== TILE RENDERING =====================

export function renderTile(
  ctx: CanvasRenderingContext2D,
  tile: number,
  px: number,
  py: number,
  ts: number,
  tx: number,
  ty: number,
) {
  const seed = tx * 1000 + ty;
  const r = seededRand(seed);

  switch (tile) {
    case 0: // Grass
      ctx.fillStyle = r < 0.3 ? "#3d8534" : r < 0.6 ? "#39792f" : "#357228";
      ctx.fillRect(px, py, ts + 1, ts + 1);
      // Grass blades
      if (r > 0.5) {
        ctx.fillStyle = "#4a9940";
        ctx.fillRect(px + r * 20, py + 6, 2, 5);
        ctx.fillRect(px + r * 12 + 8, py + 18, 2, 4);
      }
      if (r > 0.7) {
        ctx.fillStyle = "#e8c84a";
        ctx.beginPath();
        ctx.arc(px + r * 24, py + r * 28, 2, 0, Math.PI * 2);
        ctx.fill(); // tiny flower
      }
      break;

    case 1: // Path
      ctx.fillStyle = r < 0.4 ? "#a89878" : "#b5a48a";
      ctx.fillRect(px, py, ts + 1, ts + 1);
      // Pebbles
      ctx.fillStyle = "#9a8a72";
      if (r > 0.3) ctx.fillRect(px + 5, py + 12, 3, 2);
      if (r > 0.5) ctx.fillRect(px + 18, py + 22, 4, 3);
      if (r > 0.7) ctx.fillRect(px + 26, py + 8, 3, 2);
      // Path edge shadows
      ctx.fillStyle = "rgba(0,0,0,0.08)";
      ctx.fillRect(px, py, ts + 1, 2);
      break;

    case 2: // Water
      ctx.fillStyle = "#1a4f80";
      ctx.fillRect(px, py, ts + 1, ts + 1);
      ctx.fillStyle = "rgba(100,180,255,0.2)";
      ctx.fillRect(px + (r * 20), py + 10, 10, 2);
      ctx.fillRect(px + (r * 10) + 5, py + 22, 8, 2);
      break;

    case 3: // Dirt
      ctx.fillStyle = r < 0.5 ? "#7a6548" : "#6d5b3e";
      ctx.fillRect(px, py, ts + 1, ts + 1);
      ctx.fillStyle = "#846e52";
      if (r > 0.6) ctx.fillRect(px + 8, py + 14, 4, 3);
      break;

    case 4: // Stone floor (city)
      ctx.fillStyle = r < 0.3 ? "#505060" : r < 0.6 ? "#484858" : "#454555";
      ctx.fillRect(px, py, ts + 1, ts + 1);
      // Stone grid lines
      ctx.strokeStyle = "rgba(0,0,0,0.15)";
      ctx.lineWidth = 1;
      ctx.strokeRect(px + 0.5, py + 0.5, ts, ts);
      // Highlight
      ctx.fillStyle = "rgba(255,255,255,0.04)";
      ctx.fillRect(px + 1, py + 1, ts - 2, 2);
      break;

    case 5: // Forest grass (darker)
      ctx.fillStyle = r < 0.3 ? "#2a5224" : r < 0.6 ? "#274a20" : "#22431c";
      ctx.fillRect(px, py, ts + 1, ts + 1);
      // Dense grass blades
      ctx.fillStyle = "#305828";
      if (r > 0.3) {
        ctx.fillRect(px + r * 18, py + 8, 2, 6);
        ctx.fillRect(px + r * 10 + 10, py + 20, 2, 5);
      }
      if (r > 0.8) {
        ctx.fillStyle = "#1a3a14";
        ctx.fillRect(px + 4, py + 26, 3, 4);
      }
      // Mushroom
      if (r > 0.92) {
        ctx.fillStyle = "#c44";
        ctx.beginPath();
        ctx.arc(px + 14, py + 24, 3, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = "#888";
        ctx.fillRect(px + 13, py + 24, 2, 4);
      }
      break;
  }
}

// ===================== CHARACTER =====================

export function renderCharacter(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  size: number,
  color: string,
  direction: number,
  walking: boolean,
  tick: number,
  label?: string,
  hpPercent?: number,
) {
  const bounce = walking ? Math.sin(tick * 0.18) * 2.5 : Math.sin(tick * 0.04) * 0.5;
  const cx = sx + size / 2;
  const groundY = sy + size; // feet baseline (bottom of the tile)

  // Ground shadow — anchors the sprite firmly to the world
  ctx.fillStyle = "rgba(0,0,0,0.3)";
  ctx.beginPath();
  ctx.ellipse(cx, groundY - 2, size * 0.32, size * 0.11, 0, 0, Math.PI * 2);
  ctx.fill();

  // Facing up (direction 3) uses the back-view sprite; everything else uses
  // the front-view sprite (mirrored for a left-facing walk).
  const useBack = direction === 3;
  const img = loadImage(useBack ? SPRITE_PATHS.heroBack : SPRITE_PATHS.heroFront);
  const flip = direction === 1;

  const drawH = size * 1.95;
  const bodyTopY = groundY - drawH - bounce;

  if (isImageReady(img)) {
    const aspect = img.naturalWidth / img.naturalHeight;
    const drawW = drawH * aspect;
    ctx.save();
    if (flip) {
      ctx.translate(cx, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(img, -drawW / 2, bodyTopY, drawW, drawH);
    } else {
      ctx.drawImage(img, cx - drawW / 2, bodyTopY, drawW, drawH);
    }
    ctx.restore();
  } else {
    // Lightweight placeholder while the sprite decodes (first frames only)
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(cx - size * 0.22, bodyTopY + drawH * 0.35, size * 0.44, drawH * 0.55, 4);
    ctx.fill();
    ctx.fillStyle = "#e8c8a0";
    ctx.beginPath();
    ctx.arc(cx, bodyTopY + drawH * 0.22, size * 0.18, 0, Math.PI * 2);
    ctx.fill();
  }

  // Name label
  if (label) {
    ctx.font = "bold 9px sans-serif";
    ctx.textAlign = "center";
    ctx.strokeStyle = "rgba(0,0,0,0.7)";
    ctx.lineWidth = 3;
    ctx.strokeText(label, cx, bodyTopY - 6);
    ctx.fillStyle = "#e8e0ff";
    ctx.fillText(label, cx, bodyTopY - 6);
  }

  // HP bar
  if (hpPercent !== undefined) {
    const barW = 26;
    const barH = 3;
    const barX = cx - barW / 2;
    const barY = bodyTopY - 12;
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.fillRect(barX - 1, barY - 1, barW + 2, barH + 2);
    ctx.fillStyle = "#1a1a2e";
    ctx.fillRect(barX, barY, barW, barH);
    ctx.fillStyle = hpPercent > 0.5 ? "#22c55e" : hpPercent > 0.25 ? "#f59e0b" : "#ef4444";
    ctx.fillRect(barX, barY, barW * clamp(hpPercent, 0, 1), barH);
  }
}

// ===================== MONSTER =====================

export function renderMonster(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  size: number,
  icon: string,
  name: string,
  hpPercent: number,
  tick: number,
  isAggro: boolean,
) {
  const cx = sx + size / 2;
  const groundY = sy + size;
  const bounce = Math.sin(tick * 0.06 + sx * 0.1) * 2;
  const visual = getMonsterVisual(name);

  // Shadow
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.beginPath();
  ctx.ellipse(cx, groundY - 2, size * 0.35 * visual.heightScale, size * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();

  // Aggro glow ring + alert marker
  if (isAggro) {
    const pulse = 0.3 + Math.sin(tick * 0.1) * 0.15;
    ctx.strokeStyle = `rgba(239, 68, 68, ${pulse})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, groundY - size * 0.5, size * 0.75 * visual.heightScale, 0, Math.PI * 2);
    ctx.stroke();
  }

  const img = loadImage(visual.src);
  const drawH = size * 1.7 * visual.heightScale;
  const drawTopY = groundY - drawH - bounce;

  if (isImageReady(img)) {
    const aspect = img.naturalWidth / img.naturalHeight;
    const drawW = drawH * aspect;
    ctx.save();
    ctx.filter = `hue-rotate(${visual.hue}deg) saturate(${visual.saturate}) brightness(${visual.brightness})`;
    if (isAggro) {
      ctx.filter += " drop-shadow(0 0 6px rgba(239,68,68,0.7))";
    }
    ctx.drawImage(img, cx - drawW / 2, drawTopY, drawW, drawH);
    ctx.restore();
  } else {
    // Lightweight placeholder while the sprite decodes
    ctx.fillStyle = isAggro ? "rgba(100,20,20,0.5)" : "rgba(30,30,50,0.45)";
    ctx.beginPath();
    ctx.arc(cx, groundY - drawH / 2, size * 0.32 * visual.heightScale, 0, Math.PI * 2);
    ctx.fill();
  }

  if (isAggro) {
    ctx.fillStyle = "#ef4444";
    ctx.font = "bold 12px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("!", cx, drawTopY - 12);
  }

  // Name with level
  ctx.font = "bold 8px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.strokeStyle = "rgba(0,0,0,0.7)";
  ctx.lineWidth = 3;
  ctx.strokeText(name, cx, drawTopY - 4);
  ctx.fillStyle = isAggro ? "#ff8888" : "#ddd";
  ctx.fillText(name, cx, drawTopY - 4);

  // HP bar
  const barW = size - 4;
  const barH = 3;
  const barX = sx + 2;
  const barY = drawTopY - 9;
  ctx.fillStyle = "rgba(0,0,0,0.5)";
  ctx.fillRect(barX - 1, barY - 1, barW + 2, barH + 2);
  ctx.fillStyle = "#1a1a2e";
  ctx.fillRect(barX, barY, barW, barH);
  ctx.fillStyle = hpPercent > 0.5 ? "#22c55e" : hpPercent > 0.25 ? "#f59e0b" : "#ef4444";
  ctx.fillRect(barX, barY, barW * clamp(hpPercent, 0, 1), barH);
}

// ===================== NPC =====================

export type NpcKind = "merchant" | "guard";

/** Renders a static, idly-bobbing NPC sprite anchored to the ground. */
export function renderNpc(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  size: number,
  kind: NpcKind,
  tick: number,
  label?: string,
) {
  const cx = sx + size / 2;
  const groundY = sy + size;
  const idleBob = Math.sin(tick * 0.05 + sx * 0.05) * 1.2;

  // Shadow
  ctx.fillStyle = "rgba(0,0,0,0.28)";
  ctx.beginPath();
  ctx.ellipse(cx, groundY - 2, size * 0.3, size * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();

  const src = kind === "merchant" ? SPRITE_PATHS.merchant : SPRITE_PATHS.guard;
  const img = loadImage(src);
  const drawH = size * 1.85;
  const drawTopY = groundY - drawH - idleBob;

  if (isImageReady(img)) {
    const aspect = img.naturalWidth / img.naturalHeight;
    const drawW = drawH * aspect;
    ctx.drawImage(img, cx - drawW / 2, drawTopY, drawW, drawH);
  } else {
    ctx.fillStyle = kind === "merchant" ? "#8a6a3a" : "#5a6a7a";
    ctx.beginPath();
    ctx.roundRect(cx - size * 0.2, drawTopY + drawH * 0.3, size * 0.4, drawH * 0.6, 4);
    ctx.fill();
  }

  if (label) {
    ctx.font = "bold 9px sans-serif";
    ctx.textAlign = "center";
    ctx.strokeStyle = "rgba(0,0,0,0.7)";
    ctx.lineWidth = 3;
    ctx.strokeText(label, cx, drawTopY - 6);
    ctx.fillStyle = "#ffe9b0";
    ctx.fillText(label, cx, drawTopY - 6);
  }
}

// ===================== TREE =====================

export function renderTree(ctx: CanvasRenderingContext2D, sx: number, sy: number, size: number, variant: number) {
  const cx = sx + size / 2;

  // Shadow
  ctx.fillStyle = "rgba(0,0,0,0.15)";
  ctx.beginPath();
  ctx.ellipse(cx, sy + size, size * 0.3, size * 0.08, 0, 0, Math.PI * 2);
  ctx.fill();

  // Trunk
  const trunkW = variant === 2 ? 5 : 6;
  ctx.fillStyle = variant === 1 ? "#4a3628" : "#5d4037";
  ctx.fillRect(cx - trunkW / 2, sy + size * 0.5, trunkW, size * 0.48);
  // Trunk detail
  ctx.fillStyle = "rgba(0,0,0,0.15)";
  ctx.fillRect(cx - 1, sy + size * 0.55, 2, size * 0.35);

  // Foliage layers (from bottom to top for depth)
  const baseColors = [
    ["#1a5c1a", "#237023", "#1e6420"], // dark pine
    ["#2d6a2e", "#358035", "#2a6828"], // medium green
    ["#1b5020", "#245e28", "#1c5222"], // deep forest
  ];
  const colors = baseColors[variant % 3];

  // Bottom foliage
  ctx.fillStyle = colors[0];
  ctx.beginPath();
  ctx.arc(cx, sy + size * 0.45, size * 0.38, 0, Math.PI * 2);
  ctx.fill();

  // Middle foliage
  ctx.fillStyle = colors[1];
  ctx.beginPath();
  ctx.arc(cx - 2, sy + size * 0.35, size * 0.32, 0, Math.PI * 2);
  ctx.fill();

  // Top foliage
  ctx.fillStyle = colors[2];
  ctx.beginPath();
  ctx.arc(cx + 1, sy + size * 0.26, size * 0.26, 0, Math.PI * 2);
  ctx.fill();

  // Highlight
  ctx.fillStyle = "rgba(255,255,255,0.06)";
  ctx.beginPath();
  ctx.arc(cx - 3, sy + size * 0.28, size * 0.15, 0, Math.PI * 2);
  ctx.fill();
}

// ===================== ROCK =====================

export function renderRock(ctx: CanvasRenderingContext2D, sx: number, sy: number, size: number, variant: number = 0) {
  // Shadow
  ctx.fillStyle = "rgba(0,0,0,0.15)";
  ctx.beginPath();
  ctx.ellipse(sx + size / 2, sy + size * 0.85, size * 0.35, size * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();

  // Main rock shape
  ctx.fillStyle = variant === 0 ? "#5a5a64" : "#686878";
  ctx.beginPath();
  ctx.moveTo(sx + size * 0.1, sy + size * 0.75);
  ctx.quadraticCurveTo(sx, sy + size * 0.4, sx + size * 0.3, sy + size * 0.15);
  ctx.quadraticCurveTo(sx + size * 0.5, sy + size * 0.05, sx + size * 0.75, sy + size * 0.18);
  ctx.quadraticCurveTo(sx + size, sy + size * 0.45, sx + size * 0.85, sy + size * 0.8);
  ctx.quadraticCurveTo(sx + size * 0.5, sy + size * 0.9, sx + size * 0.1, sy + size * 0.75);
  ctx.fill();

  // Highlight
  ctx.fillStyle = "rgba(255,255,255,0.1)";
  ctx.beginPath();
  ctx.moveTo(sx + size * 0.25, sy + size * 0.2);
  ctx.quadraticCurveTo(sx + size * 0.45, sy + size * 0.1, sx + size * 0.65, sy + size * 0.2);
  ctx.quadraticCurveTo(sx + size * 0.5, sy + size * 0.35, sx + size * 0.3, sy + size * 0.3);
  ctx.closePath();
  ctx.fill();

  // Crack detail
  ctx.strokeStyle = "rgba(0,0,0,0.2)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(sx + size * 0.4, sy + size * 0.25);
  ctx.lineTo(sx + size * 0.45, sy + size * 0.55);
  ctx.lineTo(sx + size * 0.55, sy + size * 0.65);
  ctx.stroke();
}

// ===================== BUILDING =====================

export function renderBuilding(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  w: number,
  h: number,
  color: string,
  label: string,
  buildingType: string = "default",
) {
  const cx = sx + w / 2;

  // Shadow behind building
  ctx.fillStyle = "rgba(0,0,0,0.2)";
  ctx.fillRect(sx + 4, sy + 4, w, h);

  // Walls
  ctx.fillStyle = color;
  ctx.fillRect(sx, sy, w, h);

  // Wall texture (horizontal lines)
  ctx.strokeStyle = "rgba(0,0,0,0.08)";
  ctx.lineWidth = 1;
  for (let i = 0; i < h; i += 8) {
    ctx.beginPath();
    ctx.moveTo(sx, sy + i);
    ctx.lineTo(sx + w, sy + i);
    ctx.stroke();
  }

  // Wall edge highlight
  ctx.fillStyle = "rgba(255,255,255,0.08)";
  ctx.fillRect(sx, sy, 2, h);
  ctx.fillStyle = "rgba(0,0,0,0.12)";
  ctx.fillRect(sx + w - 2, sy, 2, h);

  // Roof
  const roofOverhang = 6;
  const roofColor = buildingType === "forge" ? "#6a3020" : buildingType === "healer" ? "#2a4a5a" : "#4a3020";
  ctx.fillStyle = roofColor;
  ctx.beginPath();
  ctx.moveTo(sx - roofOverhang, sy);
  ctx.lineTo(cx, sy - 20);
  ctx.lineTo(sx + w + roofOverhang, sy);
  ctx.closePath();
  ctx.fill();
  // Roof highlight
  ctx.fillStyle = "rgba(255,255,255,0.08)";
  ctx.beginPath();
  ctx.moveTo(sx - roofOverhang, sy);
  ctx.lineTo(cx, sy - 20);
  ctx.lineTo(cx, sy);
  ctx.closePath();
  ctx.fill();
  // Roof edge
  ctx.strokeStyle = "rgba(0,0,0,0.3)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(sx - roofOverhang, sy);
  ctx.lineTo(cx, sy - 20);
  ctx.lineTo(sx + w + roofOverhang, sy);
  ctx.stroke();

  // Windows
  const winY = sy + h * 0.25;
  ctx.fillStyle = "#2a3a5a";
  ctx.fillRect(sx + 8, winY, 10, 10);
  ctx.fillRect(sx + w - 18, winY, 10, 10);
  // Window light
  ctx.fillStyle = "rgba(255,200,100,0.3)";
  ctx.fillRect(sx + 9, winY + 1, 8, 8);
  ctx.fillRect(sx + w - 17, winY + 1, 8, 8);
  // Window frame
  ctx.strokeStyle = "#1a2a40";
  ctx.lineWidth = 1;
  ctx.strokeRect(sx + 8, winY, 10, 10);
  ctx.strokeRect(sx + w - 18, winY, 10, 10);
  // Window cross
  ctx.beginPath();
  ctx.moveTo(sx + 13, winY); ctx.lineTo(sx + 13, winY + 10);
  ctx.moveTo(sx + 8, winY + 5); ctx.lineTo(sx + 18, winY + 5);
  ctx.stroke();

  // Door
  const doorW = 14;
  const doorH = 20;
  ctx.fillStyle = "#2a1a0a";
  ctx.beginPath();
  ctx.roundRect(cx - doorW / 2, sy + h - doorH, doorW, doorH, [4, 4, 0, 0]);
  ctx.fill();
  // Door handle
  ctx.fillStyle = "#c8a832";
  ctx.beginPath();
  ctx.arc(cx + 4, sy + h - doorH / 2, 2, 0, Math.PI * 2);
  ctx.fill();
  // Door frame
  ctx.strokeStyle = "#1a0a00";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(cx - doorW / 2, sy + h - doorH, doorW, doorH, [4, 4, 0, 0]);
  ctx.stroke();

  // Sign board
  const signW = Math.min(w - 10, 80);
  const signH = 16;
  const signY = sy - 30;
  ctx.fillStyle = "rgba(20,10,5,0.85)";
  ctx.beginPath();
  ctx.roundRect(cx - signW / 2, signY, signW, signH, 4);
  ctx.fill();
  ctx.strokeStyle = "#8a6a3a";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(cx - signW / 2, signY, signW, signH, 4);
  ctx.stroke();

  // Label text on sign
  ctx.font = "bold 9px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#f0e0c0";
  ctx.fillText(label, cx, signY + signH / 2);
}

// ===================== WALL =====================

export function renderWall(ctx: CanvasRenderingContext2D, sx: number, sy: number, ts: number, variant: number) {
  // Base stone
  ctx.fillStyle = "#3a3a44";
  ctx.fillRect(sx, sy, ts, ts);

  // Stone blocks pattern
  ctx.strokeStyle = "rgba(0,0,0,0.2)";
  ctx.lineWidth = 1;
  ctx.strokeRect(sx + 1, sy + 1, ts / 2 - 1, ts / 2 - 1);
  ctx.strokeRect(sx + ts / 2, sy + 1, ts / 2 - 1, ts / 2 - 1);
  ctx.strokeRect(sx + 1, sy + ts / 2, ts / 2 - 1, ts / 2 - 1);

  // Top edge (battlements)
  ctx.fillStyle = "#444450";
  if (variant % 2 === 0) {
    ctx.fillRect(sx, sy, ts / 3, ts * 0.3);
    ctx.fillRect(sx + ts * 0.66, sy, ts / 3, ts * 0.3);
  } else {
    ctx.fillRect(sx + ts * 0.33, sy, ts / 3, ts * 0.3);
  }
  // Highlight
  ctx.fillStyle = "rgba(255,255,255,0.06)";
  ctx.fillRect(sx, sy, ts, 2);
}

// ===================== DECORATIONS =====================

export function renderLantern(ctx: CanvasRenderingContext2D, sx: number, sy: number, tick: number) {
  // Post
  ctx.fillStyle = "#3a3030";
  ctx.fillRect(sx + 3, sy + 8, 3, 20);
  // Lamp
  const glow = 0.3 + Math.sin(tick * 0.05) * 0.1;
  ctx.fillStyle = `rgba(255,200,80,${glow})`;
  ctx.beginPath();
  ctx.arc(sx + 4.5, sy + 8, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#c8a020";
  ctx.fillRect(sx + 1, sy + 4, 7, 7);
  ctx.fillStyle = "#f8d860";
  ctx.fillRect(sx + 2, sy + 5, 5, 5);
}

export function renderFence(ctx: CanvasRenderingContext2D, sx: number, sy: number, horizontal: boolean) {
  ctx.fillStyle = "#5a4030";
  if (horizontal) {
    ctx.fillRect(sx, sy + 10, 32, 3);
    ctx.fillRect(sx + 4, sy + 6, 3, 16);
    ctx.fillRect(sx + 26, sy + 6, 3, 16);
  } else {
    ctx.fillRect(sx + 14, sy, 3, 32);
    ctx.fillRect(sx + 10, sy + 4, 10, 3);
    ctx.fillRect(sx + 10, sy + 24, 10, 3);
  }
}

export function renderSignpost(ctx: CanvasRenderingContext2D, sx: number, sy: number, text: string) {
  // Post
  ctx.fillStyle = "#5a4030";
  ctx.fillRect(sx + 13, sy + 10, 4, 20);
  // Sign
  ctx.fillStyle = "#6a5040";
  ctx.fillRect(sx + 2, sy + 4, 26, 12);
  ctx.strokeStyle = "#4a3020";
  ctx.lineWidth = 1;
  ctx.strokeRect(sx + 2, sy + 4, 26, 12);
  // Text
  ctx.font = "bold 7px sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = "#e0d0b0";
  ctx.fillText(text, sx + 15, sy + 13);
}

export function renderBush(ctx: CanvasRenderingContext2D, sx: number, sy: number, size: number, variant: number) {
  const colors = ["#2a5a24", "#1e4e1a", "#326830"];
  ctx.fillStyle = colors[variant % 3];
  ctx.beginPath();
  ctx.arc(sx + size / 2, sy + size * 0.6, size * 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colors[(variant + 1) % 3];
  ctx.beginPath();
  ctx.arc(sx + size / 2 + 4, sy + size * 0.55, size * 0.28, 0, Math.PI * 2);
  ctx.fill();
  // Shadow
  ctx.fillStyle = "rgba(0,0,0,0.1)";
  ctx.beginPath();
  ctx.ellipse(sx + size / 2, sy + size * 0.8, size * 0.3, size * 0.06, 0, 0, Math.PI * 2);
  ctx.fill();
}
