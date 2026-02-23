import { Injectable, UnauthorizedException, ConflictException, BadRequestException, NotImplementedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { User, UserRole } from '../users/user.entity';
import { RegisterDto } from './dto/register.dto';
import { WalletAuthDto } from './dto/wallet-auth.dto';
import { CompleteProfileDto } from './dto/complete-profile.dto';
import { randomBytes } from 'crypto';
import { ethers } from 'ethers';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    private readonly jwtService: JwtService
  ) {}

  private generateToken(user: User) {
    const payload = {
      user_id: user.user_id,
      role: user.role,
      email: user.email
    };
    return this.jwtService.sign(payload);
  }

  async register(dto: RegisterDto) {
    // Password-based registration is not supported in wallet-only mode
    throw new NotImplementedException('Password-based registration disabled. Use wallet auth.');
  }

  async validateUser(email: string, password: string): Promise<User> {
    // Password validation removed for wallet-only auth
    throw new NotImplementedException('Password-based login disabled. Use wallet auth.');
  }

  async login(user: User) {
    const token = this.generateToken(user);
    return { token, user };
  }

  // Wallet-based authentication (no password required)
  async walletAuth(dto: WalletAuthDto) {
    if (!dto.wallet_address) {
      throw new BadRequestException('wallet_address is required');
    }

    // Normalize wallet address
    const address = dto.wallet_address.toLowerCase();

    // Check if user exists by wallet_address first
    let user = await this.userRepo.findOne({ where: { wallet_address: address } });

    // If not found by wallet_address, try provided email (helps onboarding when frontend submits email)
    if (!user && dto.email) {
      user = await this.userRepo.findOne({ where: { email: dto.email } });
    }

    // If still not found, try legacy fallback to placeholder email (for backward compatibility)
    if (!user) {
      const fallbackEmail = `${address}@wallet.certisure`;
      user = await this.userRepo.findOne({ where: { email: fallbackEmail } });
    }

    // If we found an existing user, but they have placeholder values, update them with provided profile data
    if (user) {
      let changed = false;
      if (dto.full_name && (!user.full_name || user.full_name.startsWith('Wallet User'))) {
        user.full_name = dto.full_name;
        changed = true;
      }
      if (dto.email && (!user.email || user.email.endsWith('@wallet.certisure'))) {
        // Ensure email is unique (will throw ConflictException if used by another user)
        const existing = await this.userRepo.findOne({ where: { email: dto.email } });
        if (existing && existing.user_id !== user.user_id) {
          throw new ConflictException('Email already in use');
        }
        user.email = dto.email;
        changed = true;
      }
      if (dto.phone_number) {
        const existingPhone = await this.userRepo.findOne({ where: { phone_number: dto.phone_number } });
        if (existingPhone && existingPhone.user_id !== user.user_id) {
          throw new ConflictException('Phone number already in use');
        }
        user.phone_number = dto.phone_number;
        changed = true;
      }
      if (changed) {
        user = await this.userRepo.save(user);
      }
    }

    // Create new user if doesn't exist
    if (!user) {
      // Require full_name and email to create a wallet-based user
      if (!dto.full_name || !dto.email) {
        throw new BadRequestException('full_name and email are required to create a new wallet user');
      }

      user = this.userRepo.create({
        full_name: dto.full_name,
        email: dto.email,
        role: (dto.role || 'OWNER') as UserRole,
        wallet_address: address,
        wallet_nonce: null,
        phone_number: dto.phone_number || null,
      });
      user = await this.userRepo.save(user);
    }

    // If signature not provided, generate and store nonce
    if (!dto.signature) {
      const nonce = `Certisure nonce: ${randomBytes(16).toString('hex')}`;
      user.wallet_nonce = nonce;
      await this.userRepo.save(user);
      return { nonce };
    }

    // Verify signature
    const expectedNonce = user.wallet_nonce;
    if (!expectedNonce) {
      throw new UnauthorizedException('No nonce present for wallet. Request nonce first.');
    }

    let recovered: string;
    try {
      recovered = ethers.verifyMessage(expectedNonce, dto.signature);
    } catch (err) {
      console.error('Signature verification error:', err);
      throw new UnauthorizedException('Invalid signature or malformed message');
    }

    if (recovered.toLowerCase() !== address.toLowerCase()) {
      throw new UnauthorizedException(`Signature does not match wallet address. Got: ${recovered}, Expected: ${address}`);
    }

    // Clear nonce and issue token
    user.wallet_nonce = null;
    if (!user.wallet_address) {
      user.wallet_address = address;
    }
    await this.userRepo.save(user);

    if (!user.is_active) {
      throw new UnauthorizedException('Account is inactive');
    }

    const token = this.generateToken(user);
    return { token, user };
  }

  async requestNonceByEmail(email: string) {
    if (!email) {
      throw new BadRequestException('email is required');
    }

    const user = await this.userRepo.findOne({ where: { email } });
    if (!user) {
      throw new BadRequestException('No account found for that email');
    }

    // Generate and store a fresh nonce (allow even if wallet_address is null to support claiming)
    const nonce = `Certisure nonce: ${randomBytes(16).toString('hex')}`;
    user.wallet_nonce = nonce;
    await this.userRepo.save(user);
    return { nonce };
  }

  async updateProfile(userId: string, dto: CompleteProfileDto) {
    if (!dto.email && !dto.phone_number) {
      throw new BadRequestException('Either email or phone_number must be provided');
    }

    const user = await this.userRepo.findOne({ where: { user_id: userId } });
    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    if (dto.email) {
      // Check if email is already taken by another user
      const existing = await this.userRepo.findOne({ where: { email: dto.email } });
      if (existing && existing.user_id !== userId) {
        throw new ConflictException('Email already in use');
      }
      user.email = dto.email;
    }

    if (dto.phone_number) {
      // Check if phone is already taken by another user
      const existing = await this.userRepo.findOne({ where: { phone_number: dto.phone_number } });
      if (existing && existing.user_id !== userId) {
        throw new ConflictException('Phone number already in use');
      }
      user.phone_number = dto.phone_number;
    }

    await this.userRepo.save(user);

    return { user };
  }
}


