import { Injectable, Inject } from '@nestjs/common';
import axios from 'axios';
import * as crypto from 'crypto';
import { SOCIAL_QUEST_OPTIONS } from '../../constants';
import { SocialQuestModuleOptions } from '../../interfaces/social-quest-options.interface';
import { SocialQuestException } from '../../exceptions/social-quest.exception';

export interface XAuthCallbackResult {
  accessToken: string;
  refreshToken?: string;
  expiresIn?: number;
  userId: string;
  username: string;
}

@Injectable()
export class XAuthService {
  constructor(@Inject(SOCIAL_QUEST_OPTIONS) private options: SocialQuestModuleOptions) {}

  /**
   * Generates the OAuth 2.0 PKCE Authorization URL
   */
  generateAuthUrl(state: string, codeChallenge: string, scopes: string[] = ['tweet.read', 'users.read']
  ): string {
    const { clientId, callbackUrl } = this.options.twitter;
    const scopesStr = encodeURIComponent(scopes.join(' '));
    const redirectUri = encodeURIComponent(callbackUrl);
    
    return `https://twitter.com/i/oauth2/authorize?response_type=code&client_id=${clientId}&redirect_uri=${redirectUri}&scope=${scopesStr}&state=${state}&code_challenge=${codeChallenge}&code_challenge_method=S256`;
  }

  /**
   * Helper to generate a PKCE Code Verifier and Code Challenge
   */
  generatePKCE(): { codeVerifier: string; codeChallenge: string } {
    const codeVerifier = crypto.randomBytes(32).toString('base64url');
    // Twitter expects a base64url encoded sha256 hash of the verifier for the challenge
    const challengeBuffer = crypto.createHash('sha256').update(codeVerifier).digest();
    const codeChallenge = challengeBuffer.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    return { codeVerifier, codeChallenge };
  }

  /**
   * Exchanges the callback code for an access token and user ID
   */
  async handleCallback(code: string, codeVerifier: string): Promise<XAuthCallbackResult> {
    const { clientId, clientSecret, callbackUrl } = this.options.twitter;

    try {
      // 1. Exchange code for access token
      const tokenResponse = await axios.post(
        'https://api.twitter.com/2/oauth2/token',
        new URLSearchParams({
          code,
          grant_type: 'authorization_code',
          client_id: clientId,
          redirect_uri: callbackUrl,
          code_verifier: codeVerifier,
        }).toString(),
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            // Basic auth is usually required when clientSecret is provided
            Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`,
          },
        }
      );

      const accessToken = tokenResponse.data.access_token;

      // 2. Fetch authenticated user details
      const userResponse = await axios.get('https://api.twitter.com/2/users/me', {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      return {
        accessToken,
        refreshToken: tokenResponse.data.refresh_token,
        expiresIn: tokenResponse.data.expires_in,
        userId: userResponse.data.data.id,
        username: userResponse.data.data.username,
      };
    } catch (error: any) {
      throw new SocialQuestException(`Failed to authenticate with X: ${error.response?.data?.error_description || error.message}`);
    }
  }
}
