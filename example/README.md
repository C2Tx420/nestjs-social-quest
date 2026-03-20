# Social Quest Example

Example NestJS app demonstrating `nestjs-social-quest` library usage.

## Setup

```bash
cd example
npm install

# Copy and configure env
cp .env.example .env
```

## Run

```bash
npm start
```

## Endpoints

### Auth
- `GET /auth/twitter/url` — Generate X OAuth URL
- `GET /auth/twitter/callback?code=xxx` — Handle X OAuth callback
- `GET /auth/discord/url` — Generate Discord OAuth URL
- `GET /auth/discord/callback?code=xxx` — Handle Discord callback
- `POST /auth/telegram/callback` — Validate Telegram Login Widget data

### Quests (CRUD)
- `POST /quests` — Create a quest
- `GET /quests` — List all quests
- `GET /quests/:id` — Get quest by ID
- `PATCH /quests/:id` — Update quest
- `DELETE /quests/:id` — Delete quest

### Quest Verification
- `POST /quests/submit` — Submit & verify a quest
- `POST /quests/verify/follow` — Direct follow check
- `POST /quests/verify/like` — Direct like check (Twitter v2)
