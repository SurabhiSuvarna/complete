import { Controller, Get, Post, Body, Param, UseGuards } from '@nestjs/common';
import { IndexerService } from './indexer.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('indexer')
export class IndexerController {
  constructor(private readonly indexerService: IndexerService) {}

  @Post('events')
  @UseGuards(JwtAuthGuard)
  async indexContractEvents(
    @Body()
    body: {
      contractAddress: string;
      abi: any;
      eventName: string;
      fromBlock?: number;
      toBlock?: number | string;
    },
  ) {
    return this.indexerService.indexContractEvents(
      body.contractAddress,
      body.abi,
      body.eventName,
      body.fromBlock || 0,
      body.toBlock,
    );
  }

  @Get('block/:blockNumber')
  async getBlockData(@Param('blockNumber') blockNumber: string) {
    const block = isNaN(Number(blockNumber)) ? blockNumber : Number(blockNumber);
    return this.indexerService.getBlockData(block);
  }

  @Get('transaction/:txHash')
  async getTransactionData(@Param('txHash') txHash: string) {
    return this.indexerService.getTransactionData(txHash);
  }

  @Get('address/:address')
  @UseGuards(JwtAuthGuard)
  async getTransactionsByAddress(
    @Param('address') address: string,
    @Body() body: { startBlock?: number; endBlock?: number | string },
  ) {
    return this.indexerService.getTransactionsByAddress(
      address,
      body.startBlock || 0,
      body.endBlock,
    );
  }

  @Get('listeners')
  getActiveListeners() {
    return {
      activeListeners: this.indexerService.getActiveListeners(),
    };
  }

  @Post('listeners/stop-all')
  @UseGuards(JwtAuthGuard)
  stopAllListeners() {
    this.indexerService.stopAllListeners();
    return { message: 'All listeners stopped' };
  }
}
