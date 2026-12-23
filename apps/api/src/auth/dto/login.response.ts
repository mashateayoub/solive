import { ApiProperty } from '@nestjs/swagger';
import { UserResponse } from '../../users';

export class LoginResponse {
  @ApiProperty({ description: 'JWT à envoyer dans `Authorization: Bearer`' })
  accessToken!: string;

  @ApiProperty({ type: UserResponse })
  user!: UserResponse;
}
