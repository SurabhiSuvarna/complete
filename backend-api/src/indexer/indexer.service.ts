import { Injectable, Logger } from '@nestjs/common';
import { ethers, Contract, Provider, Filter } from 'ethers';
import * as path from 'path';
import * as fs from 'fs';

@Injectable()
export class IndexerService {
  private readonly logger = new Logger(IndexerService.name);
  private provider: Provider | null = null;
  private eventListeners: Map<string, boolean> = new Map();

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
      this.logger.log(`Indexer service initialized with RPC: ${rpcUrl} (Chain ID: ${chainId})`);
    } catch (error) {
      this.logger.error('Failed to initialize provider:', error);
    }
  }

  async indexContractEvents(
    contractAddress: string,
    abi: any,
    eventName: string,
    fromBlock: number = 0,
    toBlock?: number | string,
  ): Promise<any[]> {
    try {
      if (!this.provider) {
        throw new Error('Provider not initialized');
      }

      const contract = new Contract(contractAddress, abi, this.provider);

      // Get events
      const filter = contract.filters[eventName]();
      const events = await this.provider.getLogs({
        address: contractAddress,
        topics: (filter as any).topics,
        fromBlock,
        toBlock: toBlock || 'latest',
      });

      // Parse events
      const parsedEvents = events.map((log) => {
        try {
          return contract.interface.parseLog(log);
        } catch (error) {
          this.logger.warn(`Failed to parse log: ${error}`);
          return null;
        }
      });

      this.logger.log(
        `Indexed ${parsedEvents.length} ${eventName} events from block ${fromBlock} to ${toBlock || 'latest'}`,
      );
      return parsedEvents.filter((event) => event !== null);
    } catch (error) {
      this.logger.error(`Failed to index contract events for ${eventName}:`, error);
      throw error;
    }
  }

  async watchContractEvents(
    contractAddress: string,
    abi: any,
    eventName: string,
    callback: (event: any) => void,
  ) {
    try {
      if (!this.provider) {
        throw new Error('Provider not initialized');
      }

      const contract = new Contract(contractAddress, abi, this.provider);
      const listener = (...args: any[]) => {
        callback(args);
      };

      contract.on(eventName, listener);
      const key = `${contractAddress}-${eventName}`;
      this.eventListeners.set(key, true);

      this.logger.log(`Started watching ${eventName} events on ${contractAddress}`);

      return {
        stop: () => {
          contract.removeListener(eventName, listener);
          this.eventListeners.delete(key);
          this.logger.log(`Stopped watching ${eventName} events`);
        },
      };
    } catch (error) {
      this.logger.error(`Failed to watch contract events for ${eventName}:`, error);
      throw error;
    }
  }

  async getTransactionsByAddress(
    address: string,
    startBlock: number = 0,
    endBlock?: number | string,
  ): Promise<any[]> {
    try {
      if (!this.provider) {
        throw new Error('Provider not initialized');
      }

      const toBlock = endBlock || 'latest';
      const filter = {
        address,
        fromBlock: startBlock,
        toBlock,
      };

      const logs = await this.provider.getLogs(filter);
      this.logger.log(
        `Found ${logs.length} transactions for ${address} from block ${startBlock} to ${toBlock}`,
      );
      return logs;
    } catch (error) {
      this.logger.error(`Failed to get transactions for address:`, error);
      throw error;
    }
  }

  async getBlockData(blockNumber: number | string = 'latest'): Promise<any> {
    try {
      if (!this.provider) {
        throw new Error('Provider not initialized');
      }

      const block = await this.provider.getBlock(blockNumber);
      return block;
    } catch (error) {
      this.logger.error(`Failed to get block data:`, error);
      throw error;
    }
  }

  async getTransactionData(txHash: string): Promise<any> {
    try {
      if (!this.provider) {
        throw new Error('Provider not initialized');
      }

      const tx = await this.provider.getTransaction(txHash);
      const receipt = await this.provider.getTransactionReceipt(txHash);

      return {
        transaction: tx,
        receipt,
      };
    } catch (error) {
      this.logger.error(`Failed to get transaction data:`, error);
      throw error;
    }
  }

  getActiveListeners(): string[] {
    return Array.from(this.eventListeners.keys());
  }

  stopAllListeners() {
    this.eventListeners.clear();
    this.logger.log('Stopped all event listeners');
  }
}
