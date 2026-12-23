import { ApiProperty } from '@nestjs/swagger';
import { Role, UserProfile } from '@solive/shared';

export class UserResponse implements UserProfile {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'chef@solive.ma' })
  email!: string;

  @ApiProperty({ example: 'Youssef Alami' })
  nom!: string;

  @ApiProperty({ enum: Object.values(Role) })
  role!: Role;
}

export class DeletedUserResponse {
  @ApiProperty({ format: 'uuid' })
  id!: string;
}
