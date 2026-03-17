import { Injectable, Inject } from '@nestjs/common';
import axios from 'axios';
import { SOCIAL_QUEST_OPTIONS } from '../../constants';
import { SocialQuestModuleOptions } from '../../interfaces/social-quest-options.interface';
import { RateLimitException } from '../../exceptions/rate-limit.exception';
import { SocialQuestException } from '../../exceptions/social-quest.exception';

@Injectable()
export class TelegramQuestService {
  constructor(@Inject(SOCIAL_QUEST_OPTIONS) private options: SocialQuestModuleOptions) {}

  private get apiUrl(): string {
    if (!this.options.telegram?.botToken) {
      throw new SocialQuestException('Telegram bot token is not configured');
    }
    return `https://api.telegram.org/bot${this.options.telegram.botToken}`;
  }

  private async request(methodName: string, params: Record<string, any> = {}): Promise<any> {
    try {
      const response = await axios.post(`${this.apiUrl}/${methodName}`, params);
      
      if (!response.data.ok) {
        throw new SocialQuestException(`Telegram API Error: ${response.data.description}`);
      }
      
      return response.data;
    } catch (error: any) {
      if (error.response?.status === 429) {
        throw new RateLimitException('Telegram API rate limit exceeded');
      }
      throw new SocialQuestException(`Telegram Verification Failed: ${error.response?.data?.description || error.message}`);
    }
  }

  /**
   * Verifies if a user is a member of a channel or group.
   * `chatId` can be the channel username (e.g., @mychannel) or the numeric chat ID.
   */
  async verifyChatMember(userId: number, chatId: string | number): Promise<boolean> {
    try {
      const data = await this.request('getChatMember', {
        chat_id: chatId,
        user_id: userId,
      });

      const validStatuses = ['member', 'administrator', 'creator', 'restricted'];
      return validStatuses.includes(data.result?.status);
    } catch (error: any) {
      // If the error indicates the user is not found or bot can't access, they are not a member
      if (error.message.includes('user not found') || error.message.includes('chat not found')) {
        return false;
      }
      throw error;
    }
  }
}
