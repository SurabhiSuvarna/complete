import { expect } from "chai";
import { ethers } from "hardhat";
import { loadFixture } from "@nomicfoundation/hardhat-toolbox/network-helpers";
import { deployFixture } from "../fixtures";

describe("Review semantics", function () {
  it("prevents verification without accepted review", async function () {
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
      ethers.toUtf8Bytes("evidence")
    );

    // Create + activate
    await caseRegistry.connect(owner).createCase(owner.address);
    await caseRegistry.connect(owner).activateCase(caseId);

    // Assign roles
    await caseRoleManager.connect(owner).assignReviewer(caseId, reviewer.address);
    await caseRoleManager.connect(owner).assignVerifier(caseId, verifier.address);
    await caseRoleManager.connect(owner).assignNominee(caseId, accessNominee.address);


    //  Verify before review completion
    await expect(
      caseRegistry.connect(verifier).verifyTrigger(caseId)
    ).to.be.revertedWithCustomError(caseRegistry, "InvalidState");

    // Reviewer rejects
    await caseRegistry.connect(reviewer).completeReview(caseId, false);

    //  Verify after rejection
    await expect(
      caseRegistry.connect(verifier).verifyTrigger(caseId)
    ).to.be.revertedWithCustomError(
      caseRegistry,
      "ReviewRejected"
    );
  });
});
