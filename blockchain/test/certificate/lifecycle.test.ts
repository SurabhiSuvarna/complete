import { expect } from "chai";
import { loadFixture } from "@nomicfoundation/hardhat-toolbox/network-helpers";
import { deployFixture } from "../fixtures";
import { ethers } from "hardhat";

describe("Certificate lifecycle", function () {
  it("issues, activates, revokes a certificate", async function () {
    const { certificateRegistry, owner } = await loadFixture(deployFixture);


    const certId = 1n;
    const hash = ethers.keccak256(ethers.toUtf8Bytes("cert"));

    await expect(
      certificateRegistry.connect(owner).issueCertificate(hash)
    )
      .to.emit(certificateRegistry, "CertificateIssued")
      .withArgs(certId, owner.address);

    await expect(
      certificateRegistry.connect(owner).activateCertificate(certId)
    )
      .to.emit(certificateRegistry, "CertificateActivated")
      .withArgs(certId);

    await expect(
      certificateRegistry.connect(owner).revokeCertificate(certId)
    )
      .to.emit(certificateRegistry, "CertificateRevoked")
      .withArgs(certId);

    await expect(
      certificateRegistry.connect(owner).activateCertificate(certId)
    ).to.be.revertedWithCustomError(
      certificateRegistry,
      "TerminalStateReached"
    );
  });
});
