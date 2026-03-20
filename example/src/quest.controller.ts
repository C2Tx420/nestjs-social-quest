import { Controller, Get, Post, Patch, Delete, Body, Param, Query } from '@nestjs/common';
import { XQuestService, DiscordQuestService, TelegramQuestService } from 'nestjs-social-quest';
import { QuestCrudService } from 'nestjs-social-quest/dist/services/quest/quest-crud.service';

@Controller('quests')
export class QuestController {
  constructor(
    private readonly questCrud: QuestCrudService,
    private readonly xQuest: XQuestService,
    private readonly discordQuest: DiscordQuestService,
    private readonly telegramQuest: TelegramQuestService,
  ) {}

  // ─── CRUD ─────────────────────────────────────────────────────

  @Post()
  async create(@Body() body: {
    id: string;
    name: string;
    type: string;
    metadata?: Record<string, any>;
    url?: string;
    point?: number;
  }) {
    return this.questCrud.create(body);
  }

  @Get()
  async findAll(@Query('type') type?: string) {
    return this.questCrud.findAll(type ? { type } : undefined);
  }

  @Get(':id')
  async findById(@Param('id') id: string) {
    return this.questCrud.findById(id);
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() body: {
    name?: string;
    type?: string;
    metadata?: Record<string, any>;
    url?: string;
    point?: number;
  }) {
    return this.questCrud.update(id, body);
  }

  @Delete(':id')
  async delete(@Param('id') id: string) {
    await this.questCrud.delete(id);
    return { deleted: true };
  }

  // ─── Submit Quest (with verification) ─────────────────────────

  @Post('submit')
  async submitQuest(@Body() body: {
    questId: string;
    userId: string;
    socialId?: string;
    mockVerify?: boolean;
    accessToken?: string;
  }) {
    return this.questCrud.submitQuest(body);
  }

  // ─── Direct Verification (without DB) ─────────────────────────

  @Post('verify/follow')
  async verifyFollow(@Body() body: { userId: string; targetUsername: string }) {
    const result = await this.xQuest.verifyFollow(body.userId, body.targetUsername);
    return { verified: result };
  }

  @Post('verify/repost')
  async verifyRepost(@Body() body: { userId: string; tweetId: string }) {
    const result = await this.xQuest.verifyRepost(body.userId, body.tweetId);
    return { verified: result };
  }

  @Post('verify/like')
  async verifyLike(@Body() body: { userId: string; tweetId: string; accessToken: string }) {
    const result = await this.xQuest.verifyLike(body.userId, body.tweetId, body.accessToken);
    return { verified: result };
  }

  @Post('verify/discord-member')
  async verifyDiscordMember(@Body() body: { userId: string; guildId: string }) {
    const result = await this.discordQuest.verifyGuildMember(body.userId, body.guildId);
    return { verified: result };
  }

  @Post('verify/telegram-member')
  async verifyTelegramMember(@Body() body: { userId: number; chatId: string }) {
    const result = await this.telegramQuest.verifyChatMember(body.userId, body.chatId);
    return { verified: result };
  }
}
