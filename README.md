# NestJS Social Quest Library

A complete production-ready NestJS library for handling social media tasks (quests) for Web3/Marketing campaigns.

## Features

- **X (Twitter) Official OAuth 2.0 PKCE** integration for secure Account Linking.
- **Discord Official OAuth 2.0** integration for Account Linking.
- **X Quests Verification** (Follow, Repost, Quote, Like) using `twitterapi.io` to bypass Official V2 rate limits.
- **Discord Quests Verification** (Guild Member, Role checks) using official Discord Bot API.
- **Telegram Verification** Authentication formatting and Group/Channel membership verification using Telegram Bot API.
- Dynamic API endpoint configuration for `twitterapi.io`.
- Custom Exception handling including Rate Limits.

## Installation

```bash
npm install nestjs-social-quest
```

*Note: Depends on `@nestjs/common`, `@nestjs/core`, and `axios`.*

## Configuration

Import `SocialQuestModule` into your `AppModule`:

```typescript
import { Module } from '@nestjs/common';
import { SocialQuestModule } from 'nestjs-social-quest';

@Module({
  imports: [
    SocialQuestModule.forRoot({
      twitter: {
        clientId: 'YOUR_X_CLIENT_ID',
        clientSecret: 'YOUR_X_CLIENT_SECRET',
        callbackUrl: 'http://localhost:3000/auth/twitter/callback',
      },
      twitterapiIo: {
        apiKey: 'YOUR_TWITTERAPI_IO_KEY',
        // Optional dynamic base url and custom endpoints
        // baseUrl: 'https://api.twitterapi.io/twitter',
        // endpoints: {
        //   verifyFollow: '/user/following',
        //   verifyRepost: '/tweet/retweeters',
        //   verifyQuote: '/tweet/quotes',
        //   verifyLike: '/tweet/likes',
        // }
      },
      discord: {
        botToken: 'YOUR_DISCORD_BOT_TOKEN',
        clientId: 'YOUR_DISCORD_CLIENT_ID',
        clientSecret: 'YOUR_DISCORD_CLIENT_SECRET',
        callbackUrl: 'http://localhost:3000/auth/discord/callback',
      },
      telegram: {
        botToken: 'YOUR_TELEGRAM_BOT_TOKEN',
      }
    }),
  ],
})
export class AppModule {}
```

## Usage

### Account Linking

Inject `XAuthService` or `DiscordAuthService` in your controller:

```typescript
import { Controller, Get, Query, Post, Body } from '@nestjs/common';
import { XAuthService, DiscordAuthService, TelegramAuthService, TelegramAuthResult } from 'nestjs-social-quest';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly xAuthService: XAuthService,
    private readonly discordAuthService: DiscordAuthService,
    private readonly telegramAuthService: TelegramAuthService,
  ) {}

  @Get('twitter/generate-url')
  getTwitterAuthUrl() {
    const { codeVerifier, codeChallenge } = this.xAuthService.generatePKCE();
    // Save codeVerifier to user session/redis here
    const url = this.xAuthService.generateAuthUrl('some-state', codeChallenge);
    return { url };
  }

  @Get('twitter/callback')
  async handleTwitterCallback(@Query('code') code: string) {
    // Retrieve codeVerifier from session
    const codeVerifier = '...'; 
    const result = await this.xAuthService.handleCallback(code, codeVerifier);
    return result; // Includes accessToken and userId
  }

  @Post('telegram/callback')
  async handleTelegramCallback(@Body() data: TelegramAuthResult) {
    const isValid = this.telegramAuthService.validateAuthData(data);
    if (!isValid) {
      throw new Error('Telegram Authentication Failed');
    }
    return { success: true, user: data };
  }
}
```

### Quest Verification

Inject `XQuestService` or `DiscordQuestService`:

```typescript
import { Injectable } from '@nestjs/common';
import { XQuestService, DiscordQuestService, TelegramQuestService } from 'nestjs-social-quest';

@Injectable()
export class CampaignService {
  constructor(
    private readonly xQuestService: XQuestService,
    private readonly discordQuestService: DiscordQuestService,
    private readonly telegramQuestService: TelegramQuestService
  ) {}

  async verifyXFollowQuest(userId: string) {
    // userId is the authentic ID obtained from Account Linking
    const isFollowing = await this.xQuestService.verifyFollow(userId, 'MyTargetBrand');
    return isFollowing;
  }

  async verifyDiscordQuest(discordUserId: string, guildId: string, roleId: string) {
    const hasRole = await this.discordQuestService.verifyRole(discordUserId, guildId, roleId);
    return hasRole;
  }

  async verifyTelegramQuest(telegramUserId: number, channelOrGroupId: string) {
    // channelOrGroupId can be '@mychannel' or a numeric '-100XXXX'
    const isMember = await this.telegramQuestService.verifyChatMember(telegramUserId, channelOrGroupId);
    return isMember;
  }
}
```
