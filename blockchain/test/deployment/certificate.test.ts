import { expect } from "chai";
import { ethers } from "hardhat";

describe("Deployment — CertificateRegistry", function () {
  it("reverts when roleRegistry is zero address", async function () {
    const CertificateRegistry =
      await ethers.getContractFactory("CertificateRegistry");

    await expect(
      CertificateRegistry.deploy(ethers.ZeroAddress)
    ).to.be.revertedWithCustomError(
      CertificateRegistry,
      "ZeroAddress"
    );
  });
});
