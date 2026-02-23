import { IsString, IsOptional, IsPhoneNumber, IsEmail } from 'class-validator';

export class CompleteProfileDto {
  @IsString()
  @IsOptional()
  @IsEmail()
  email?: string;

  @IsString()
  @IsOptional()
  phone_number?: string;
}
