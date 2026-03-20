import { Injectable, Inject } from '@nestjs/common';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { Quest } from '../../entities/quest.entity';
import { UserQuest } from '../../entities/user-quest.entity';
import { CreateQuestDto, UpdateQuestDto, SubmitQuestDto } from '../../interfaces/quest-crud.dto';
import { XQuestService } from './x-quest.service';
import { DiscordQuestService } from './discord-quest.service';
import { TelegramQuestService } from './telegram-quest.service';
import { SocialQuestException } from '../../exceptions/social-quest.exception';

@Injectable()
export class QuestCrudService {
  constructor(
    @InjectRepository(Quest)
    private readonly questRepo: Repository<Quest>,
    @InjectRepository(UserQuest)
    private readonly userQuestRepo: Repository<UserQuest>,
    private readonly xQuestService: XQuestService,
    private readonly discordQuestService: DiscordQuestService,
    private readonly telegramQuestService: TelegramQuestService,
  ) {}

  async create(dto: CreateQuestDto): Promise<Quest> {
    const quest = this.questRepo.create({
      id: dto.id,
      name: dto.name,
      type: dto.type,
      metadata: dto.metadata ?? null,
      url: dto.url ?? null,
      point: dto.point ?? 0,
    });
    return this.questRepo.save(quest);
  }

  async findAll(filter?: { type?: string }): Promise<Quest[]> {
    const where: any = {};
    if (filter?.type) {
      where.type = filter.type;
    }
    return this.questRepo.find({ where });
  }

  async findById(id: string): Promise<Quest> {
    const quest = await this.questRepo.findOne({ where: { id } });
    if (!quest) {
      throw new SocialQuestException(`Quest not found: ${id}`);
    }
    return quest;
  }

  async update(id: string, dto: UpdateQuestDto): Promise<Quest> {
    const quest = await this.findById(id);
    Object.assign(quest, dto);
    return this.questRepo.save(quest);
  }

  async delete(id: string): Promise<void> {
    const quest = await this.findById(id);
    await this.questRepo.remove(quest);
  }

  /**
   * Submit a quest for verification.
   * When `mockVerify` is true, the quest is marked completed without calling any API.
   */
  async submitQuest(dto: SubmitQuestDto): Promise<UserQuest> {
    const quest = await this.findById(dto.questId);

    // Check if already completed
    const existing = await this.userQuestRepo.findOne({
      where: { userId: dto.userId, questId: dto.questId },
    });
    if (existing?.completedAt) {
      return existing;
    }

    let verified = false;

    if (dto.mockVerify) {
      // Mock verify — skip real API call
      verified = true;
    } else {
      if (!dto.socialId) {
        throw new SocialQuestException('socialId is required for verification');
      }
      verified = await this.dispatchVerification(quest, dto as SubmitQuestDto & { socialId: string });
    }

    if (!verified) {
      throw new SocialQuestException('Quest verification failed');
    }

    // Upsert UserQuest
    const userQuest = existing || this.userQuestRepo.create({
      userId: dto.userId,
      questId: dto.questId,
    });
    userQuest.socialId = dto.socialId ?? null;
    userQuest.completedAt = new Date();

    return this.userQuestRepo.save(userQuest);
  }

  /**
   * Reads a required field from quest.metadata and throws if missing.
   */
  private getMetaField(quest: Quest, field: string): string {
    const value = quest.metadata?.[field];
    if (!value) {
      throw new SocialQuestException(`Quest "${quest.id}" metadata is missing required field "${field}"`);
    }
    return String(value);
  }

  private async dispatchVerification(quest: Quest, dto: SubmitQuestDto & { socialId: string }): Promise<boolean> {
    switch (quest.type) {
      case 'x_follow':
        return this.xQuestService.verifyFollow(dto.socialId, this.getMetaField(quest, 'targetUsername'));

      case 'x_repost':
        return this.xQuestService.verifyRepost(dto.socialId, this.getMetaField(quest, 'tweetId'));

      case 'x_quote':
        return this.xQuestService.verifyQuote(dto.socialId, this.getMetaField(quest, 'tweetId'));

      case 'x_like': {
        if (!dto.accessToken) {
          throw new SocialQuestException('accessToken is required for x_like verification');
        }
        return this.xQuestService.verifyLike(dto.socialId, this.getMetaField(quest, 'tweetId'), dto.accessToken);
      }

      case 'discord_guild':
        return this.discordQuestService.verifyGuildMember(dto.socialId, this.getMetaField(quest, 'guildId'));

      case 'discord_role':
        return this.discordQuestService.verifyRole(
          dto.socialId,
          this.getMetaField(quest, 'guildId'),
          this.getMetaField(quest, 'roleId'),
        );

      case 'telegram_member': {
        const chatId = this.getMetaField(quest, 'chatId');
        return this.telegramQuestService.verifyChatMember(Number(dto.socialId), chatId);
      }

      default:
        throw new SocialQuestException(`Unknown quest type: ${quest.type}`);
    }
  }
}
