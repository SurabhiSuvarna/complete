import { Injectable } from "@nestjs/common";
import { Contract, InterfaceAbi } from "ethers";
import { EthereumProviderService } from "../provider/ethereum-provider.service";

@Injectable()
export class BaseContractService {
  constructor(
    protected readonly eth: EthereumProviderService,
  ) {}

  protected getContract(
    address: string,
    abi: InterfaceAbi,
  ): Contract {
    return new Contract(address, abi, this.eth.provider);
  }
}
