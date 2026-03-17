import { Injectable, Inject } from '@nestjs/common';
import * as crypto from 'crypto';
import { SOCIAL_QUEST_OPTIONS } from '../../constants';
import { SocialQuestModuleOptions } from '../../interfaces/social-quest-options.interface';
import { SocialQuestException } from '../../exceptions/social-quest.exception';

export interface TelegramAuthResult {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
  auth_date: number;
  hash: string;
}

@Injectable()
export class TelegramAuthService {
  constructor(@Inject(SOCIAL_QUEST_OPTIONS) private options: SocialQuestModuleOptions) {}

  /**
   * Validates Telegram Login Widget authentication data.
   * https://core.telegram.org/widgets/login#checking-authorization
   */
  validateAuthData(data: TelegramAuthResult): boolean {
    if (!this.options.telegram?.botToken) {
      throw new SocialQuestException('Telegram bot token is not configured');
    }

    const { hash, ...userData } = data;
    
    // Create data check string by sorting keys alphabetically
    const dataCheckArr = Object.keys(userData)
      .sort()
      .map(key => `${key}=${(userData as any)[key]}`);
    const dataCheckString = dataCheckArr.join('\n');

    // SHA256 of bot token is the secret key
    const secretKey = crypto.createHash('sha256').update(this.options.telegram.botToken).digest();

    // HMAC-SHA256 of the data check string using the secret key
    const hmac = crypto.createHmac('sha256', secretKey).update(dataCheckString).digest('hex');

    return hmac === hash;
  }
}
