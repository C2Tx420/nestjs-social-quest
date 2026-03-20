import { Controller, Get, Post, Body, Query } from '@nestjs/common';
import {
  XAuthService,
  DiscordAuthService,
  TelegramAuthService,
} from 'nestjs-social-quest';
import { TelegramAuthResult } from 'nestjs-social-quest/dist/services/auth/telegram-auth.service';

@Controller('auth')
export class AuthController {
  // Store code verifiers in memory (use Redis/session in production)
  private codeVerifiers = new Map<string, string>();

  constructor(
    private readonly xAuth: XAuthService,
    private readonly discordAuth: DiscordAuthService,
    private readonly telegramAuth: TelegramAuthService,
  ) {}

  // ─── X (Twitter) ──────────────────────────────────────────────

  @Get('twitter/url')
  getTwitterAuthUrl() {
    const { codeVerifier, codeChallenge } = this.xAuth.generatePKCE();
    const state = `state_${Date.now()}`;
    this.codeVerifiers.set(state, codeVerifier);

    const url = this.xAuth.generateAuthUrl(state, codeChallenge);
    return { url, state };
  }

  @Get('twitter/callback')
  async handleTwitterCallback(
    @Query('code') code: string,
    @Query('state') state: string,
  ) {
    const codeVerifier = this.codeVerifiers.get(state);
    if (!codeVerifier) {
      return { error: 'Invalid or expired state' };
    }
    this.codeVerifiers.delete(state);

    const result = await this.xAuth.handleCallback(code, codeVerifier);
    return {
      message: 'X account linked successfully',
      userId: result.userId,
      username: result.username,
      accessToken: result.accessToken,
    };
  }

  // ─── Discord ──────────────────────────────────────────────────

  @Get('discord/url')
  getDiscordAuthUrl() {
    const state = `state_${Date.now()}`;
    const url = this.discordAuth.generateAuthUrl(state);
    return { url, state };
  }

  @Get('discord/callback')
  async handleDiscordCallback(@Query('code') code: string) {
    const result = await this.discordAuth.handleCallback(code);
    return {
      message: 'Discord account linked successfully',
      userId: result.userId,
      username: result.username,
    };
  }

  // ─── Telegram ─────────────────────────────────────────────────

  @Post('telegram/callback')
  handleTelegramCallback(@Body() data: TelegramAuthResult) {
    const isValid = this.telegramAuth.validateAuthData(data);
    return {
      valid: isValid,
      user: isValid ? { id: data.id, username: data.username } : null,
    };
  }
}
