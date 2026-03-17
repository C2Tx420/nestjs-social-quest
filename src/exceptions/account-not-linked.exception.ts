import { HttpStatus } from '@nestjs/common';
import { SocialQuestException } from './social-quest.exception';

export class AccountNotLinkedException extends SocialQuestException {
  constructor(message: string = 'Account is not linked') {
    super(message, HttpStatus.UNAUTHORIZED);
  }
}
