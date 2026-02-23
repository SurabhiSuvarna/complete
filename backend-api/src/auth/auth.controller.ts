import { Body, Controller, Post, UsePipes, ValidationPipe, Patch, UseGuards, Request, NotImplementedException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { WalletAuthDto } from './dto/wallet-auth.dto';
import { CompleteProfileDto } from './dto/complete-profile.dto';
import { JwtAuthGuard } from './jwt-auth.guard';
import type { Request as ExpressRequest } from 'express';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  async register() {
    throw new NotImplementedException('Password-based registration disabled. Use wallet-based auth.');
  }

  @Post('login')
  async login() {
    throw new NotImplementedException('Password-based login disabled. Use wallet-based auth.');
  }

  @Post('wallet/nonce')
  @UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
  async requestNonce(@Body() dto: WalletAuthDto) {
    // Returns { nonce }
    return this.authService.walletAuth({ wallet_address: dto.wallet_address });
  }

  @Post('wallet')
  @UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
  async walletAuth(@Body() dto: WalletAuthDto) {
    // Expects { wallet_address, signature }
    return this.authService.walletAuth(dto);
  }

  @Post('wallet/by-email')
  @UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
  async requestNonceByEmail(@Body('email') email: string) {
    // Expects { email }
    return this.authService.requestNonceByEmail(email);
  }



  @Patch('profile')
  @UseGuards(JwtAuthGuard)
  @UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
  async completeProfile(@Request() req: ExpressRequest & { user: { user_id: string } }, @Body() dto: CompleteProfileDto) {
    return this.authService.updateProfile(req.user.user_id, dto);
  }
}


