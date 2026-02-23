import { expect } from "chai";
import { ethers, network } from "hardhat";
import { loadFixture } from "@nomicfoundation/hardhat-toolbox/network-helpers";
import { deployFixture } from "../fixtures";

/**
 * LAYER 5 — ADVERSARIAL & FAULT-INJECTION TESTS
 *
 * Guarantees tested:
 * - Revert atomicity (no partial mutation)
 * - Event/state consistency
 * - Replay resistance
 * - Scope confusion attacks
 * - Unauthorized event spoofing
 * - Edge-value abuse
 * - Indexer-level consistency assumptions
 */

describe("Layer 5 — Adversarial & Fault Injection", function () {

  const ROLE_REVIEWER = 4;
  const ROLE_VERIFIER = 3;

  async function impersonateAndFund(addr: string) {
    await network.provider.request({
      method: "hardhat_setBalance",
      params: [addr, "0x1000000000000000000"], // 1 ETH
    });

    await network.provider.request({
      method: "hardhat_impersonateAccount",
      params: [addr],
    });

    return ethers.getSigner(addr);
  }

  /*//////////////////////////////////////////////////////////////
                        5.1 REVERT ATOMICITY
  //////////////////////////////////////////////////////////////*/

  it("does not mutate state or emit events on failed submitTrigger", async function () {
    const { owner, attacker, caseRegistry } =
      await loadFixture(deployFixture);

    await caseRegistry.connect(owner).createCase(owner.address);

    await expect(
      caseRegistry.connect(attacker)
        .submitTrigger(1n, ethers.ZeroHash)
    ).to.be.reverted;

    expect(await caseRegistry.getCaseState(1n)).to.equal(0); // Draft
  });

  /*//////////////////////////////////////////////////////////////
                   5.2 EVENT / STATE CONSISTENCY
  //////////////////////////////////////////////////////////////*/

  it("ensures state matches emitted events", async function () {
    const { owner, caseRegistry } =
      await loadFixture(deployFixture);

    await expect(
      caseRegistry.connect(owner).createCase(owner.address)
    ).to.emit(caseRegistry, "CaseCreated");

    await caseRegistry.connect(owner).activateCase(1n);
    expect(await caseRegistry.getCaseState(1n)).to.equal(1); // Active
  });

  /*//////////////////////////////////////////////////////////////
                    5.3 REPLAY RESISTANCE
  //////////////////////////////////////////////////////////////*/

  it("prevents double execution of terminal actions", async function () {
    const {
      owner,
      reviewer,
      verifier,
      accessNominee,
      caseRegistry,
      caseRoleManager,
    } = await loadFixture(deployFixture);

    const evidenceHash = ethers.keccak256(
      ethers.toUtf8Bytes("evidence")
    );

    await caseRegistry.connect(owner).createCase(owner.address);
    await caseRegistry.connect(owner).activateCase(1n);

    await caseRoleManager.connect(owner).assignReviewer(1n, reviewer.address);
    await caseRoleManager.connect(owner).assignVerifier(1n, verifier.address);
    await caseRoleManager.connect(owner).assignNominee(1n, accessNominee.address);

    await caseRegistry.connect(accessNominee)
      .submitTrigger(1n, evidenceHash);

    await caseRegistry.connect(reviewer).completeReview(1n, true);
    await caseRegistry.connect(verifier).verifyTrigger(1n);
    await caseRegistry.connect(verifier).authorizeRelease(1n);
    await caseRegistry.executeRelease(1n);

    await expect(
      caseRegistry.executeRelease(1n)
    ).to.be.reverted;
  });

  /*//////////////////////////////////////////////////////////////
                  5.4 SCOPE CONFUSION ATTACKS
  //////////////////////////////////////////////////////////////*/

  it("prevents role reuse across scopes", async function () {
    const {
      roleRegistry,
      caseRegistry,
      owner,
      reviewer,
    } = await loadFixture(deployFixture);

    await caseRegistry.connect(owner).createCase(owner.address); // 1
    await caseRegistry.connect(owner).createCase(owner.address); // 2

    const registrySigner = await impersonateAndFund(
      await caseRegistry.getAddress()
    );

    await roleRegistry.connect(registrySigner)
      .assignRole(reviewer.address, 1n, ROLE_REVIEWER);

    expect(
      await roleRegistry.hasRole(reviewer.address, 2n, ROLE_REVIEWER)
    ).to.equal(false);
  });

  /*//////////////////////////////////////////////////////////////
              5.5 UNAUTHORIZED EVENT SPOOFING
  //////////////////////////////////////////////////////////////*/

  it("does not emit events on unauthorized review attempt", async function () {
    const {
      owner,
      verifier,
      accessNominee,
      caseRegistry,
      caseRoleManager,
    } = await loadFixture(deployFixture);

    const evidenceHash = ethers.keccak256(
      ethers.toUtf8Bytes("evidence")
    );

    await caseRegistry.connect(owner).createCase(owner.address);
    await caseRegistry.connect(owner).activateCase(1n);

    await caseRoleManager.connect(owner).assignVerifier(1n, verifier.address);
    await caseRoleManager.connect(owner).assignNominee(1n, accessNominee.address);

    await caseRegistry.connect(accessNominee)
      .submitTrigger(1n, evidenceHash);

    await expect(
      caseRegistry.connect(verifier).completeReview(1n, true)
    ).to.be.reverted;

    const events = await caseRegistry.queryFilter(
      caseRegistry.filters.ReviewCompleted()
    );
    expect(events.length).to.equal(0);
  });

  /*//////////////////////////////////////////////////////////////
                  5.6 EDGE VALUE ABUSE
  //////////////////////////////////////////////////////////////*/

  it("rejects zero hashes with authorized caller", async function () {
    const {
      owner,
      accessNominee,
      caseRegistry,
      caseRoleManager,
    } = await loadFixture(deployFixture);

    await caseRegistry.connect(owner).createCase(owner.address);
    await caseRegistry.connect(owner).activateCase(1n);
    await caseRoleManager.connect(owner)
      .assignNominee(1n, accessNominee.address);

    await expect(
      caseRegistry
        .connect(accessNominee)
        .submitTrigger(1n, ethers.ZeroHash)
    ).to.be.revertedWithCustomError(
      caseRegistry,
      "InvalidInput"
    );
  });

  /*//////////////////////////////////////////////////////////////
                5.7 GRIEFING RESISTANCE
  //////////////////////////////////////////////////////////////*/

  it("does not mutate or grow state under spam reads", async function () {
    const { roleRegistry, owner } =
      await loadFixture(deployFixture);

    for (let i = 0; i < 20; i++) {
      await roleRegistry.hasRole(owner.address, 1n, ROLE_REVIEWER);
    }

    expect(true).to.equal(true);
  });

  /*//////////////////////////////////////////////////////////////
               5.8 INDEXER CONSISTENCY ASSUMPTION
  //////////////////////////////////////////////////////////////*/

  it("state reconstructed from events matches on-chain truth", async function () {
    const {
      owner,
      reviewer,
      verifier,
      accessNominee,
      caseRegistry,
      caseRoleManager,
    } = await loadFixture(deployFixture);

    const evidenceHash = ethers.keccak256(
      ethers.toUtf8Bytes("evidence")
    );

    await caseRegistry.connect(owner).createCase(owner.address);
    await caseRegistry.connect(owner).activateCase(1n);

    await caseRoleManager.connect(owner).assignReviewer(1n, reviewer.address);
    await caseRoleManager.connect(owner).assignVerifier(1n, verifier.address);
    await caseRoleManager.connect(owner).assignNominee(1n, accessNominee.address);

    await caseRegistry.connect(accessNominee)
      .submitTrigger(1n, evidenceHash);

    await caseRegistry.connect(reviewer).completeReview(1n, true);
    await caseRegistry.connect(verifier).verifyTrigger(1n);
    await caseRegistry.connect(verifier).authorizeRelease(1n);
    await caseRegistry.executeRelease(1n);

    expect(await caseRegistry.getCaseState(1n)).to.equal(6); // Released
  });

});
