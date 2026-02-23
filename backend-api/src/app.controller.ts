import { Controller, Get } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './users/user.entity';
import { Asset } from './assets/asset.entity';
import { SummaryAgentService } from './summary-agent/summary-agent.service';

@Controller('api')
export class AppController {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,

    @InjectRepository(Asset)
    private readonly assetRepo: Repository<Asset>,

    private readonly summaryAgent: SummaryAgentService,
  ) {}

  @Get('health')
  async health() {
    await this.userRepo.query('SELECT 1');
    return { status: 'ok' };
  }

  @Get('test-summary')
  async testSummary() {
    const certificates = await this.assetRepo.find();
    return await this.summaryAgent.generateSummary(certificates);
  }
}
