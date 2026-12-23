import { ApiPropertyOptional } from '@nestjs/swagger';
import { Role } from '@solive/shared';
import { Transform } from 'class-transformer';
import {
  IsByteLength,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsString,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { normalizeEmail, trim } from './normalize';

/** Not PartialType: that relies on IsOptional, which would let `null` through. */
const isProvided = (_: object, value: unknown) => value !== undefined;

export class UpdateUserDto {
  @ApiPropertyOptional({ example: 'chef@solive.ma' })
  @ValidateIf(isProvided)
  @Transform(normalizeEmail)
  @IsEmail({}, { message: 'Adresse e-mail invalide' })
  email?: string;

  @ApiPropertyOptional()
  @ValidateIf(isProvided)
  @Transform(trim)
  @IsString({ message: 'Le nom doit être une chaîne de caractères' })
  @IsNotEmpty({ message: 'Le nom est obligatoire' })
  @MaxLength(100, { message: 'Le nom ne peut pas dépasser 100 caractères' })
  nom?: string;

  @ApiPropertyOptional({ minLength: 8, description: '72 octets au maximum (limite de bcrypt)' })
  @ValidateIf(isProvided)
  @IsString({ message: 'Le mot de passe doit être une chaîne de caractères' })
  @MinLength(8, { message: 'Le mot de passe doit contenir au moins 8 caractères' })
  @IsByteLength(0, 72, { message: 'Le mot de passe est trop long (72 octets au maximum)' })
  password?: string;

  @ApiPropertyOptional({ enum: Object.values(Role) })
  @ValidateIf(isProvided)
  @IsEnum(Role, { message: 'Rôle invalide' })
  role?: Role;
}
