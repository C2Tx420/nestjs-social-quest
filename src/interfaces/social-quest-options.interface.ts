export interface TwitterOptions {
  clientId: string;
  clientSecret: string;
  callbackUrl: string;
}

export interface TwitterApiIoOptions {
  apiKey: string;
  baseUrl?: string; // e.g. "https://api.twitterapi.io/twitter"
  endpoints?: {
    verifyFollow?: string; // default: "/user/following"
    verifyRepost?: string; // default: "/tweet/retweeters"
    verifyQuote?: string; // default: "/tweet/quotes"
  }
}

export interface DiscordOptions {
  botToken: string;
  clientId: string;
  clientSecret: string;
  callbackUrl: string;
}

export interface TelegramOptions {
  botToken: string;
}

export interface DatabaseOptions {
  enabled: boolean;
}

export interface SocialQuestModuleOptions {
  twitter: TwitterOptions;
  twitterapiIo: TwitterApiIoOptions;
  discord: DiscordOptions;
  telegram?: TelegramOptions;
  database?: DatabaseOptions;
}
