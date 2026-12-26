import {
  MESSAGE_MAX_LENGTH,
  PHONE_HINT,
  PHONE_PATTERN,
  SAME_NUMBER_HINT,
  type SendMessageRequest,
} from '@messaging/shared';
import { Transform } from 'class-transformer';
import {
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
  Validate,
  ValidatorConstraint,
  type ValidationArguments,
  type ValidatorConstraintInterface,
} from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

@ValidatorConstraint({ name: 'differentFromSender' })
class DifferentFromSender implements ValidatorConstraintInterface {
  validate(receiver: unknown, args: ValidationArguments): boolean {
    return receiver !== (args.object as CreateMessageDto).sender;
  }
}

export class CreateMessageDto implements SendMessageRequest {
  @Transform(trim)
  @IsString()
  @Matches(PHONE_PATTERN, { message: `sender must be ${PHONE_HINT}` })
  sender: string;

  @Transform(trim)
  @IsString()
  @Matches(PHONE_PATTERN, { message: `receiver must be ${PHONE_HINT}` })
  @Validate(DifferentFromSender, { message: SAME_NUMBER_HINT })
  receiver: string;

  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(MESSAGE_MAX_LENGTH)
  message: string;
}
