import {
  Controller,
  Post,
  Get,
  UploadedFile,
  UseInterceptors,
  Body,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { IpfsService } from './ipfs.service';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Certificate } from '../certificates/certificate.entity';

@Controller()
export class IpfsController {
  constructor(
    private readonly ipfsService: IpfsService,
    @InjectRepository(Certificate)
    private readonly certificateRepo: Repository<Certificate>,
  ) {}

  @Get('ipfs/health')
  async checkIpfsHealth() {
    return this.ipfsService.checkConnection();
  }

  @Post('assets')
@UseInterceptors(FileInterceptor('file', { storage: memoryStorage() }))
async uploadEncryptedAsset(
  @UploadedFile() file: Express.Multer.File,
  @Body('metadata') metadataRaw: string,
  @Body('content_hash') content_hash: string,
  @Body('wallet_address') wallet_address: string,
  @Body('asset_id') asset_id?: string,
  @Body('wrapped_key') wrapped_key?: string,
) {
  if (!metadataRaw) {
    throw new BadRequestException('Missing metadata');
  }

  const metadata = JSON.parse(metadataRaw);

  const asset = await this.ipfsService.storeEncryptedAsset({
    owner_id: wallet_address,
    buffer: file.buffer,
    title: metadata.title || 'certificate',
    content_hash,
    asset_id,
    wrapped_key,
  });

  try {
    const existing = await this.certificateRepo
      .createQueryBuilder('c')
      .where('c.asset_id IS NULL')
      .andWhere("c.metadata ->> 'commitmentHash' = :hash", { hash: content_hash })
      .getOne();

    if (existing) {
      existing.asset_id = asset.asset_id;
      existing.metadata = { ...existing.metadata, ...metadata };
      await this.certificateRepo.save(existing);
    } else {
      await this.certificateRepo.save({
        metadata,
        asset_id: asset.asset_id,
      });
    }
  } catch {
    await this.certificateRepo.save({
      metadata,
      asset_id: asset.asset_id,
    });
  }

  return { asset };
}

}
