import { Injectable, OnModuleInit, Logger } from "@nestjs/common";
import { JsonRpcProvider } from "ethers";
import * as path from 'path';
import * as fs from 'fs';

@Injectable()
export class EthereumProviderService implements OnModuleInit {
  private readonly logger = new Logger(EthereumProviderService.name);
  public readonly provider: JsonRpcProvider;
  private readonly expectedChainId: number;

  constructor() {
    const config = this.loadConfig();
    const { rpcUrl, chainId } = config;

    if (!rpcUrl || !chainId) {
      throw new Error("Blockchain config not properly defined");
    }

    this.expectedChainId = chainId;
    this.provider = new JsonRpcProvider(rpcUrl);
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

  async onModuleInit() {
    const network = await this.provider.getNetwork();
    const actualChainId = Number(network.chainId);
    console.log("Backend connected to chainId:", actualChainId);

    if (actualChainId !== this.expectedChainId) {
      throw new Error(
        `Chain ID mismatch: expected ${this.expectedChainId}, got ${actualChainId}`,
      );
    }
  }
}