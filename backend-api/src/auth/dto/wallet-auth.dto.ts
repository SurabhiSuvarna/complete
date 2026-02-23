import { IsString, IsNotEmpty, IsOptional, MaxLength, IsEmail } from 'class-validator';
import { IsIn } from 'class-validator';
import { UserRole } from '../../users/user.entity';

const ROLES: UserRole[] = [
  'OWNER',
  'NOMINEE',
  'ACCESS_NOMINEE',
  'VERIFIER',
  'ISSUER',
  'REVIEWER'
];

export class WalletAuthDto {
  @IsString()
  @IsNotEmpty()
  wallet_address: string;

  @IsString()
  @IsOptional()
  signature?: string;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  full_name?: string;

  @IsString()
  @IsOptional()
  @IsEmail()
  email?: string;

  @IsString()
  @IsOptional()
  phone_number?: string;

  @IsString()
  @IsOptional()
  @IsIn(ROLES)
  role?: UserRole;
} 
