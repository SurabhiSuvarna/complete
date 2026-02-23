

import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { TypeOrmModule } from "@nestjs/typeorm";

import { CertificateController } from "./certificate.controller";
import { CertificateWriteController } from "./certificate.write.controller";

import { CertificateRegistryWriteService } from "../ethereum/contracts/certificate-registry.write.service";
import { EthereumSignerService } from "../ethereum/provider/ethereum-signer.service";
import { EthereumModule } from "../ethereum/ethereum.module";
import { AssetModule } from "../assets/asset.module";
import { Asset } from "../assets/asset.entity";
import { Certificate } from "./certificate.entity";
import { IpfsService } from '../ipfs/ipfs.service';
import { EncryptionService } from '../common/encryption.service';
import { IpfsModule } from '../ipfs/ipfs.module';
import { SummaryAgentService } from '../summary-agent/summary-agent.service';


@Module({
  imports: [ConfigModule, EthereumModule, AssetModule, IpfsModule, TypeOrmModule.forFeature([Asset, Certificate])],
  controllers: [
    CertificateController,       // READ
    CertificateWriteController,  // WRITE
  ],
  providers: [
    // WRITE
    EthereumSignerService,
    CertificateRegistryWriteService,
    // Common
    EncryptionService,
    SummaryAgentService,
  ],
})
export class CertificateModule {}
