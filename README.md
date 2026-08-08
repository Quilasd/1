# Ethereal Realms - Telegram MMORPG

A full-featured browser-based MMORPG that runs inside Telegram as a Mini App.

## 🎮 Features

### Stage 1 (Current)
- ✅ Project architecture with Next.js
- ✅ PostgreSQL database with Drizzle ORM
- ✅ Complete database schema for MMORPG
- ✅ Telegram Mini App authentication
- ✅ Character creation system
- ✅ Player profile with stats
- ✅ World map with 8 locations
- ✅ 18 unique monsters
- ✅ Equipment system (5 slots)
- ✅ Item system with rarities
- ✅ Mobile-first dark fantasy UI

### Planned Features
- ⏳ Turn-based combat system
- ⏳ Inventory management
- ⏳ Shop system
- ⏳ Quest system
- ⏳ Work/farming activities
- ⏳ Achievement system
- ⏳ Boss battles
- ⏳ Telegram bot notifications

## 🛠️ Tech Stack

- **Frontend**: Next.js 16, React 19, TypeScript, Tailwind CSS
- **Backend**: Next.js API Routes
- **Database**: PostgreSQL with Drizzle ORM
- **Authentication**: Telegram Mini App Init Data

## 📁 Project Structure

```
src/
├── app/                    # Next.js App Router
│   ├── api/               # API routes
│   │   ├── auth/          # Telegram authentication
│   │   ├── player/        # Player CRUD
│   │   ├── locations/     # World & locations
│   │   ├── seed/          # Database seeding
│   │   └── health/        # Health check
│   ├── page.tsx           # Main game page
│   └── layout.tsx         # Root layout
├── components/
│   ├── game/              # Game components
│   │   ├── PlayerHeader   # Player stats header
│   │   ├── Navigation     # Bottom navigation
│   │   ├── WorldView      # World map
│   │   ├── BattleView     # Combat interface
│   │   ├── InventoryView  # Inventory management
│   │   └── CharacterView  # Character profile
│   └── ui/                # Reusable UI components
├── db/
│   ├── schema.ts          # Database schema
│   └── index.ts           # Database connection
├── hooks/
│   └── useGame.ts         # Main game state hook
├── lib/
│   ├── config.ts          # Game configuration
│   ├── types.ts           # TypeScript types
│   ├── telegram.ts        # Telegram authentication
│   └── seed-data.ts       # Initial game data
└── services/
    └── player.service.ts  # Player business logic
```

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL database
- Telegram Bot Token (for production)

### Development Setup

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up environment variables:
   ```bash
   cp .env.example .env
   # Edit .env with your database URL
   ```

4. Push database schema:
   ```bash
   npx drizzle-kit push
   ```

5. Start development server:
   ```bash
   npm run dev
   ```

6. Open http://localhost:3000

### Database Seeding

The database is automatically seeded with initial data when you first load the game in development mode.

To manually seed:
```bash
curl -X POST http://localhost:3000/api/seed
```

## 🎨 Visual Style

- Dark fantasy theme
- Virtual MMORPG aesthetic
- Anime-inspired design
- Clean, mobile-first UI
- Purple accent colors
- Glowing UI elements

## 🔒 Security

- Server-authoritative game logic
- Telegram Mini App signature validation
- No client-side damage/reward calculation
- Transactional database operations

## 🗺️ World of Ethereal Realms

### Locations

1. **Astral Haven** 🏙️ - Starting city (Lv.1)
2. **Verdant Meadows** 🌾 - Farmlands (Lv.1)
3. **Crystal Lake** 🎣 - Fishing area (Lv.1)
4. **Whisperwood Forest** 🌲 - Dense forest (Lv.3)
5. **Granite Quarry** ⛏️ - Mining site (Lv.3)
6. **Forgotten Village** 🏚️ - Haunted ruins (Lv.5)
7. **Shadow Caves** 🕳️ - Dark caverns (Lv.7)
8. **Crimson Citadel** 🏰 - First dungeon (Lv.10)

### Monster Examples

- 🟢 Green Slime (Lv.1)
- 🐺 Forest Wolf (Lv.3)
- 💀 Skeleton Warrior (Lv.6)
- 💎 Crystal Guardian (Lv.8)
- 👹 Blood Warden (Boss, Lv.12)

## 📜 License

MIT License
