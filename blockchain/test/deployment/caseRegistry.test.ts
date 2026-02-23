import { expect } from "chai";
import { ethers } from "hardhat";

describe("Deployment — CaseRegistry", function () {
  it("reverts when roleRegistry is zero address", async function () {
    const CaseRegistry = await ethers.getContractFactory("CaseRegistry");

    await expect(
      CaseRegistry.deploy(ethers.ZeroAddress)
    ).to.be.revertedWithCustomError(
      CaseRegistry,
      "ZeroAddress"
    );
  });
});
