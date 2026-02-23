import { expect } from "chai";
import { ethers } from "hardhat";
import { loadFixture } from "@nomicfoundation/hardhat-toolbox/network-helpers";
import { deployFixture } from "../fixtures";

describe("Terminal state enforcement", function () {
  it("blocks all mutations after Released", async function () {
    const {
      owner,
      accessNominee,
      reviewer,
      verifier,
      caseRegistry,
      caseRoleManager,
    } = await loadFixture(deployFixture);

    const caseId = 1n;

    const evidenceHash = ethers.keccak256(
      ethers.toUtf8Bytes("death-certificate")
    );

    // 1. Create
    await caseRegistry.connect(owner).createCase(owner.address);

    // 2. Activate
    await caseRegistry.connect(owner).activateCase(caseId);

    // 3. Assign roles
    await caseRoleManager.connect(owner).assignReviewer(caseId, reviewer.address);
    await caseRoleManager.connect(owner).assignVerifier(caseId, verifier.address);
    await caseRoleManager.connect(owner).assignNominee(caseId, accessNominee.address);

    // 4. Complete review
    await caseRegistry.connect(reviewer).completeReview(caseId, true);

    // 5. Verify
    await caseRegistry.connect(verifier).verifyTrigger(caseId);

    // 6. Authorize release
    await caseRegistry.connect(verifier).authorizeRelease(caseId);

    // 7. Execute release (TERMINAL)
    await caseRegistry.executeRelease(caseId);

    // Any mutation after terminal MUST fail
    await expect(
      caseRegistry.connect(owner).activateCase(caseId)
    ).to.be.revertedWithCustomError(
      caseRegistry,
      "TerminalStateReached"
    );
  });
});
