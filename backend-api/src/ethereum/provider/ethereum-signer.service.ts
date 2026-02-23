import { Injectable, OnModuleInit, Logger } from "@nestjs/common";
import { JsonRpcProvider, Wallet } from "ethers";
import * as path from 'path';
import * as fs from 'fs';

@Injectable()
export class EthereumSignerService implements OnModuleInit {
  private readonly logger = new Logger(EthereumSignerService.name);
  private provider!: JsonRpcProvider;
  private signerInstance!: Wallet;
  private expectedChainId!: number;

  constructor() {
    this.onModuleInit();
  }

  private loadConfig() {
    try {
      const configPath = path.join(process.cwd(), 'config', 'sepolia.json');
      const configData = fs.readFileSync(configPath, 'utf-8');
      return JSON.parse(configData);
    } catch (error) {
      this.logger.error('Failed to load sepolia.json config:', error);
      throw new Error('Blockchain config not found');
    }
  }

  onModuleInit() {
    const config = this.loadConfig();
    const { rpcUrl, chainId } = config;

    const privateKey = process.env.CERTIFICATE_ISSUER_PRIVATE_KEY;

    if (!rpcUrl || !chainId) {
      throw new Error("Blockchain config not properly defined");
    }

    if (!privateKey) {
      throw new Error("CERTIFICATE_ISSUER_PRIVATE_KEY not set");
    }

    this.expectedChainId = chainId;
    this.provider = new JsonRpcProvider(rpcUrl);
    this.signerInstance = new Wallet(privateKey, this.provider);
  }

  async assertNetwork() {
    const network = await this.provider.getNetwork();

    if (Number(network.chainId) !== this.expectedChainId) {
      throw new Error(
        `Signer chain mismatch: expected ${this.expectedChainId}, got ${network.chainId}`,
      );
    }
  }

  get signer(): Wallet {
    return this.signerInstance;
  }
}