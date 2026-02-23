import { expect } from "chai";
import { ethers } from "hardhat";
import { loadFixture } from "@nomicfoundation/hardhat-toolbox/network-helpers";
import { deployFixture } from "../fixtures";

describe("RoleRegistry — authorization", function () {
  it("rejects unauthorized role assignment", async function () {
    const { roleRegistry, owner } = await loadFixture(deployFixture);

    await expect(
      roleRegistry.assignRole(owner.address, 1n, 1)
    ).to.be.revertedWithCustomError(
      roleRegistry,
      "Unauthorized"
    );
  });

  it("allows assignment after registry authorization", async function () {
    const { roleRegistry, deployer, owner } = await loadFixture(deployFixture);
  
    // Authorize owner as a registry (temporary test-only)
    await roleRegistry.connect(deployer).authorizeRegistry(owner.address);
  
    await expect(
      roleRegistry.connect(owner).assignRole(owner.address, 1n, 1)
    ).to.not.be.reverted;
  });
  

  it("reverts on zero registry authorization", async function () {
    const { roleRegistry } = await loadFixture(deployFixture);

    await expect(
      roleRegistry.authorizeRegistry(ethers.ZeroAddress)
    ).to.be.revertedWithCustomError(
      roleRegistry,
      "ZeroAddress"
    );
  });
});
