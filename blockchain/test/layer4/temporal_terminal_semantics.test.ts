import { expect } from "chai";
import { loadFixture } from "@nomicfoundation/hardhat-toolbox/network-helpers";
import { ethers } from "hardhat";
import { deployFixture } from "../fixtures";

/**
 * LAYER 4 — TEMPORAL & TERMINAL SEMANTICS
 *
 * Proves:
 * - Temporal ordering is strictly enforced
 * - Review and verification cannot be reordered
 * - Review outcome is irreversible
 * - Terminal transitions execute exactly once
 * - Terminal state is final and non-repeatable
 *
 * These tests assert time-ordering + irreversibility,
 * not authority (covered in Layer 3).
 */

describe("Layer 4 — Temporal & Terminal Semantics", function () {

  /*//////////////////////////////////////////////////////////////
                    4.1 TEMPORAL ORDERING
  //////////////////////////////////////////////////////////////*/

  it("prevents verification before review completion", async function () {
    const {
      owner,
      verifier,
      accessNominee,
      caseRegistry,
      caseRoleManager,
    } = await loadFixture(deployFixture);

    const caseId = 1n;
    const evidenceHash = ethers.keccak256(
      ethers.toUtf8Bytes("evidence")
    );

    await caseRegistry.connect(owner).createCase(owner.address);
    await caseRegistry.connect(owner).activateCase(caseId);

    await caseRoleManager.connect(owner)
      .assignVerifier(caseId, verifier.address);

    await caseRoleManager.connect(owner)
      .assignNominee(caseId, accessNominee.address);

    await caseRegistry
      .connect(accessNominee)
      .submitTrigger(caseId, evidenceHash);

    await expect(
      caseRegistry.connect(verifier).verifyTrigger(caseId)
    ).to.be.revertedWithCustomError(
      caseRegistry,
      "ReviewNotCompleted"
    );
  });

  /*//////////////////////////////////////////////////////////////
                    4.2 IRREVERSIBILITY
  //////////////////////////////////////////////////////////////*/

  it("does not allow changing review outcome after completion", async function () {
    const {
      owner,
      reviewer,
      verifier,
      accessNominee,
      caseRegistry,
      caseRoleManager,
    } = await loadFixture(deployFixture);

    const caseId = 1n;
    const evidenceHash = ethers.keccak256(
      ethers.toUtf8Bytes("evidence")
    );

    await caseRegistry.connect(owner).createCase(owner.address);
    await caseRegistry.connect(owner).activateCase(caseId);

    await caseRoleManager.connect(owner).assignReviewer(caseId, reviewer.address);
    await caseRoleManager.connect(owner).assignVerifier(caseId, verifier.address);
    await caseRoleManager.connect(owner).assignNominee(caseId, accessNominee.address);

    await caseRegistry.connect(accessNominee)
      .submitTrigger(caseId, evidenceHash);

    await caseRegistry.connect(reviewer)
      .completeReview(caseId, true);

    await expect(
      caseRegistry.connect(reviewer)
        .completeReview(caseId, false)
    ).to.be.revertedWithCustomError(
      caseRegistry,
      "InvalidState"
    );
  });

  /*//////////////////////////////////////////////////////////////
              4.3 TERMINAL EVENT UNIQUENESS
  //////////////////////////////////////////////////////////////*/

  it("emits CaseReleased exactly once", async function () {
    const {
      owner,
      reviewer,
      verifier,
      accessNominee,
      caseRegistry,
      caseRoleManager,
    } = await loadFixture(deployFixture);

    const caseId = 1n;
    const evidenceHash = ethers.keccak256(
      ethers.toUtf8Bytes("evidence")
    );

    await caseRegistry.connect(owner).createCase(owner.address);
    await caseRegistry.connect(owner).activateCase(caseId);

    await caseRoleManager.connect(owner).assignReviewer(caseId, reviewer.address);
    await caseRoleManager.connect(owner).assignVerifier(caseId, verifier.address);
    await caseRoleManager.connect(owner).assignNominee(caseId, accessNominee.address);

    await caseRegistry.connect(accessNominee)
      .submitTrigger(caseId, evidenceHash);

    await caseRegistry.connect(reviewer)
      .completeReview(caseId, true);

    await caseRegistry.connect(verifier)
      .verifyTrigger(caseId);

    await caseRegistry.connect(verifier)
      .authorizeRelease(caseId);

    const tx = await caseRegistry.executeRelease(caseId);
    const receipt = await tx.wait();

    const releasedEvents = receipt!.logs.filter(
      (log) =>
        log.topics[0] ===
        caseRegistry.interface.getEvent("CaseReleased").topicHash
    );

    expect(releasedEvents.length).to.equal(1);
  });

  /*//////////////////////////////////////////////////////////////
              4.4 SINGLE EXECUTION GUARANTEE
  //////////////////////////////////////////////////////////////*/

  it("prevents double execution of terminal transition", async function () {
    const {
      owner,
      reviewer,
      verifier,
      accessNominee,
      caseRegistry,
      caseRoleManager,
    } = await loadFixture(deployFixture);

    const caseId = 1n;
    const evidenceHash = ethers.keccak256(
      ethers.toUtf8Bytes("evidence")
    );

    await caseRegistry.connect(owner).createCase(owner.address);
    await caseRegistry.connect(owner).activateCase(caseId);

    await caseRoleManager.connect(owner).assignReviewer(caseId, reviewer.address);
    await caseRoleManager.connect(owner).assignVerifier(caseId, verifier.address);
    await caseRoleManager.connect(owner).assignNominee(caseId, accessNominee.address);

    await caseRegistry.connect(accessNominee)
      .submitTrigger(caseId, evidenceHash);

    await caseRegistry.connect(reviewer)
      .completeReview(caseId, true);

    await caseRegistry.connect(verifier)
      .verifyTrigger(caseId);

    await caseRegistry.connect(verifier)
      .authorizeRelease(caseId);

    await caseRegistry.executeRelease(caseId);

    await expect(
      caseRegistry.executeRelease(caseId)
    ).to.be.revertedWithCustomError(
      caseRegistry,
      "AlreadyReleased"
    );
  });

});
