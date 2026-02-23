import { Injectable } from "@nestjs/common";
import { CertificateRegistryWriteService } from "../ethereum/contracts/certificate-registry.write.service";

@Injectable()
export class CertificateWriteService {
  constructor(
    private readonly registryWriteService: CertificateRegistryWriteService,
  ) {}

  async issueCertificate(commitmentHash: string) {
    return await this.registryWriteService.issue(commitmentHash);
  }

  async activateCertificate(certificateId: bigint) {
    return await this.registryWriteService.activate(certificateId);
  }

  async revokeCertificate(certificateId: bigint) {
    return await this.registryWriteService.revoke(certificateId);
  }
}
