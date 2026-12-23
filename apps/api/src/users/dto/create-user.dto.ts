import { ApiProperty } from '@nestjs/swagger';
import { Role } from '@solive/shared';
import { Transform } from 'class-transformer';
import { IsByteLength, IsEmail, IsEnum, IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';
import { normalizeEmail, trim } from './normalize';

export class CreateUserDto {
  @ApiProperty({ example: 'chef@solive.ma' })
  @Transform(normalizeEmail)
  @IsEmail({}, { message: 'Adresse e-mail invalide' })
  email!: string;

  @ApiProperty({ example: 'Youssef Alami' })
  @Transform(trim)
  @IsString({ message: 'Le nom doit être une chaîne de caractères' })
  @IsNotEmpty({ message: 'Le nom est obligatoire' })
  @MaxLength(100, { message: 'Le nom ne peut pas dépasser 100 caractères' })
  nom!: string;

  @ApiProperty({ minLength: 8, example: 'MotDePasse1!', description: '72 octets au maximum (limite de bcrypt)' })
  @IsString({ message: 'Le mot de passe doit être une chaîne de caractères' })
  @MinLength(8, { message: 'Le mot de passe doit contenir au moins 8 caractères' })
  @IsByteLength(0, 72, { message: 'Le mot de passe est trop long (72 octets au maximum)' })
  password!: string;

  @ApiProperty({ enum: Object.values(Role) })
  @IsEnum(Role, { message: 'Rôle invalide' })
  role!: Role;
}
