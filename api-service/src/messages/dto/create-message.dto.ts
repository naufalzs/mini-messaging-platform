import {
  MESSAGE_MAX_LENGTH,
  PHONE_HINT,
  PHONE_PATTERN,
  type SendMessageRequest,
} from '@messaging/shared';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, Matches, MaxLength } from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class CreateMessageDto implements SendMessageRequest {
  @Transform(trim)
  @IsString()
  @Matches(PHONE_PATTERN, { message: `sender must be ${PHONE_HINT}` })
  sender: string;

  @Transform(trim)
  @IsString()
  @Matches(PHONE_PATTERN, { message: `receiver must be ${PHONE_HINT}` })
  receiver: string;

  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(MESSAGE_MAX_LENGTH)
  message: string;
}
