import { expect } from "chai";
import { ethers } from "hardhat";

describe("Deployment — CaseRoleManager", function () {
  it("reverts on zero CaseRegistry", async function () {
    const CaseRoleManager =
      await ethers.getContractFactory("CaseRoleManager");

    await expect(
      CaseRoleManager.deploy(
        ethers.ZeroAddress,
        ethers.Wallet.createRandom().address
      )
    ).to.be.revertedWithCustomError(
      CaseRoleManager,
      "ZeroAddress"
    );
  });

  it("reverts on zero RoleRegistry", async function () {
    const CaseRoleManager =
      await ethers.getContractFactory("CaseRoleManager");

    await expect(
      CaseRoleManager.deploy(
        ethers.Wallet.createRandom().address,
        ethers.ZeroAddress
      )
    ).to.be.revertedWithCustomError(
      CaseRoleManager,
      "ZeroAddress"
    );
  });
});
