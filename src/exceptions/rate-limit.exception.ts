import { HttpStatus } from '@nestjs/common';
import { SocialQuestException } from './social-quest.exception';

export class RateLimitException extends SocialQuestException {
  constructor(message: string = 'Rate limit exceeded') {
    super(message, HttpStatus.TOO_MANY_REQUESTS);
  }
}
