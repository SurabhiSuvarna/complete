import { ethers } from "ethers";
import { EthereumSignerService } from "../provider/ethereum-signer.service";

export abstract class BaseWriteContractService<T extends ethers.Contract> {
  constructor(
    protected readonly signerService: EthereumSignerService,
  ) {}

  protected async getWriteContract(
    address: string,
    abi: any,
  ): Promise<T> {
    await this.signerService.assertNetwork();
    return new ethers.Contract(
      address,
      abi,
      this.signerService.signer,
    ) as T;
  }
}
