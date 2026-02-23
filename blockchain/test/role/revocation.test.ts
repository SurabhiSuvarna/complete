import { expect } from "chai";
import { loadFixture } from "@nomicfoundation/hardhat-toolbox/network-helpers";
import { impersonateAccount, setBalance } from "@nomicfoundation/hardhat-toolbox/network-helpers";
import { ethers } from "hardhat";
import { deployFixture } from "../fixtures";

describe("RoleRegistry — revocation semantics", function () {
  it("revokes role and prevents re-assignment (tombstone)", async function () {
    const { roleRegistry, caseRegistry, owner } =
      await loadFixture(deployFixture);

    const caseRegistryAddr = await caseRegistry.getAddress();
    await setBalance(caseRegistryAddr, ethers.parseEther("1"));
    await impersonateAccount(caseRegistryAddr);
    const caseRegistrySigner = await ethers.getSigner(caseRegistryAddr);

    await roleRegistry
      .connect(caseRegistrySigner)
      .assignRole(owner.address, 1n, 1);

    await roleRegistry
      .connect(caseRegistrySigner)
      .revokeRole(owner.address, 1n, 1);

    await expect(
      roleRegistry
        .connect(caseRegistrySigner)
        .assignRole(owner.address, 1n, 1)
    ).to.be.revertedWithCustomError(roleRegistry, "RoleRevoked");
  });

  it("reverts when revoking a non-existent role", async function () {
    const { roleRegistry, caseRegistry, owner } =
      await loadFixture(deployFixture);

    const caseRegistryAddr = await caseRegistry.getAddress();
    await setBalance(caseRegistryAddr, ethers.parseEther("1"));
    await impersonateAccount(caseRegistryAddr);
    const caseRegistrySigner = await ethers.getSigner(caseRegistryAddr);

    await expect(
      roleRegistry
        .connect(caseRegistrySigner)
        .revokeRole(owner.address, 1n, 1)
    ).to.be.revertedWithCustomError(roleRegistry, "RoleNotAssigned");
  });
});
