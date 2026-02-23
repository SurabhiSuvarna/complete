import { expect } from "chai";
import { loadFixture } from "@nomicfoundation/hardhat-toolbox/network-helpers";
import { impersonateAccount, setBalance } from "@nomicfoundation/hardhat-toolbox/network-helpers";
import { ethers } from "hardhat";
import { deployFixture } from "../fixtures";

describe("RoleRegistry — assignment rules", function () {
  it("reverts on zero subject", async function () {
    const { roleRegistry, caseRegistry } =
      await loadFixture(deployFixture);

    // Send txs "from" the CaseRegistry contract (authorized registry)
    const caseRegistryAddr = await caseRegistry.getAddress();
    await setBalance(caseRegistryAddr, ethers.parseEther("1"));
    await impersonateAccount(caseRegistryAddr);
    const caseRegistrySigner = await ethers.getSigner(caseRegistryAddr);

    await expect(
      roleRegistry
        .connect(caseRegistrySigner)
        .assignRole(
          "0x0000000000000000000000000000000000000000",
          1n,
          1
        )
    ).to.be.revertedWithCustomError(roleRegistry, "ZeroAddress");
  });

  it("reverts on invalid role value", async function () {
    const { roleRegistry, caseRegistry, owner } =
      await loadFixture(deployFixture);

    const caseRegistryAddr = await caseRegistry.getAddress();
    await setBalance(caseRegistryAddr, ethers.parseEther("1"));
    await impersonateAccount(caseRegistryAddr);
    const caseRegistrySigner = await ethers.getSigner(caseRegistryAddr);

    await expect(
      roleRegistry
        .connect(caseRegistrySigner)
        .assignRole(owner.address, 1n, 99)
    ).to.be.revertedWithCustomError(roleRegistry, "InvalidInput");
  });

  it("prevents duplicate assignment", async function () {
    const { roleRegistry, caseRegistry, owner } =
      await loadFixture(deployFixture);

    const caseRegistryAddr = await caseRegistry.getAddress();
    await setBalance(caseRegistryAddr, ethers.parseEther("1"));
    await impersonateAccount(caseRegistryAddr);
    const caseRegistrySigner = await ethers.getSigner(caseRegistryAddr);

    await roleRegistry
      .connect(caseRegistrySigner)
      .assignRole(owner.address, 1n, 1);

    await expect(
      roleRegistry
        .connect(caseRegistrySigner)
        .assignRole(owner.address, 1n, 1)
    ).to.be.revertedWithCustomError(roleRegistry, "InvalidInput");
  });
});
