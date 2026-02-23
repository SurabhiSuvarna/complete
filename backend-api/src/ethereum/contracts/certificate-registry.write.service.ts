import { Injectable, OnModuleInit } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { ethers, Contract, InterfaceAbi } from "ethers";

import { EthereumSignerService } from "../provider/ethereum-signer.service";

import { CertificateTxResponseDto } from "../../certificates/dto/certificate-write.dto";

// Import the actual ABI
const CertificateRegistryABI = require("../abis/CertificateRegistry.json");

@Injectable()
export class CertificateRegistryWriteService implements OnModuleInit {
  private contract!: Contract;
  private contractAddress!: string;
  private initialized = false;
  private readonly logger = { log: console.log, error: console.error } as any;

  constructor(
    private readonly signerService: EthereumSignerService,
    private readonly config: ConfigService,
  ) {}

  /*//////////////////////////////////////////////////////////////
                           INIT
  //////////////////////////////////////////////////////////////*/

  async onModuleInit() {
    this.contractAddress = this.config.get<string>(
      "CERTIFICATE_REGISTRY_ADDRESS",
    )!;

    if (!this.contractAddress) {
      throw new Error("CERTIFICATE_REGISTRY_ADDRESS not configured");
    }

    await this.signerService.assertNetwork();

    // Validate address actually has contract code deployed.
    // If Hardhat/anvil was restarted, previously deployed addresses will have no code (0x),
    // which causes: staticCall decode BAD_DATA and receipt.logs = 0 (no events).
    const provider = this.signerService.signer.provider;
    if (!provider) {
      throw new Error("Signer provider not available");
    }
    const code = await provider.getCode(this.contractAddress);
    if (!code || code === "0x") {
      throw new Error(
        `No contract code found at CERTIFICATE_REGISTRY_ADDRESS=${this.contractAddress}. ` +
          `Redeploy contracts and update backend .env addresses.`,
      );
    }

    // Connect to the real contract with the actual ABI
    this.contract = new Contract(
      this.contractAddress,
      CertificateRegistryABI as InterfaceAbi,
      this.signerService.signer,
    );

    this.initialized = true;
  }

  /*//////////////////////////////////////////////////////////////
                           HELPERS
  //////////////////////////////////////////////////////////////*/

  private assertInitialized(): void {
    if (!this.initialized || !this.contract) {
      throw new Error(
        "CertificateRegistryWriteService not initialized. Call onModuleInit() first.",
      );
    }
  }

  /*//////////////////////////////////////////////////////////////
                             ISSUE
  //////////////////////////////////////////////////////////////*/

  async issue(commitmentHash: string): Promise<CertificateTxResponseDto> {
    this.assertInitialized();

    if (!ethers.isHexString(commitmentHash, 32)) {
      throw new Error("Invalid commitment hash");
    }

    this.logger.log(`[Certificate Issue] Starting certificate issuance with hash: ${commitmentHash}`);

    // Fallback: pre-compute the certificateId via eth_call (does not change chain state).
    // This keeps the on-chain logic identical but avoids hard-failing if logs can't be decoded.
    let predictedCertificateId: string | null = null;
    try {
      const predicted = await (this.contract as any).issueCertificate.staticCall(
        commitmentHash,
      );
      if (predicted !== undefined && predicted !== null) {
        predictedCertificateId = predicted.toString();
      }
    } catch (e) {
      // non-fatal; we'll still rely on event logs if available
      this.logger.error(
        `[Certificate Issue] staticCall to predict certificateId failed (non-fatal). ` +
          `This usually means CERTIFICATE_REGISTRY_ADDRESS is wrong or contracts were not redeployed after restarting the chain. ` +
          `${String((e as any)?.message ?? e)}`,
      );
    }

    // Call the real contract method
    const tx = await this.contract.issueCertificate(commitmentHash);
    this.logger.log(`[Certificate Issue] Transaction submitted: ${tx.hash}`);

    const receipt = await tx.wait();
    this.logger.log(`[Certificate Issue] Transaction confirmed in block: ${receipt?.blockNumber}`);

    // Parse the actual event from logs
    const event = receipt!.logs
      .map((log: any) => {
        try {
          return this.contract.interface.parseLog(log);
        } catch {
          return null;
        }
      })
      .find((e: any) => e?.name === "CertificateIssued");

    const certificateId =
      event?.args?.certificateId?.toString?.() ??
      predictedCertificateId;

    if (!certificateId) {
      this.logger.error(
        `[Certificate Issue] CertificateIssued event not found and prediction unavailable. ` +
          `Contract: ${this.contractAddress}. Logs: ${receipt?.logs?.length ?? 0}`,
      );
      throw new Error("CertificateIssued event not found");
    }

    this.logger.log(`[Certificate Issue] ✅ Certificate Created Successfully!`);
    this.logger.log(`[Certificate Issue] Certificate ID: ${certificateId}`);
    this.logger.log(`[Certificate Issue] Transaction Hash: ${tx.hash}`);
    this.logger.log(`[Certificate Issue] Block Number: ${receipt?.blockNumber}`);
    this.logger.log(`[Certificate Issue] Block Hash: ${receipt?.blockHash}`);

    return {
      certificateId,
      txHash: tx.hash,
    };
  }

  /*//////////////////////////////////////////////////////////////
                           ACTIVATE
  //////////////////////////////////////////////////////////////*/

  async activate(certificateId: bigint): Promise<CertificateTxResponseDto> {
    this.assertInitialized();

    this.logger.log(`[Certificate Activate] Activating certificate ID: ${certificateId}`);

    const tx = await this.contract.activateCertificate(certificateId);
    this.logger.log(`[Certificate Activate] Transaction submitted: ${tx.hash}`);

    const receipt = await tx.wait();
    this.logger.log(`[Certificate Activate] ✅ Certificate Activated!`);
    this.logger.log(`[Certificate Activate] Transaction Hash: ${tx.hash}`);
    this.logger.log(`[Certificate Activate] Block Number: ${receipt?.blockNumber}`);

    return {
      certificateId: certificateId.toString(),
      txHash: tx.hash,
    };
  }

  /*//////////////////////////////////////////////////////////////
                            REVOKE
  //////////////////////////////////////////////////////////////*/

  async revoke(certificateId: bigint): Promise<CertificateTxResponseDto> {
    this.assertInitialized();

    this.logger.log(`[Certificate Revoke] Revoking certificate ID: ${certificateId}`);

    const tx = await this.contract.revokeCertificate(certificateId);
    this.logger.log(`[Certificate Revoke] Transaction submitted: ${tx.hash}`);

    const receipt = await tx.wait();
    this.logger.log(`[Certificate Revoke] ✅ Certificate Revoked!`);
    this.logger.log(`[Certificate Revoke] Transaction Hash: ${tx.hash}`);
    this.logger.log(`[Certificate Revoke] Block Number: ${receipt?.blockNumber}`);

    return {
      certificateId: certificateId.toString(),
      txHash: tx.hash,
    };
  }
}
