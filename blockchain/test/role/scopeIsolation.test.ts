import { expect } from "chai";
import { loadFixture } from "@nomicfoundation/hardhat-toolbox/network-helpers";
import { impersonateAccount, setBalance } from "@nomicfoundation/hardhat-toolbox/network-helpers";
import { ethers } from "hardhat";
import { deployFixture } from "../fixtures";

describe("RoleRegistry — scope isolation", function () {
  it("isolates roles across scopes", async function () {
    const { roleRegistry, caseRegistry, owner } =
      await loadFixture(deployFixture);

    const caseRegistryAddr = await caseRegistry.getAddress();
    await setBalance(caseRegistryAddr, ethers.parseEther("1"));
    await impersonateAccount(caseRegistryAddr);
    const caseRegistrySigner = await ethers.getSigner(caseRegistryAddr);

    await roleRegistry
      .connect(caseRegistrySigner)
      .assignRole(owner.address, 1n, 1);

    expect(
      await roleRegistry.hasRole(owner.address, 1n, 1)
    ).to.equal(true);

    expect(
      await roleRegistry.hasRole(owner.address, 2n, 1)
    ).to.equal(false);
  });

  it("revocation in one scope does not affect others", async function () {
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
      .assignRole(owner.address, 2n, 1);

    await roleRegistry
      .connect(caseRegistrySigner)
      .revokeRole(owner.address, 1n, 1);

    expect(
      await roleRegistry.hasRole(owner.address, 2n, 1)
    ).to.equal(true);
  });
});
