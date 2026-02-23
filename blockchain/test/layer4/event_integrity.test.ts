import { expect } from "chai";
import { ethers } from "hardhat";
import { loadFixture } from "@nomicfoundation/hardhat-toolbox/network-helpers";
import { deployFixture } from "../fixtures";

/**
 * LAYER 4 — EVENT SEMANTICS & INTEGRITY
 *
 * This layer proves:
 * - Events never grant authority
 * - Events are emitted exactly once per state change
 * - Events reflect real state transitions
 * - Events are never emitted on revert
 * - Events appear in strict canonical order
 * - Actor attribution in events is correct
 *
 * Events are DERIVED truth, never SOURCE truth.
 */

describe("Layer 4 — Event Semantics & Integrity", function () {

  /*//////////////////////////////////////////////////////////////
                  4.1 ACTOR ATTRIBUTION
  //////////////////////////////////////////////////////////////*/

  it("emits ReviewCompleted with the correct actor", async function () {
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

    await caseRegistry
      .connect(accessNominee)
      .submitTrigger(caseId, evidenceHash);

    const tx = await caseRegistry
      .connect(reviewer)
      .completeReview(caseId, true);

    const receipt = await tx.wait();

    const reviewLog = receipt!.logs
      .map(log => {
        try {
          return caseRegistry.interface.parseLog(log);
        } catch {
          return null;
        }
      })
      .find(parsed => parsed?.name === "ReviewCompleted");

    expect(reviewLog).to.not.be.null;
    expect(reviewLog!.args.reviewer).to.equal(reviewer.address);
    expect(reviewLog!.args.accepted).to.equal(true);
  });

  /*//////////////////////////////////////////////////////////////
              4.2 TERMINAL EVENT IDEMPOTENCY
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

    await caseRegistry
      .connect(accessNominee)
      .submitTrigger(caseId, evidenceHash);

    await caseRegistry.connect(reviewer).completeReview(caseId, true);
    await caseRegistry.connect(verifier).verifyTrigger(caseId);
    await caseRegistry.connect(verifier).authorizeRelease(caseId);

    const tx = await caseRegistry.executeRelease(caseId);
    const receipt = await tx.wait();

    const releasedLogs = receipt!.logs.filter(log => {
      try {
        return caseRegistry.interface.parseLog(log)?.name === "CaseReleased";
      } catch {
        return false;
      }
    });

    expect(releasedLogs.length).to.equal(1);

    await expect(
      caseRegistry.executeRelease(caseId)
    ).to.be.reverted;
  });

  /*//////////////////////////////////////////////////////////////
                4.3 EVENT ORDERING GUARANTEES
  //////////////////////////////////////////////////////////////*/

  it("emits lifecycle events in strict canonical order", async function () {
    const {
      owner,
      reviewer,
      verifier,
      accessNominee,
      caseRegistry,
      caseRoleManager,
    } = await loadFixture(deployFixture);

    const emitted: string[] = [];
    const caseId = 1n;
    const evidenceHash = ethers.keccak256(
      ethers.toUtf8Bytes("evidence")
    );

    const capture = async (txPromise: Promise<any>) => {
      const tx = await txPromise;
      const receipt = await tx.wait();
      for (const log of receipt.logs) {
        try {
          const parsed = caseRegistry.interface.parseLog(log);
          if (parsed) emitted.push(parsed.name);
        } catch {}
      }
    };

    await capture(
      caseRegistry.connect(owner).createCase(owner.address)
    );

    await capture(
      caseRegistry.connect(owner).activateCase(caseId)
    );

    await caseRoleManager.connect(owner).assignReviewer(caseId, reviewer.address);
    await caseRoleManager.connect(owner).assignVerifier(caseId, verifier.address);
    await caseRoleManager.connect(owner).assignNominee(caseId, accessNominee.address);

    await capture(
      caseRegistry.connect(accessNominee)
        .submitTrigger(caseId, evidenceHash)
    );

    await capture(
      caseRegistry.connect(reviewer)
        .completeReview(caseId, true)
    );

    await capture(
      caseRegistry.connect(verifier)
        .verifyTrigger(caseId)
    );

    await capture(
      caseRegistry.connect(verifier)
        .authorizeRelease(caseId)
    );

    await capture(
      caseRegistry.executeRelease(caseId)
    );

    const expectedOrder = [
      "CaseCreated",
      "CaseActivated",
      "TriggerSubmitted",
      "CaseUnderReview",
      "ReviewCompleted",
      "ReviewAccepted",
      "CaseVerified",
      "ReleaseAuthorized",
      "CaseReleased",
    ];

    expect(emitted).to.deep.equal(expectedOrder);
  });

  /*//////////////////////////////////////////////////////////////
            4.4 EVENT / STATE CONSISTENCY
  //////////////////////////////////////////////////////////////*/

  it("does not emit terminal events without valid state change", async function () {
    const { caseRegistry } = await loadFixture(deployFixture);

    await expect(
      caseRegistry.executeRelease(999n)
    ).to.be.reverted;
  });

  /*//////////////////////////////////////////////////////////////
              4.5 NO EVENTS ON REVERT
  //////////////////////////////////////////////////////////////*/

  it("emits no events when a transition reverts", async function () {
    const {
      owner,
      caseRegistry,
    } = await loadFixture(deployFixture);

    const caseId = 1n;

    await caseRegistry.connect(owner).createCase(owner.address);
    await caseRegistry.connect(owner).activateCase(caseId);

    await expect(
      caseRegistry.connect(owner).activateCase(caseId)
    ).to.be.reverted;

    const block = await ethers.provider.getBlock("latest");

    const logs = await ethers.provider.getLogs({
      fromBlock: block!.number,
      toBlock: block!.number,
      address: await caseRegistry.getAddress(),
    });

    expect(logs.length).to.equal(0);
  });

});
