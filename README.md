# SHISH 🎲

Our friend group's game platform. Board games without the box: log in, share a 4-letter room code, play.

**Game #1: SHISH, the secret-word game.** Everyone sees a topic grid of 16 words. Everyone except one impostor
also learns the secret word. Each player gives a one-word clue, then you vote on who the impostor is. If the
impostor is caught, they still win by guessing the word. Works in the same room or over a call.

## How it's built

| Piece | What it does |
| --- | --- |
| [Next.js](https://nextjs.org) (App Router, TypeScript, Tailwind) | The website |
| [Vercel](https://vercel.com) | Hosting. Every push to `main` goes live, and every pull request gets its own preview URL |
| [Supabase](https://supabase.com) | GitHub login, Postgres database, and Realtime (live updates between players) |

```
src/
  app/                    pages + API routes
    page.tsx              home / login
    room/[code]/page.tsx  game room
    api/rooms/...         all game moves go through here (server-side, so no cheating)
  games/shish/
    topics.ts             ← the word grids (easiest place to contribute!)
    server.ts             game rules (runs on the server)
    RoomClient.tsx        the game screen
    useRoom.ts            live-sync hook (Supabase Realtime)
  lib/supabase/           Supabase clients (browser, server, admin)
supabase/migrations/      database schema
```

### How the secret stays secret
The browser can only **read** from the database, and Row Level Security only lets you read your own role.
Opening dev tools won't tell you who the impostor is. Every move (clue, vote, guess) goes through
`/api/rooms/[code]`, which checks the rules on the server before writing anything.

## Run it on your computer

1. Install [Node.js](https://nodejs.org) 20+.
2. Clone and install:
   ```bash
   git clone https://github.com/anadahna/shish.git
   cd shish
   npm install
   ```
3. Copy `.env.example` to `.env.local` and fill in the keys (ask in the group chat, never commit them).
4. `npm run dev` and open http://localhost:3000.
5. To test a game alone, open 3 browser windows (use incognito or different browser profiles) and log in as guests.

## How we work together

1. Make a branch: `git checkout -b my-cool-change`
2. Make your change, commit, and push: `git push -u origin my-cool-change`
3. Open a pull request on GitHub. Vercel comments with a **preview link** so everyone can try it.
4. Someone else gives it a 👍, then merge. It's live within about a minute.

### Easy first contributions
- **Add a topic:** copy a block in `src/games/shish/topics.ts` (exactly 16 words).
- **Tweak the look:** colors live at the top of `src/app/globals.css`.
- **Change the rules or scoring:** `src/games/shish/server.ts`.

### Adding a new game
Make a folder in `src/games/<your-game>/` with its own rules, `server.ts`, and screen. Add a card for it on the
home page (`src/app/page.tsx`). The `rooms` table already has a `game` column for this.

### Changing the database
Add a new numbered file in `supabase/migrations/` (e.g. `0002_add_stats.sql`) and ask whoever has
Supabase access to apply it. Don't edit old migration files.
