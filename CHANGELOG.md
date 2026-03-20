# Changelog

All notable changes to `@c2tx420/nestjs-social-quest` will be documented here.

## [1.0.0] - 2026-03-20

### Added
- **X (Twitter)** OAuth 2.0 PKCE authentication (`XAuthService`)
- **X (Twitter)** quest verification — follow, repost, quote via twitterapi.io; like via Twitter API v2 (`XQuestService`)
- **Discord** OAuth 2.0 authentication (`DiscordAuthService`)
- **Discord** guild membership and role verification via Bot API (`DiscordQuestService`)
- **Telegram** Login Widget authentication with HMAC-SHA256 validation (`TelegramAuthService`)
- **Telegram** channel/group membership verification via Bot API (`TelegramQuestService`)
- **CRUD Quest Management** with optional TypeORM + PostgreSQL support (`QuestCrudService`)
- **Mock verify** mode — skip real API calls per-quest via `mockVerify: true`
- **CLI migrate** command — `npx social-quest migrate` to auto-create DB tables
- Typed exceptions: `SocialQuestException`, `RateLimitException`, `AccountNotLinkedException`
