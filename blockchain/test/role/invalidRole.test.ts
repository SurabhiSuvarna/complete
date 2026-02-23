import { expect } from "chai";
import { loadFixture } from "@nomicfoundation/hardhat-toolbox/network-helpers";
import { impersonateAccount, setBalance } from "@nomicfoundation/hardhat-toolbox/network-helpers";
import { ethers } from "hardhat";
import { deployFixture } from "../fixtures";

describe("RoleRegistry — role validity", function () {
  it("rejects Role.None (0)", async function () {
    const { roleRegistry, caseRegistry, owner } =
      await loadFixture(deployFixture);

    const caseRegistryAddr = await caseRegistry.getAddress();
    await setBalance(caseRegistryAddr, ethers.parseEther("1"));
    await impersonateAccount(caseRegistryAddr);
    const caseRegistrySigner = await ethers.getSigner(caseRegistryAddr);

    await expect(
      roleRegistry
        .connect(caseRegistrySigner)
        .assignRole(owner.address, 1n, 0)
    ).to.be.revertedWithCustomError(
      roleRegistry,
      "InvalidInput"
    );
  });

  it("rejects role values above ProtocolEnums.Role.Issuer", async function () {
    const { roleRegistry, caseRegistry, owner } =
      await loadFixture(deployFixture);

    const caseRegistryAddr = await caseRegistry.getAddress();
    await setBalance(caseRegistryAddr, ethers.parseEther("1"));
    await impersonateAccount(caseRegistryAddr);
    const caseRegistrySigner = await ethers.getSigner(caseRegistryAddr);

    await expect(
      roleRegistry
        .connect(caseRegistrySigner)
        .assignRole(owner.address, 1n, 255)
    ).to.be.revertedWithCustomError(
      roleRegistry,
      "InvalidInput"
    );
  });
});
