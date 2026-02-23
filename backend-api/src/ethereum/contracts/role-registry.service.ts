import { Injectable } from "@nestjs/common";
import RoleRegistryABI from "../abis/RoleRegistry.json";
import { BaseContractService } from "./base-contract.service";
import { Address, Role } from "../types/protocol.types";
import { ConfigService } from "@nestjs/config";

@Injectable()
export class RoleRegistryService extends BaseContractService {
  private readonly address: string;

  constructor(
    base: BaseContractService,
    config: ConfigService,
  ) {
    super(base["eth"]);
    this.address = config.get<string>("ROLE_REGISTRY_ADDRESS")!;
  }

  private contract() {
    return this.getContract(this.address, RoleRegistryABI);
  }

  async hasRole(
    subject: Address,
    scopeId: bigint,
    role: Role,
  ): Promise<boolean> {
    return this.contract().hasRole(subject, scopeId, role);
  }

  async hasRoleAtBlock(
    subject: Address,
    scopeId: bigint,
    role: Role,
    blockNumber: number,
  ): Promise<boolean> {
    const contract = this.getContract(
      this.address,
      RoleRegistryABI,
    );
  
    return await contract.hasRole(
      subject,
      scopeId,
      role,
      { blockTag: blockNumber },
    );
  }
  

}
