import { expect } from "chai";
import { ethers } from "hardhat";
import { loadFixture } from "@nomicfoundation/hardhat-toolbox/network-helpers";
import { deployFixture } from "../fixtures";

describe("Case lifecycle — happy path", function () {
  it("executes full case lifecycle with correct events", async function () {
    const {
      owner,
      accessNominee,
      reviewer,
      verifier,
      nominee,
      caseRegistry,
      caseRoleManager,
    } = await loadFixture(deployFixture);

    const caseId = 1n;

    const evidenceHash = ethers.keccak256(
      ethers.toUtf8Bytes("evidence")
    );


    // 1. Create
    await expect(
      caseRegistry.connect(owner).createCase(owner.address)
    )
      .to.emit(caseRegistry, "CaseCreated")
      .withArgs(caseId, owner.address);

    // 2. Activate
    await expect(
      caseRegistry.connect(owner).activateCase(caseId)
    )
      .to.emit(caseRegistry, "CaseActivated")
      .withArgs(caseId);

    // 3. Assign roles
    await caseRoleManager.connect(owner).assignReviewer(caseId, reviewer.address);
    await caseRoleManager.connect(owner).assignVerifier(caseId, verifier.address);
    // Access nominee must hold the AccessNominee role for trigger submission
    await caseRoleManager.connect(owner).assignNominee(caseId, accessNominee.address);

    // 4. Submit trigger + evidence
    await expect(
      caseRegistry
        .connect(accessNominee)
        .submitTrigger(caseId, evidenceHash)
    )
      .to.emit(caseRegistry, "TriggerSubmitted")
      .withArgs(caseId)
      .and.to.emit(caseRegistry, "CaseUnderReview")
      .withArgs(caseId, accessNominee.address);

    // 5. Review accept
    await expect(
      caseRegistry.connect(reviewer).completeReview(caseId, true)
    )
      .to.emit(caseRegistry, "ReviewCompleted")
      .withArgs(caseId, reviewer.address, 5, true); 
      // 5 = ProtocolEnums.Role.Reviewer

    // 6. Verify
    await expect(
      caseRegistry.connect(verifier).verifyTrigger(caseId)
    )
      .to.emit(caseRegistry, "CaseVerified")
      .withArgs(caseId);

    // 7. Authorize release
    await expect(
      caseRegistry.connect(verifier).authorizeRelease(caseId)
    )
      .to.emit(caseRegistry, "ReleaseAuthorized")
      .withArgs(caseId);

    // 8. Execute release (terminal)
    await expect(
      caseRegistry.executeRelease(caseId)
    )
      .to.emit(caseRegistry, "CaseReleased")
      .withArgs(caseId);
  });
});
