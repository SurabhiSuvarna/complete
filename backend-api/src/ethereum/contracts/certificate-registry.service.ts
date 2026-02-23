import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import CertificateRegistryABI from "../abis/CertificateRegistry.json";
import { BaseContractService } from "./base-contract.service";

@Injectable()
export class CertificateRegistryService extends BaseContractService {
  private readonly address: string;

  constructor(
    base: BaseContractService,
    config: ConfigService,
  ) {
    super(base["eth"]);
    this.address = config.get<string>("CERTIFICATE_REGISTRY_ADDRESS")!;
  }

  private contract() {
    return this.getContract(this.address, CertificateRegistryABI);
  }

  async getCertificateState(certificateId: bigint): Promise<number> {
    const state = await this.contract().getCertificateState(certificateId);
    return Number(state);
  }

  async isCertificateValid(certificateId: bigint): Promise<boolean> {
    return await this.contract().isCertificateValid(certificateId);
  }

  async getCertificateStateAtBlock(
    certificateId: bigint,
    blockNumber: number,
  ): Promise<number> {
    const contract = this.getContract(
      this.address,
      CertificateRegistryABI,
    );
  
    const state = await contract.getCertificateState(
      certificateId,
      { blockTag: blockNumber },
    );
  
    return Number(state);
  }
  
  async isCertificateValidAtBlock(
    certificateId: bigint,
    blockNumber: number,
  ): Promise<boolean> {
    const contract = this.getContract(
      this.address,
      CertificateRegistryABI,
    );
  
    return await contract.isCertificateValid(
      certificateId,
      { blockTag: blockNumber },
    );
  }

  async getCommitmentHash(certificateId: bigint): Promise<string> {
    const hash = await this.contract().getCommitmentHash(certificateId);
    return hash;
  }

  async getAllCertificateIds(): Promise<bigint[]> {
    // Get the total number of certificates by checking events or using a counter
    // For now, we'll query by trying to get certificates until we hit an error
    const certificateIds: bigint[] = [];
    let id = BigInt(1);
    
    try {
      // Try to get certificates up to a reasonable limit
      while (id <= BigInt(1000)) {
        try {
          // Check if certificate exists by trying to get its state
          await this.contract().getCertificateState(id);
          certificateIds.push(id);
        } catch {
          // Certificate doesn't exist, stop if we've hit a gap
          if (certificateIds.length > 0) {
            break;
          }
        }
        id = id + BigInt(1);
      }
    } catch (error) {
      // Return what we found
    }
    
    return certificateIds;
  }

  async getAllCertificates(): Promise<Array<{ id: bigint; hash: string; state: number }>> {
    const ids = await this.getAllCertificateIds();
    const certificates = [];
    
    for (const id of ids) {
      try {
        const hash = await this.getCommitmentHash(id);
        const state = await this.getCertificateState(id);
        certificates.push({ id, hash, state });
      } catch (error) {
        // Skip certificates that can't be retrieved
      }
    }
    
    return certificates;
  }

}
