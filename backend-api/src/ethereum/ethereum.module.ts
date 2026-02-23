import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";

import { EthereumProviderService } from "./provider/ethereum-provider.service";
import { BaseContractService } from "./contracts/base-contract.service";
import { CaseRegistryService } from "./contracts/case-registry.service";
import { RoleRegistryService } from "./contracts/role-registry.service";
import { CertificateRegistryService } from "./contracts/certificate-registry.service";

@Module({
  imports: [ConfigModule],
  providers: [
    EthereumProviderService,
    BaseContractService,
    CaseRegistryService,
    RoleRegistryService,
    CertificateRegistryService,
  ],
  exports: [
    EthereumProviderService,
    BaseContractService,
    CaseRegistryService,
    RoleRegistryService,
    CertificateRegistryService,
  ],
})
export class EthereumModule {}
