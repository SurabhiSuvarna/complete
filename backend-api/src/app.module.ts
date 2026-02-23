import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { SummaryAgentService } from './summary-agent/summary-agent.service';
import { Certificate } from './certificates/certificate.entity';

import { User } from './users/user.entity';
import { Asset } from './assets/asset.entity';
import { AuthModule } from './auth/auth.module';
import { IpfsModule } from './ipfs/ipfs.module';
import { CertificateModule } from './certificates/certificate.module';
import { EthereumModule } from './ethereum/ethereum.module';
import { IndexerModule } from './indexer/indexer.module';
import { ExtractModule } from './extract/extract.module';
import { AppController } from './app.controller';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    TypeOrmModule.forRootAsync({
      useFactory: () => ({
        type: 'postgres',
        url: process.env.POSTGRES_URL,
        entities: [User, Asset, Certificate],
        synchronize: true,
        logging: false,
      }),
    }),
    TypeOrmModule.forFeature([User, Asset, Certificate]),
    AuthModule,
    IpfsModule,
    CertificateModule, // <-- IMPORTANT
    EthereumModule,
    IndexerModule,
    ExtractModule,
  ],
  controllers: [AppController],
  providers: [SummaryAgentService],
})
export class AppModule {}
