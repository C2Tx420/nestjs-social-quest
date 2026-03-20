import { Injectable, Inject } from '@nestjs/common';
import axios, { Method } from 'axios';
import { SOCIAL_QUEST_OPTIONS } from '../../constants';
import { SocialQuestModuleOptions } from '../../interfaces/social-quest-options.interface';
import { RateLimitException } from '../../exceptions/rate-limit.exception';
import { SocialQuestException } from '../../exceptions/social-quest.exception';

@Injectable()
export class XQuestService {
  private baseUrl: string;

  constructor(@Inject(SOCIAL_QUEST_OPTIONS) private options: SocialQuestModuleOptions) {
    this.baseUrl = this.options.twitterapiIo.baseUrl || 'https://api.twitterapi.io/twitter';
    if (this.baseUrl.endsWith('/')) {
      this.baseUrl = this.baseUrl.slice(0, -1);
    }
  }

  private async request(endpoint: string, params: Record<string, any>, method: Method = 'GET'): Promise<any> {
    try {
      const response = await axios.request({
        method,
        url: `${this.baseUrl}${endpoint}`,
        headers: {
          'X-API-Key': this.options.twitterapiIo.apiKey,
        },
        params: method === 'GET' ? params : undefined,
        data: method !== 'GET' ? params : undefined,
      });
      return response.data;
    } catch (error: any) {
      if (error.response?.status === 429) {
        throw new RateLimitException('twitterapi.io rate limit exceeded');
      }
      throw new SocialQuestException(`X Verification Failed: ${error.response?.data?.message || error.message}`);
    }
  }

  /**
   * Verifies if a user follows a target username.
   */
  async verifyFollow(userId: string, targetUsername: string): Promise<boolean> {
    const endpoint = this.options.twitterapiIo.endpoints?.verifyFollow || '/user/following';
    
    const data = await this.request(endpoint, {
      user_id: userId,
      userName: targetUsername,
    });
    
    const users = data?.users || data?.data || data || [];
    if (Array.isArray(users)) {
      return users.some((user: any) => 
        (user.username && user.username.toLowerCase() === targetUsername.toLowerCase()) || 
        (user.screen_name && user.screen_name.toLowerCase() === targetUsername.toLowerCase())
      );
    }

    if (typeof data?.isFollowing === 'boolean') {
      return data.isFollowing;
    }
    
    return false;
  }

  /**
   * Verifies if a user reposted a specific tweet ID.
   */
  async verifyRepost(userId: string, tweetId: string): Promise<boolean> {
    const endpoint = this.options.twitterapiIo.endpoints?.verifyRepost || '/tweet/retweeters';
    
    const data = await this.request(endpoint, { tweet_id: tweetId, tweetId: tweetId });
    
    const users = data?.users || data?.data || data || [];
    if (Array.isArray(users)) {
       return users.some((user: any) => (user.id === userId || user.id_str === userId));
    }
    
    if (typeof data?.hasReposted === 'boolean') {
      return data.hasReposted;
    }

    return false;
  }

  /**
   * Verifies if a user quoted a specific tweet ID.
   */
  async verifyQuote(userId: string, tweetId: string): Promise<boolean> {
    const endpoint = this.options.twitterapiIo.endpoints?.verifyQuote || '/tweet/quotes';
    
    const data = await this.request(endpoint, { tweet_id: tweetId, tweetId: tweetId });
    
    const tweets = data?.tweets || data?.data || data || [];
    if (Array.isArray(tweets)) {
      return tweets.some((tweet: any) => (tweet.user?.id === userId || tweet.user?.id_str === userId));
    }

    if (typeof data?.hasQuoted === 'boolean') {
      return data.hasQuoted;
    }

    return false;
  }

  /**
   * Verifies if a user liked a specific tweet ID.
   * Uses the official Twitter API v2 endpoint (not twitterapi.io).
   * Requires the user's OAuth access token.
   */
  async verifyLike(userId: string, tweetId: string, accessToken: string): Promise<boolean> {
    try {
      const response = await axios.get(
        `https://api.twitter.com/2/tweets/${tweetId}/liking_users`,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        },
      );

      const users = response.data?.data || [];
      if (Array.isArray(users)) {
        return users.some((user: any) => user.id === userId);
      }

      return false;
    } catch (error: any) {
      if (error.response?.status === 429) {
        throw new RateLimitException('Twitter API v2 rate limit exceeded');
      }
      throw new SocialQuestException(
        `X Like Verification Failed: ${error.response?.data?.detail || error.response?.data?.title || error.message}`,
      );
    }
  }
}
