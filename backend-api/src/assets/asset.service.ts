import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Asset } from './asset.entity';
import { randomBytes } from 'crypto';

@Injectable()
export class AssetService {
  constructor(
    @InjectRepository(Asset)
    private readonly assetRepo: Repository<Asset>,
  ) {}

  /**
   * Get all assets by owner wallet address
   */
  async getAssetsByOwner(owner_id: string): Promise<Asset[]> {
    return await this.assetRepo.find({
      where: { owner_id },
      order: { created_at: 'DESC' },
    });
  }

  /**
   * Get a single asset by ID
   */
  async getAssetById(asset_id: string): Promise<Asset | null> {
    return await this.assetRepo.findOne({
      where: { asset_id },
    });
  }

  /**
   * Get asset by share token (public access)
   */
  async getAssetByShareToken(share_token: string): Promise<Asset | null> {
    return await this.assetRepo.findOne({
      where: { share_token },
    });
  }

  /**
   * Generate a unique share token
   */
  private generateShareToken(): string {
    return randomBytes(32).toString('hex');
  }

  /**
   * Generate and save share token for an asset
   */
  async generateShareLink(asset_id: string): Promise<string> {
    const asset = await this.getAssetById(asset_id);
    if (!asset) {
      throw new NotFoundException('Asset not found');
    }

    // Generate unique token
    let share_token = this.generateShareToken();
    let attempt = 0;

    // Ensure uniqueness (very unlikely to have collision, but just in case)
    while (attempt < 5) {
      const existing = await this.assetRepo.findOne({
        where: { share_token },
      });
      if (!existing) break;
      share_token = this.generateShareToken();
      attempt++;
    }

    // Update asset with share token
    asset.share_token = share_token;
    await this.assetRepo.save(asset);

    return share_token;
  }

  /**
   * Get or create share link for an asset
   */
  async getOrCreateShareLink(asset_id: string): Promise<string> {
    const asset = await this.getAssetById(asset_id);
    if (!asset) {
      throw new NotFoundException('Asset not found');
    }

    // If share token already exists, return it
    if (asset.share_token) {
      return asset.share_token;
    }

    // Otherwise generate a new one
    return await this.generateShareLink(asset_id);
  }
}
