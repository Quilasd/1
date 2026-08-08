"use client";

import { useRef, useEffect, useCallback, useState } from "react";
import { t } from "@/lib/i18n";
import {
  type Vec2,
  type GameEntity,
  rectsOverlap,
  distance,
  clamp,
  renderCharacter,
  renderMonster,
  renderTile,
} from "@/game/engine";
import { preloadAllSprites } from "@/game/sprites";
import {
  TILE_SIZE,
  MAP_W,
  MAP_H,
  generateTileMap,
  generateStaticEntities,
  generateMonsterEntities,
  PLAYER_START,
  type MapMonster,
} from "@/game/world-map";
import type { PlayerWithStats, Monster } from "@/lib/types";

interface GameCanvasProps {
  player: PlayerWithStats;
  monsters: Monster[];
  onStartBattle: (monsterId: number) => void;
  onTravelToLocation: (locationId: number) => void;
}

const PLAYER_SPEED = 2.5;
const INTERACT_RADIUS = TILE_SIZE * 2;

export function GameCanvas({
  player,
  monsters,
  onStartBattle,
  onTravelToLocation,
}: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [nearMonster, setNearMonster] = useState<MapMonster | null>(null);

  // Game state refs (avoid re-renders every frame)
  const stateRef = useRef({
    playerX: PLAYER_START.x,
    playerY: PLAYER_START.y,
    playerDir: 0, // 0=down,1=left,2=right,3=up
    playerWalking: false,
    cameraX: 0,
    cameraY: 0,
    tick: 0,
    inputX: 0,
    inputY: 0,
    // Touch joystick
    joystickActive: false,
    joystickStartX: 0,
    joystickStartY: 0,
    joystickX: 0,
    joystickY: 0,
    // Keyboard
    keys: new Set<string>(),
    // Map data (generated once)
    tileMap: null as number[][] | null,
    staticEntities: null as GameEntity[] | null,
    monsterEntities: null as { entity: GameEntity; monster: MapMonster }[] | null,
    nearMonster: null as MapMonster | null,
    canvasW: 0,
    canvasH: 0,
  });

  // Generate map once & warm the sprite cache so the first rendered
  // frames already show hero/monster/NPC artwork instead of placeholders.
  useEffect(() => {
    const s = stateRef.current;
    if (!s.tileMap) {
      s.tileMap = generateTileMap();
      s.staticEntities = generateStaticEntities();
    }
    preloadAllSprites();
  }, []);

  // Update monsters when prop changes
  useEffect(() => {
    if (monsters.length > 0) {
      stateRef.current.monsterEntities = generateMonsterEntities(monsters);
    }
  }, [monsters]);

  // Keyboard input
  useEffect(() => {
    const s = stateRef.current;
    const onKeyDown = (e: KeyboardEvent) => {
      s.keys.add(e.key);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      s.keys.delete(e.key);
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, []);

  // Touch joystick handlers
  const onTouchStart = useCallback((e: React.TouchEvent) => {
    const s = stateRef.current;
    const touch = e.touches[0];
    // Only activate joystick in bottom-left quadrant
    if (touch.clientY > s.canvasH * 0.5) {
      s.joystickActive = true;
      s.joystickStartX = touch.clientX;
      s.joystickStartY = touch.clientY;
      s.joystickX = touch.clientX;
      s.joystickY = touch.clientY;
    }
  }, []);

  const onTouchMove = useCallback((e: React.TouchEvent) => {
    const s = stateRef.current;
    if (s.joystickActive) {
      e.preventDefault();
      s.joystickX = e.touches[0].clientX;
      s.joystickY = e.touches[0].clientY;
    }
  }, []);

  const onTouchEnd = useCallback(() => {
    const s = stateRef.current;
    s.joystickActive = false;
    s.joystickX = s.joystickStartX;
    s.joystickY = s.joystickStartY;
  }, []);

  // Main game loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stateRef.current.canvasW = w;
      stateRef.current.canvasH = h;
    };
    resize();
    window.addEventListener("resize", resize);

    const gameLoop = () => {
      const s = stateRef.current;
      s.tick++;

      const w = s.canvasW;
      const h = s.canvasH;

      if (!s.tileMap || !s.staticEntities) {
        animId = requestAnimationFrame(gameLoop);
        return;
      }

      // ---- INPUT ----
      let inputX = 0;
      let inputY = 0;

      // Keyboard
      if (s.keys.has("ArrowLeft") || s.keys.has("a")) inputX -= 1;
      if (s.keys.has("ArrowRight") || s.keys.has("d")) inputX += 1;
      if (s.keys.has("ArrowUp") || s.keys.has("w")) inputY -= 1;
      if (s.keys.has("ArrowDown") || s.keys.has("s")) inputY += 1;

      // Touch joystick
      if (s.joystickActive) {
        const dx = s.joystickX - s.joystickStartX;
        const dy = s.joystickY - s.joystickStartY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > 10) {
          inputX = dx / dist;
          inputY = dy / dist;
        }
      }

      // Normalize diagonal
      const inputLen = Math.sqrt(inputX * inputX + inputY * inputY);
      if (inputLen > 1) {
        inputX /= inputLen;
        inputY /= inputLen;
      }

      s.playerWalking = inputLen > 0.1;

      // Direction
      if (s.playerWalking) {
        if (Math.abs(inputX) > Math.abs(inputY)) {
          s.playerDir = inputX < 0 ? 1 : 2;
        } else {
          s.playerDir = inputY < 0 ? 3 : 0;
        }
      }

      // ---- MOVEMENT WITH COLLISION ----
      const newX = s.playerX + inputX * PLAYER_SPEED;
      const newY = s.playerY + inputY * PLAYER_SPEED;
      const playerW = TILE_SIZE * 0.6;
      const playerH = TILE_SIZE * 0.4;
      const playerRect = { x: newX + (TILE_SIZE - playerW) / 2, y: newY + TILE_SIZE * 0.6, w: playerW, h: playerH };

      let blocked = false;
      for (const e of s.staticEntities) {
        if (e.solid && rectsOverlap(playerRect, { x: e.x, y: e.y + e.h * 0.5, w: e.w, h: e.h * 0.5 })) {
          blocked = true;
          break;
        }
      }

      // Map bounds
      const mapPxW = MAP_W * TILE_SIZE;
      const mapPxH = MAP_H * TILE_SIZE;
      if (newX < 0 || newX + TILE_SIZE > mapPxW || newY < 0 || newY + TILE_SIZE > mapPxH) {
        blocked = true;
      }

      if (!blocked) {
        s.playerX = newX;
        s.playerY = newY;
      }

      // ---- CAMERA ----
      const targetCamX = s.playerX - w / 2 + TILE_SIZE / 2;
      const targetCamY = s.playerY - h / 2 + TILE_SIZE / 2;
      s.cameraX += (targetCamX - s.cameraX) * 0.1;
      s.cameraY += (targetCamY - s.cameraY) * 0.1;
      s.cameraX = clamp(s.cameraX, 0, mapPxW - w);
      s.cameraY = clamp(s.cameraY, 0, mapPxH - h);

      const cam: Vec2 = { x: s.cameraX, y: s.cameraY };

      // ---- CHECK MONSTER PROXIMITY ----
      let closest: MapMonster | null = null;
      let closestDist = Infinity;
      if (s.monsterEntities) {
        for (const me of s.monsterEntities) {
          const d = distance(
            { x: s.playerX + TILE_SIZE / 2, y: s.playerY + TILE_SIZE / 2 },
            { x: me.monster.x + TILE_SIZE / 2, y: me.monster.y + TILE_SIZE / 2 },
          );
          if (d < INTERACT_RADIUS && d < closestDist) {
            closest = me.monster;
            closestDist = d;
          }
        }
      }
      s.nearMonster = closest;

      // ---- RENDER ----
      ctx.clearRect(0, 0, w, h);

      // Tiles (only visible)
      const startTX = Math.max(0, Math.floor(cam.x / TILE_SIZE));
      const startTY = Math.max(0, Math.floor(cam.y / TILE_SIZE));
      const endTX = Math.min(MAP_W, Math.ceil((cam.x + w) / TILE_SIZE) + 1);
      const endTY = Math.min(MAP_H, Math.ceil((cam.y + h) / TILE_SIZE) + 1);

      for (let ty = startTY; ty < endTY; ty++) {
        for (let tx = startTX; tx < endTX; tx++) {
          const tile = s.tileMap[ty]?.[tx] ?? 0;
          renderTile(ctx, tile, tx * TILE_SIZE - cam.x, ty * TILE_SIZE - cam.y, TILE_SIZE, tx, ty);
        }
      }

      // Collect all renderables and sort by Y for depth
      const renderables: { y: number; render: () => void }[] = [];

      // Static entities
      for (const e of s.staticEntities) {
        if (
          e.x + e.w > cam.x && e.x < cam.x + w &&
          e.y + e.h > cam.y && e.y < cam.y + h
        ) {
          renderables.push({
            y: e.y + e.h,
            render: () => e.render(ctx, cam, e, s.tick),
          });
        }
      }

      // Monsters
      if (s.monsterEntities) {
        for (const me of s.monsterEntities) {
          const mx = me.monster.x;
          const my = me.monster.y;
          if (mx + TILE_SIZE > cam.x && mx < cam.x + w && my + TILE_SIZE > cam.y && my < cam.y + h) {
            const isAggro = me.monster === closest;
            renderables.push({
              y: my + TILE_SIZE,
              render: () => {
                renderMonster(
                  ctx, mx - cam.x, my - cam.y, TILE_SIZE,
                  me.monster.icon, me.monster.name,
                  me.monster.hp / me.monster.maxHp,
                  s.tick, isAggro,
                );
              },
            });
          }
        }
      }

      // Player
      renderables.push({
        y: s.playerY + TILE_SIZE,
        render: () => {
          renderCharacter(
            ctx,
            s.playerX - cam.x,
            s.playerY - cam.y,
            TILE_SIZE,
            "#7c3aed",
            s.playerDir,
            s.playerWalking,
            s.tick,
            player.characterName,
            player.hp / player.totalMaxHp,
          );
        },
      });

      // Sort and render by Y
      renderables.sort((a, b) => a.y - b.y);
      for (const r of renderables) {
        r.render();
      }

      // ---- JOYSTICK OVERLAY ----
      if (s.joystickActive) {
        // Base
        ctx.globalAlpha = 0.3;
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.arc(s.joystickStartX, s.joystickStartY, 50, 0, Math.PI * 2);
        ctx.fill();
        // Knob
        ctx.globalAlpha = 0.5;
        const jdx = s.joystickX - s.joystickStartX;
        const jdy = s.joystickY - s.joystickStartY;
        const jdist = Math.min(40, Math.sqrt(jdx * jdx + jdy * jdy));
        const jang = Math.atan2(jdy, jdx);
        ctx.fillStyle = "#7c3aed";
        ctx.beginPath();
        ctx.arc(
          s.joystickStartX + Math.cos(jang) * jdist,
          s.joystickStartY + Math.sin(jang) * jdist,
          20, 0, Math.PI * 2,
        );
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      // ---- Zone labels ----
      const drawZoneLabel = (text: string, tileX: number, tileY: number) => {
        const lx = tileX * TILE_SIZE - cam.x + TILE_SIZE / 2;
        const ly = tileY * TILE_SIZE - cam.y;
        if (ly > -40 && ly < h + 40) {
          // Background pill
          ctx.font = "bold 11px sans-serif";
          const tw = ctx.measureText(text).width;
          ctx.fillStyle = "rgba(0,0,0,0.45)";
          ctx.beginPath();
          ctx.roundRect(lx - tw / 2 - 10, ly - 8, tw + 20, 18, 9);
          ctx.fill();
          // Text
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillStyle = "rgba(255,255,255,0.8)";
          ctx.fillText(text, lx, ly + 1);
        }
      };
      drawZoneLabel("🏙️ Астральная Гавань", 20, 0.5);
      drawZoneLabel("🌲 Изумрудные луга", 20, 24);

      animId = requestAnimationFrame(gameLoop);
    };

    animId = requestAnimationFrame(gameLoop);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
    };
  }, [player]);

  // Sync nearMonster to React state (throttled)
  useEffect(() => {
    const interval = setInterval(() => {
      const s = stateRef.current;
      setNearMonster(s.nearMonster);
    }, 200);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="fixed inset-0 z-20 bg-black">
      <canvas
        ref={canvasRef}
        className="block w-full h-full touch-none"
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
      />

      {/* HUD — top */}
      <div className="absolute top-0 left-0 right-0 p-2 flex items-center gap-2 pointer-events-none z-30">
        <div className="bg-black/60 backdrop-blur-sm rounded-xl px-3 py-1.5 flex items-center gap-3 text-xs pointer-events-auto">
          <div className="flex items-center gap-1">
            <div className="w-6 h-6 bg-purple-600 rounded-full flex items-center justify-center text-[10px] font-bold text-white">
              {player.level}
            </div>
            <span className="text-white font-medium truncate max-w-[80px]">{player.characterName}</span>
          </div>
          <div className="flex flex-col gap-0.5">
            <div className="flex items-center gap-1">
              <span className="text-red-400">❤️</span>
              <div className="w-16 h-1.5 bg-gray-700 rounded-full overflow-hidden">
                <div className="h-full bg-red-500 rounded-full" style={{ width: `${(player.hp / player.totalMaxHp) * 100}%` }} />
              </div>
              <span className="text-gray-400 text-[9px]">{player.hp}</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="text-blue-400">🔷</span>
              <div className="w-16 h-1.5 bg-gray-700 rounded-full overflow-hidden">
                <div className="h-full bg-blue-500 rounded-full" style={{ width: `${(player.mp / player.totalMaxMp) * 100}%` }} />
              </div>
              <span className="text-gray-400 text-[9px]">{player.mp}</span>
            </div>
          </div>
          <div className="flex items-center gap-1 text-amber-400">
            <span>💰</span>
            <span>{player.currency}</span>
          </div>
        </div>
      </div>

      {/* Interaction UI — monster nearby */}
      {nearMonster && (
        <div className="absolute bottom-20 left-1/2 -translate-x-1/2 z-30 animate-fade-in pointer-events-auto">
          <div className="bg-black/80 backdrop-blur-sm border border-red-500/30 rounded-2xl px-4 py-3 text-center min-w-[200px]">
            <div className="text-2xl mb-1">{nearMonster.icon}</div>
            <div className="text-white font-semibold text-sm">{nearMonster.name}</div>
            <div className="text-gray-400 text-xs mb-2">Ур.{nearMonster.level}</div>
            {/* HP bar */}
            <div className="w-full h-1.5 bg-gray-700 rounded-full overflow-hidden mb-3">
              <div className="h-full bg-red-500 rounded-full" style={{ width: `${(nearMonster.hp / nearMonster.maxHp) * 100}%` }} />
            </div>
            <button
              onClick={() => onStartBattle(nearMonster.dbId)}
              className="w-full py-2 bg-red-600 hover:bg-red-500 text-white rounded-xl text-sm font-semibold transition-colors active:scale-95"
            >
              ⚔️ {t.battle.attack}
            </button>
          </div>
        </div>
      )}

      {/* Touch hint */}
      <div className="absolute bottom-4 left-4 z-30 pointer-events-none">
        <div className="bg-black/40 backdrop-blur-sm rounded-full px-3 py-1.5 text-[10px] text-gray-400">
          🕹️ Коснитесь и тяните для перемещения
        </div>
      </div>
    </div>
  );
}
