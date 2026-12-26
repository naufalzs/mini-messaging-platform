import { PHONE_HINT, PHONE_PATTERN } from '@messaging/shared';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Matches, Max, Min } from 'class-validator';

export class ListMessagesQuery {
  @IsString()
  @Matches(PHONE_PATTERN, { message: `receiver must be ${PHONE_HINT}` })
  receiver: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(200)
  limit: number = 50;
}
