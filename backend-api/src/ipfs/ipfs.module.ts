import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Asset } from '../assets/asset.entity';
import { AssetModule } from '../assets/asset.module';
import { IpfsService } from './ipfs.service';
import { IpfsController } from './ipfs.controller';
import { EncryptionService } from '../common/encryption.service';
import { Certificate } from '../certificates/certificate.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Asset, Certificate]), // 👈 ADD Certificate here
    AssetModule,
  ],
  providers: [IpfsService, EncryptionService],
  controllers: [IpfsController],
  exports: [IpfsService],
})
export class IpfsModule {}
