import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import CaseRegistryABI from "../abis/CaseRegistry.json";
import { BaseContractService } from "./base-contract.service";
import { CaseState, CaseId } from "../types/protocol.types";

@Injectable()
export class CaseRegistryService extends BaseContractService {
  private readonly address: string;

  constructor(
    base: BaseContractService,
    config: ConfigService,
  ) {
    super(base["eth"]);
    this.address = config.get<string>("CASE_REGISTRY_ADDRESS")!;
  }

  private contract() {
    return this.getContract(this.address, CaseRegistryABI);
  }

  async getCaseState(caseId: CaseId): Promise<CaseState> {
    const state = await this.contract().getCaseState(caseId);
    return Number(state) as CaseState;
  }

  async getReviewOutcome(caseId: CaseId): Promise<boolean> {
    return this.contract().getReviewOutcome(caseId);
  }

  async getCaseEvents(
    caseId: bigint,
    fromBlock?: number,
  ) {
    const filter = this.contract().filters.CaseCreated(caseId);
    return this.contract().queryFilter(filter, fromBlock ?? 0);
  }

  // ✅ ethers v6–correct block-tag pinned read
  async getCaseStateAtBlock(
    caseId: bigint,
    blockNumber: number,
  ): Promise<CaseState> {
    const state = await this.contract().getCaseState(
      caseId,
      { blockTag: blockNumber },
    );

    return Number(state) as CaseState;
  }
}
