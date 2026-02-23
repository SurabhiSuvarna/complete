import { expect } from "chai";
import { loadFixture } from "@nomicfoundation/hardhat-toolbox/network-helpers";
import { impersonateAccount, setBalance } from "@nomicfoundation/hardhat-toolbox/network-helpers";
import { ethers } from "hardhat";
import { deployFixture } from "../fixtures";

describe("RoleRegistry — authorization", function () {
  it("rejects role assignment by unauthorized caller", async function () {
    const { roleRegistry, owner } = await loadFixture(deployFixture);

    await expect(
      roleRegistry.assignRole(owner.address, 1n, 1)
    ).to.be.revertedWithCustomError(roleRegistry, "Unauthorized");
  });

  it("allows authorized registry to assign roles", async function () {
    const { roleRegistry, caseRegistry, owner } =
      await loadFixture(deployFixture);

    const caseRegistryAddr = await caseRegistry.getAddress();
    await setBalance(caseRegistryAddr, ethers.parseEther("1"));
    await impersonateAccount(caseRegistryAddr);
    const caseRegistrySigner = await ethers.getSigner(caseRegistryAddr);

    await expect(
      roleRegistry
        .connect(caseRegistrySigner)
        .assignRole(owner.address, 1n, 1)
    ).to.not.be.reverted;
  });
});
