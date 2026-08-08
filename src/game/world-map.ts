// World map — City + Forest, enhanced visuals

import type { GameEntity } from "./engine";
import {
  renderTree, renderRock, renderBuilding, renderWall,
  renderLantern, renderFence, renderSignpost, renderBush, renderNpc,
} from "./engine";

export const TILE_SIZE = 32;
export const MAP_W = 40;
export const MAP_H = 60;

// Tile types
const G = 0; // grass
const P = 1; // path
const W = 2; // water
const D = 3; // dirt
const S = 4; // stone floor (city)
const F = 5; // forest grass

// Generate the tile map
export function generateTileMap(): number[][] {
  const map: number[][] = [];

  for (let y = 0; y < MAP_H; y++) {
    const row: number[] = [];
    for (let x = 0; x < MAP_W; x++) {
      if (y < 20) {
        // City area
        // Plaza
        if (x >= 16 && x <= 23 && y >= 3 && y <= 18) row.push(S);
        // Main road south
        else if (x >= 19 && x <= 21 && y >= 18 && y <= 25) row.push(P);
        // Horizontal road
        else if (y >= 9 && y <= 11 && x >= 10 && x <= 30) row.push(P);
        // Side paths to buildings
        else if (y >= 5 && y <= 7 && x >= 14 && x <= 16) row.push(P);
        else if (y >= 5 && y <= 7 && x >= 24 && x <= 26) row.push(P);
        // Dirt patches near buildings
        else if (x >= 10 && x <= 13 && y >= 4 && y <= 12) row.push(D);
        else if (x >= 26 && x <= 30 && y >= 4 && y <= 12) row.push(D);
        else row.push(G);
      } else if (y >= 20 && y < 25) {
        // Transition zone
        if (x >= 19 && x <= 21) row.push(P);
        else if (y < 22) row.push(G);
        else row.push(y === 22 ? D : F);
      } else {
        // Forest area
        if (x >= 19 && x <= 21 && y <= 35) row.push(P); // forest path
        else if (x >= 3 && x <= 6 && y >= 45 && y <= 48) row.push(W); // pond
        else if (x === 2 && y >= 45 && y <= 48) row.push(D); // pond bank
        else if (x === 7 && y >= 45 && y <= 48) row.push(D);
        else row.push(F);
      }
    }
    map.push(row);
  }
  return map;
}

export interface MapMonster {
  dbId: number;
  name: string;
  icon: string;
  level: number;
  hp: number;
  maxHp: number;
  x: number;
  y: number;
}

export function generateStaticEntities(): GameEntity[] {
  const entities: GameEntity[] = [];
  let id = 0;

  // =================== CITY BUILDINGS ===================

  const addBuilding = (
    x: number, y: number, w: number, h: number,
    color: string, label: string, buildingType: string,
  ) => {
    entities.push({
      id: `bld_${id++}`,
      x: x * TILE_SIZE, y: y * TILE_SIZE,
      w: w * TILE_SIZE, h: h * TILE_SIZE,
      type: "building", solid: true,
      data: { color, label, buildingType },
      render: (ctx, cam, e) => {
        renderBuilding(
          ctx, e.x - cam.x, e.y - cam.y, e.w, e.h,
          e.data!.color as string, e.data!.label as string, e.data!.buildingType as string,
        );
      },
    });
  };

  addBuilding(10, 4, 5, 4, "#6d5c4a", "🏪 Лавка снаряжения", "shop");
  addBuilding(10, 10, 5, 3, "#5c3830", "⚒️ Кузница", "forge");
  addBuilding(26, 4, 5, 4, "#3a5060", "💚 Целитель", "healer");
  addBuilding(26, 10, 4, 3, "#5c5040", "📜 Гильдия искателей", "guild");

  // =================== CITY WALLS ===================

  // Top wall
  for (let x = 8; x <= 32; x++) {
    entities.push({
      id: `wall_${id++}`, x: x * TILE_SIZE, y: 1 * TILE_SIZE, w: TILE_SIZE, h: TILE_SIZE,
      type: "wall", solid: true, data: { variant: x },
      render: (ctx, cam, e) => {
        renderWall(ctx, e.x - cam.x, e.y - cam.y, TILE_SIZE, e.data!.variant as number);
      },
    });
  }
  // Left wall
  for (let y = 2; y <= 18; y++) {
    entities.push({
      id: `wall_l_${id++}`, x: 8 * TILE_SIZE, y: y * TILE_SIZE, w: TILE_SIZE, h: TILE_SIZE,
      type: "wall", solid: true, data: { variant: y },
      render: (ctx, cam, e) => {
        renderWall(ctx, e.x - cam.x, e.y - cam.y, TILE_SIZE, e.data!.variant as number);
      },
    });
  }
  // Right wall
  for (let y = 2; y <= 18; y++) {
    entities.push({
      id: `wall_r_${id++}`, x: 32 * TILE_SIZE, y: y * TILE_SIZE, w: TILE_SIZE, h: TILE_SIZE,
      type: "wall", solid: true, data: { variant: y + 10 },
      render: (ctx, cam, e) => {
        renderWall(ctx, e.x - cam.x, e.y - cam.y, TILE_SIZE, e.data!.variant as number);
      },
    });
  }

  // =================== LANTERNS ===================
  const lanternPositions = [
    [16, 3], [23, 3], [16, 8], [23, 8], [16, 14], [23, 14],
    [19, 17], [21, 17],
  ];
  for (const [lx, ly] of lanternPositions) {
    entities.push({
      id: `lantern_${id++}`, x: lx * TILE_SIZE, y: ly * TILE_SIZE, w: 10, h: 28,
      type: "decor", solid: false,
      render: (ctx, cam, e, tick) => {
        renderLantern(ctx, e.x - cam.x, e.y - cam.y, tick);
      },
    });
  }

  // =================== FENCES ===================
  // Around city gardens
  for (let x = 9; x <= 14; x++) {
    entities.push({
      id: `fence_${id++}`, x: x * TILE_SIZE, y: 14 * TILE_SIZE, w: TILE_SIZE, h: TILE_SIZE,
      type: "decor", solid: true,
      render: (ctx, cam, e) => {
        renderFence(ctx, e.x - cam.x, e.y - cam.y, true);
      },
    });
  }
  for (let x = 26; x <= 31; x++) {
    entities.push({
      id: `fence_${id++}`, x: x * TILE_SIZE, y: 14 * TILE_SIZE, w: TILE_SIZE, h: TILE_SIZE,
      type: "decor", solid: true,
      render: (ctx, cam, e) => {
        renderFence(ctx, e.x - cam.x, e.y - cam.y, true);
      },
    });
  }

  // =================== SIGNPOSTS ===================
  entities.push({
    id: `sign_${id++}`, x: 18 * TILE_SIZE, y: 19 * TILE_SIZE, w: 30, h: 30,
    type: "decor", solid: true,
    render: (ctx, cam, e) => {
      renderSignpost(ctx, e.x - cam.x, e.y - cam.y, "→ Луга");
    },
  });
  entities.push({
    id: `sign_${id++}`, x: 20 * TILE_SIZE, y: 24 * TILE_SIZE, w: 30, h: 30,
    type: "decor", solid: true,
    render: (ctx, cam, e) => {
      renderSignpost(ctx, e.x - cam.x, e.y - cam.y, "↓ Лес");
    },
  });

  // =================== BUSHES (city gardens) ===================
  const bushPositions = [
    [10, 15], [11, 15], [12, 16], [27, 15], [28, 15], [29, 16],
    [9, 17], [10, 18], [30, 17], [31, 18],
  ];
  for (const [bx, by] of bushPositions) {
    entities.push({
      id: `bush_${id++}`,
      x: bx * TILE_SIZE, y: by * TILE_SIZE, w: TILE_SIZE, h: TILE_SIZE,
      type: "decor", solid: false, data: { variant: id % 3 },
      render: (ctx, cam, e) => {
        renderBush(ctx, e.x - cam.x, e.y - cam.y, TILE_SIZE, e.data!.variant as number);
      },
    });
  }

  // =================== TREES ===================

  const treePositions = [
    // City outskirts
    [5, 3], [6, 6], [7, 8], [7, 12], [7, 16],
    [33, 3], [34, 7], [35, 5], [33, 11], [34, 15], [33, 18],
    [4, 10], [3, 14], [5, 18],
    [36, 10], [37, 14], [36, 18],
    // Transition trees (denser)
    [8, 21], [10, 22], [12, 23], [14, 22], [16, 21],
    [24, 21], [26, 22], [28, 23], [30, 22], [32, 21],
    // Forest - dense
    [3, 27], [5, 26], [7, 29], [9, 27], [11, 31], [13, 28], [15, 26],
    [2, 33], [4, 36], [6, 34], [8, 37], [11, 35], [13, 32],
    [24, 27], [26, 29], [28, 27], [30, 31], [32, 28], [34, 26],
    [25, 34], [27, 36], [29, 33], [31, 37], [33, 35], [35, 32],
    [3, 41], [6, 43], [9, 40], [12, 42], [14, 44],
    [26, 41], [29, 43], [32, 40], [35, 42], [37, 44],
    [4, 49], [8, 51], [11, 48], [14, 50],
    [27, 49], [31, 51], [34, 48], [36, 50],
    [16, 54], [18, 52], [22, 55], [24, 53], [19, 49], [23, 47],
  ];

  for (const [tx, ty] of treePositions) {
    entities.push({
      id: `tree_${id++}`,
      x: tx * TILE_SIZE, y: ty * TILE_SIZE,
      w: TILE_SIZE, h: TILE_SIZE * 1.2,
      type: "tree", solid: true, data: { variant: id % 3 },
      render: (ctx, cam, e) => {
        renderTree(ctx, e.x - cam.x, e.y - cam.y, TILE_SIZE, e.data!.variant as number);
      },
    });
  }

  // =================== ROCKS ===================
  const rockPositions = [
    [16, 30], [22, 33], [30, 36], [10, 40], [34, 45], [8, 48], [26, 52],
    [17, 38], [25, 40], [13, 46], [32, 50],
  ];
  for (const [rx, ry] of rockPositions) {
    entities.push({
      id: `rock_${id++}`,
      x: rx * TILE_SIZE, y: ry * TILE_SIZE,
      w: TILE_SIZE * 0.8, h: TILE_SIZE * 0.8,
      type: "rock", solid: true, data: { variant: id % 2 },
      render: (ctx, cam, e) => {
        renderRock(ctx, e.x - cam.x, e.y - cam.y, TILE_SIZE * 0.8, e.data!.variant as number);
      },
    });
  }

  // =================== FOREST BUSHES ===================
  const forestBushes = [
    [17, 28], [23, 30], [15, 34], [27, 32], [19, 39], [25, 37],
    [11, 43], [28, 44], [16, 47], [33, 46], [20, 52], [24, 50],
  ];
  for (const [bx, by] of forestBushes) {
    entities.push({
      id: `fbush_${id++}`,
      x: bx * TILE_SIZE, y: by * TILE_SIZE, w: TILE_SIZE, h: TILE_SIZE,
      type: "decor", solid: false, data: { variant: id % 3 },
      render: (ctx, cam, e) => {
        renderBush(ctx, e.x - cam.x, e.y - cam.y, TILE_SIZE, e.data!.variant as number);
      },
    });
  }

  // =================== NPCS ===================
  // Living inhabitants of the city — a trader by the equipment shop and
  // guards stationed at the plaza & the road south towards the wilds.
  const addNpc = (x: number, y: number, kind: "merchant" | "guard", label: string) => {
    entities.push({
      id: `npc_${id++}`,
      x: x * TILE_SIZE, y: y * TILE_SIZE, w: TILE_SIZE, h: TILE_SIZE * 1.3,
      type: "npc", solid: true,
      data: { kind, label },
      render: (ctx, cam, e, tick) => {
        renderNpc(
          ctx, e.x - cam.x, e.y - cam.y, TILE_SIZE,
          e.data!.kind as "merchant" | "guard", tick, e.data!.label as string,
        );
      },
    });
  };

  addNpc(12, 9, "merchant", "Торговец Хэрн");
  addNpc(28, 9, "merchant", "Торговец Мира");
  addNpc(19, 17, "guard", "Страж ворот");
  addNpc(21, 17, "guard", "Страж ворот");
  addNpc(20, 6, "guard", "Капитан стражи");

  return entities;
}

// Generate monster entities from DB data
export function generateMonsterEntities(
  dbMonsters: { id: number; name: string; icon: string; level: number; hp: number }[],
): { entity: GameEntity; monster: MapMonster }[] {
  const spawnPoints = [
    { x: 16, y: 28 }, { x: 24, y: 31 }, { x: 18, y: 35 },
    { x: 28, y: 38 }, { x: 12, y: 38 }, { x: 20, y: 43 },
    { x: 14, y: 46 }, { x: 26, y: 46 }, { x: 20, y: 50 },
    { x: 10, y: 52 }, { x: 30, y: 52 },
  ];

  const result: { entity: GameEntity; monster: MapMonster }[] = [];
  const usedMonsters = dbMonsters.slice(0, Math.min(dbMonsters.length, spawnPoints.length));

  for (let i = 0; i < usedMonsters.length; i++) {
    const m = usedMonsters[i];
    const sp = spawnPoints[i % spawnPoints.length];
    const monster: MapMonster = {
      dbId: m.id,
      name: m.name,
      icon: m.icon,
      level: m.level,
      hp: m.hp,
      maxHp: m.hp,
      x: sp.x * TILE_SIZE,
      y: sp.y * TILE_SIZE,
    };

    const entity: GameEntity = {
      id: `mon_${m.id}`,
      x: monster.x, y: monster.y,
      w: TILE_SIZE, h: TILE_SIZE,
      type: "monster", solid: false,
      data: { monsterIndex: i },
      render: () => {},
    };

    result.push({ entity, monster });
  }

  return result;
}

export const PLAYER_START = {
  x: 20 * TILE_SIZE,
  y: 14 * TILE_SIZE,
};
