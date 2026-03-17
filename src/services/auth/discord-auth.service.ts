import { Injectable, Inject } from '@nestjs/common';
import axios from 'axios';
import { SOCIAL_QUEST_OPTIONS } from '../../constants';
import { SocialQuestModuleOptions } from '../../interfaces/social-quest-options.interface';
import { SocialQuestException } from '../../exceptions/social-quest.exception';

export interface DiscordAuthCallbackResult {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  userId: string;
  username: string;
}

@Injectable()
export class DiscordAuthService {
  constructor(@Inject(SOCIAL_QUEST_OPTIONS) private options: SocialQuestModuleOptions) {}

  /**
   * Generates the OAuth 2.0 Authorization URL
   */
  generateAuthUrl(state: string, scopes: string[] = ['identify', 'guilds', 'guilds.join']): string {
    const { clientId, callbackUrl } = this.options.discord;
    const scopesStr = encodeURIComponent(scopes.join(' '));
    const redirectUri = encodeURIComponent(callbackUrl);
    
    return `https://discord.com/api/oauth2/authorize?client_id=${clientId}&redirect_uri=${redirectUri}&response_type=code&scope=${scopesStr}&state=${state}`;
  }

  /**
   * Exchanges the callback code for an access token and user ID
   */
  async handleCallback(code: string): Promise<DiscordAuthCallbackResult> {
    const { clientId, clientSecret, callbackUrl } = this.options.discord;

    try {
      // 1. Exchange code for token
      const tokenResponse = await axios.post(
        'https://discord.com/api/oauth2/token',
        new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
          grant_type: 'authorization_code',
          code,
          redirect_uri: callbackUrl,
        }).toString(),
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        }
      );

      const accessToken = tokenResponse.data.access_token;

      // 2. Get user info
      const userResponse = await axios.get('https://discord.com/api/users/@me', {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      return {
        accessToken,
        refreshToken: tokenResponse.data.refresh_token,
        expiresIn: tokenResponse.data.expires_in,
        userId: userResponse.data.id,
        username: userResponse.data.username,
      };
    } catch (error: any) {
      throw new SocialQuestException(`Failed to authenticate with Discord: ${error.response?.data?.error_description || error.message}`);
    }
  }
}
