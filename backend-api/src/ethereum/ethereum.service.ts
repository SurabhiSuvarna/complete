import { Injectable, Logger } from '@nestjs/common';
import { ethers, Contract, Provider, Signer } from 'ethers';
import * as path from 'path';
import * as fs from 'fs';

@Injectable()
export class EthereumService {
  private readonly logger = new Logger(EthereumService.name);
  private provider: Provider | null = null;
  private signer: Signer | null = null;

  constructor() {
    this.initializeProvider();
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

  private initializeProvider() {
    try {
      const config = this.loadConfig();
      const { rpcUrl, chainId } = config;
      
      if (!rpcUrl || !chainId) {
        throw new Error('Blockchain config not properly defined');
      }
      
      this.provider = new ethers.JsonRpcProvider(rpcUrl);
      this.logger.log(`Ethereum service initialized with RPC: ${rpcUrl} (Chain ID: ${chainId})`);
    } catch (error) {
      this.logger.error('Failed to initialize provider:', error);
    }
  }

  async getSigner(privateKey?: string): Promise<Signer> {
    if (this.signer && !privateKey) {
      return this.signer;
    }

    const key = privateKey || process.env.PRIVATE_KEY;
    if (!key) {
      throw new Error('No private key provided');
    }

    this.signer = new ethers.Wallet(key, this.provider);
    return this.signer;
  }

  async getBalance(address: string): Promise<string> {
    try {
      if (!this.provider) {
        throw new Error('Provider not initialized');
      }
      const balance = await this.provider.getBalance(address);
      return ethers.formatEther(balance);
    } catch (error) {
      this.logger.error(`Failed to get balance for ${address}:`, error);
      throw error;
    }
  }

  async sendTransaction(
    to: string,
    amount: string,
    privateKey?: string,
  ): Promise<any> {
    try {
      const signer = await this.getSigner(privateKey);

      const tx = await signer.sendTransaction({
        to,
        value: ethers.parseEther(amount),
      });

      const receipt = await tx.wait();
      this.logger.log(`Transaction sent: ${receipt?.hash}`);
      return receipt;
    } catch (error) {
      this.logger.error('Failed to send transaction:', error);
      throw error;
    }
  }

  async callContract(
    contractAddress: string,
    abi: any,
    methodName: string,
    methodArgs: any[] = [],
  ): Promise<any> {
    try {
      if (!this.provider) {
        throw new Error('Provider not initialized');
      }

      const contract = new Contract(contractAddress, abi, this.provider);
      const result = await contract[methodName](...methodArgs);
      return result;
    } catch (error) {
      this.logger.error(`Failed to call contract method ${methodName}:`, error);
      throw error;
    }
  }

  async sendContractTransaction(
    contractAddress: string,
    abi: any,
    methodName: string,
    methodArgs: any[] = [],
    privateKey?: string,
  ): Promise<any> {
    try {
      const signer = await this.getSigner(privateKey);
      const contract = new Contract(contractAddress, abi, signer);

      const tx = await contract[methodName](...methodArgs);
      const receipt = await tx.wait();
      this.logger.log(
        `Contract transaction sent: ${receipt?.hash} - Method: ${methodName}`,
      );
      return receipt;
    } catch (error) {
      this.logger.error(
        `Failed to send contract transaction for method ${methodName}:`,
        error,
      );
      throw error;
    }
  }

  async getNetworkInfo(): Promise<any> {
    try {
      if (!this.provider) {
        throw new Error('Provider not initialized');
      }

      const network = await this.provider.getNetwork();
      const blockNumber = await this.provider.getBlockNumber();

      return {
        chainId: network.chainId,
        name: network.name,
        blockNumber,
      };
    } catch (error) {
      this.logger.error('Failed to get network info:', error);
      throw error;
    }
  }
}
