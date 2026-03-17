import { Injectable, Inject } from '@nestjs/common';
import axios from 'axios';
import { SOCIAL_QUEST_OPTIONS } from '../../constants';
import { SocialQuestModuleOptions } from '../../interfaces/social-quest-options.interface';
import { RateLimitException } from '../../exceptions/rate-limit.exception';
import { SocialQuestException } from '../../exceptions/social-quest.exception';

@Injectable()
export class DiscordQuestService {
  constructor(@Inject(SOCIAL_QUEST_OPTIONS) private options: SocialQuestModuleOptions) {}

  private async request(endpoint: string): Promise<any> {
    try {
      const response = await axios.get(`https://discord.com/api/v10${endpoint}`, {
        headers: {
          Authorization: `Bot ${this.options.discord.botToken}`,
        },
      });
      return response.data;
    } catch (error: any) {
      if (error.response?.status === 429) {
        throw new RateLimitException('Discord API rate limit exceeded');
      }
      const message = error.response?.data?.message || error.message;
      const status = error.response?.status;
      const exception = new SocialQuestException(`Discord Verification Failed: ${message}`);
      (exception as any).status = status;
      throw exception;
    }
  }

  /**
   * Checks if a user is a member of a Discord guild (server).
   */
  async verifyGuildMember(userId: string, guildId: string): Promise<boolean> {
    try {
      const data = await this.request(`/guilds/${guildId}/members/${userId}`);
      return !!data.user;
    } catch (error: any) {
      if (error.status === 404) return false;
      throw error;
    }
  }

  /**
   * Checks if a user has a specific role in a Discord guild.
   */
  async verifyRole(userId: string, guildId: string, roleId: string): Promise<boolean> {
    try {
      const data = await this.request(`/guilds/${guildId}/members/${userId}`);
      return data.roles && data.roles.includes(roleId);
    } catch (error: any) {
      if (error.status === 404) return false;
      throw error;
    }
  }
}
