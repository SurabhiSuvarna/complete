import { expect } from "chai";
import {
  impersonateAccount,
  loadFixture,
  setBalance,
} from "@nomicfoundation/hardhat-toolbox/network-helpers";
import { ethers, network } from "hardhat";
import { deployFixture } from "../fixtures";

/**
 * LAYER 3 — ROLE SEMANTICS & AUTHORITY
 *
 * Covers:
 * - Assignment state bounds
 * - Owner-only authority
 * - Cross-role mutual exclusivity
 * - Revocation irreversibility (tombstones)
 * - Scope isolation (per caseId)
 *
 * This layer defines WHO may act, WHEN they may act,
 * and ensures roles are never ambiguous or reusable.
 */

describe("Layer 3 — Role Semantics & Authority", function () {

  /*//////////////////////////////////////////////////////////////
                 3.2 ASSIGNMENT × STATE BOUNDS
  //////////////////////////////////////////////////////////////*/

  it("allows role assignment only in Draft or Active (no reassignment)", async function () {
    const {
      owner,
      reviewer,
      verifier,
      nominee,
      caseRegistry,
      caseRoleManager,
    } = await loadFixture(deployFixture);

    const caseId = 1n;

    // Draft
    await caseRegistry.connect(owner).createCase(owner.address);

    await caseRoleManager.connect(owner).assignReviewer(caseId, reviewer.address);
    await caseRoleManager.connect(owner).assignVerifier(caseId, verifier.address);
    await caseRoleManager.connect(owner).assignNominee(caseId, nominee.address);

    // Active
    await caseRegistry.connect(owner).activateCase(caseId);

    // ❌ Reassignment forbidden
    await expect(
      caseRoleManager.connect(owner)
        .assignReviewer(caseId, reviewer.address)
    ).to.be.revertedWithCustomError(caseRegistry, "InvalidInput");
  });

  it("prevents role assignment after TriggerSubmitted", async function () {
    const {
      owner,
      reviewer,
      verifier,
      nominee,
      accessNominee,
      caseRegistry,
      caseRoleManager,
    } = await loadFixture(deployFixture);

    const caseId = 1n;
    const evidenceHash = ethers.keccak256(ethers.toUtf8Bytes("trigger"));

    await caseRegistry.connect(owner).createCase(owner.address);
    await caseRegistry.connect(owner).activateCase(caseId);

    await caseRoleManager.connect(owner)
      .assignNominee(caseId, accessNominee.address);

    await caseRegistry.connect(accessNominee)
      .submitTrigger(caseId, evidenceHash);

    await expect(
      caseRoleManager.connect(owner).assignReviewer(caseId, reviewer.address)
    ).to.be.revertedWithCustomError(caseRegistry, "InvalidState");

    await expect(
      caseRoleManager.connect(owner).assignVerifier(caseId, verifier.address)
    ).to.be.revertedWithCustomError(caseRegistry, "InvalidState");

    await expect(
      caseRoleManager.connect(owner).assignNominee(caseId, nominee.address)
    ).to.be.revertedWithCustomError(caseRegistry, "InvalidState");
  });

  it("prevents role assignment after Released (terminal)", async function () {
    const {
      owner,
      reviewer,
      verifier,
      nominee,
      accessNominee,
      caseRegistry,
      caseRoleManager,
    } = await loadFixture(deployFixture);

    const caseId = 1n;
    const evidenceHash = ethers.keccak256(ethers.toUtf8Bytes("death"));

    await caseRegistry.connect(owner).createCase(owner.address);
    await caseRegistry.connect(owner).activateCase(caseId);

    await caseRoleManager.connect(owner).assignReviewer(caseId, reviewer.address);
    await caseRoleManager.connect(owner).assignVerifier(caseId, verifier.address);
    await caseRoleManager.connect(owner).assignNominee(caseId, accessNominee.address);

    await caseRegistry.connect(accessNominee)
      .submitTrigger(caseId, evidenceHash);
    await caseRegistry.connect(reviewer).completeReview(caseId, true);
    await caseRegistry.connect(verifier).verifyTrigger(caseId);
    await caseRegistry.connect(verifier).authorizeRelease(caseId);
    await caseRegistry.executeRelease(caseId);

    await expect(
      caseRoleManager.connect(owner).assignNominee(caseId, nominee.address)
    ).to.be.revertedWithCustomError(caseRegistry, "InvalidState");
  });

  it("prevents non-owner from assigning roles in any state", async function () {
    const {
      owner,
      attacker,
      reviewer,
      caseRegistry,
      caseRoleManager,
    } = await loadFixture(deployFixture);

    await caseRegistry.connect(owner).createCase(owner.address);

    await expect(
      caseRoleManager.connect(attacker)
        .assignReviewer(1n, reviewer.address)
    ).to.be.revertedWithCustomError(caseRoleManager, "Unauthorized");
  });

  /*//////////////////////////////////////////////////////////////
             3.3 CROSS-ROLE MUTUAL EXCLUSIVITY
  //////////////////////////////////////////////////////////////*/

  it("prevents assigning Verifier to an existing Reviewer", async function () {
    const { owner, reviewer, caseRegistry, caseRoleManager } =
      await loadFixture(deployFixture);

    await caseRegistry.connect(owner).createCase(owner.address);

    await caseRoleManager.connect(owner)
      .assignReviewer(1n, reviewer.address);

    await expect(
      caseRoleManager.connect(owner)
        .assignVerifier(1n, reviewer.address)
    ).to.be.revertedWithCustomError(caseRegistry, "InvalidInput");
  });

  it("prevents assigning Reviewer to an existing Verifier", async function () {
    const { owner, verifier, caseRegistry, caseRoleManager } =
      await loadFixture(deployFixture);

    await caseRegistry.connect(owner).createCase(owner.address);

    await caseRoleManager.connect(owner)
      .assignVerifier(1n, verifier.address);

    await expect(
      caseRoleManager.connect(owner)
        .assignReviewer(1n, verifier.address)
    ).to.be.revertedWithCustomError(caseRegistry, "InvalidInput");
  });

  it("prevents Verifier from acting as Reviewer", async function () {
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

    await caseRoleManager.connect(owner)
      .assignVerifier(1n, verifier.address);

    await caseRoleManager.connect(owner)
      .assignNominee(1n, accessNominee.address);

    await caseRegistry.connect(accessNominee)
      .submitTrigger(1n, evidenceHash);

    await expect(
      caseRegistry.connect(verifier)
        .completeReview(1n, true)
    ).to.be.revertedWithCustomError(caseRegistry, "Unauthorized");
  });

  /*//////////////////////////////////////////////////////////////
                3.4 ROLE REVOCATION SEMANTICS
  //////////////////////////////////////////////////////////////*/

  const ROLE_REVIEWER = 5;

  async function impersonateRegistry(addr: string) {
    await impersonateAccount(addr);
    await setBalance(addr, ethers.parseEther("1"));
    return ethers.getSigner(addr);
  }

  it("revoked role cannot be re-assigned (tombstone)", async function () {
    const {
      owner,
      reviewer,
      caseRegistry,
      caseRoleManager,
      roleRegistry,
    } = await loadFixture(deployFixture);

    await caseRegistry.connect(owner).createCase(owner.address);
    await caseRoleManager.connect(owner)
      .assignReviewer(1n, reviewer.address);

    const registrySigner = await impersonateRegistry(caseRegistry.target as string);

    await roleRegistry.connect(registrySigner)
      .revokeRole(reviewer.address, 1n, ROLE_REVIEWER);

    await expect(
      caseRoleManager.connect(owner)
        .assignReviewer(1n, reviewer.address)
    ).to.be.reverted;
  });

  it("revoked role immediately removes authority", async function () {
    const {
      owner,
      reviewer,
      accessNominee,
      caseRegistry,
      caseRoleManager,
      roleRegistry,
    } = await loadFixture(deployFixture);

    const evidenceHash = "0x" + "11".repeat(32);

    await caseRegistry.connect(owner).createCase(owner.address);
    await caseRegistry.connect(owner).activateCase(1n);

    await caseRoleManager.connect(owner)
      .assignReviewer(1n, reviewer.address);
    await caseRoleManager.connect(owner)
      .assignNominee(1n, accessNominee.address);

    await caseRegistry.connect(accessNominee)
      .submitTrigger(1n, evidenceHash);

    const registrySigner = await impersonateRegistry(caseRegistry.target as string);

    await roleRegistry.connect(registrySigner)
      .revokeRole(reviewer.address, 1n, ROLE_REVIEWER);

    await expect(
      caseRegistry.connect(reviewer)
        .completeReview(1n, true)
    ).to.be.revertedWithCustomError(caseRegistry, "Unauthorized");
  });

  /*//////////////////////////////////////////////////////////////
              3.5 SCOPE ISOLATION & TOMBSTONES
  //////////////////////////////////////////////////////////////*/

  const REVIEWER_ROLE = 4;

  async function impersonateRegistryViaNetwork(addr: string) {
    await network.provider.request({
      method: "hardhat_impersonateAccount",
      params: [addr],
    });

    await network.provider.send("hardhat_setBalance", [
      addr,
      "0x1000000000000000000",
    ]);

    return ethers.getSigner(addr);
  }

  it("does not leak roles across scopes", async function () {
    const { roleRegistry, caseRegistry, owner, reviewer } =
      await loadFixture(deployFixture);

    await roleRegistry.authorizeRegistry(caseRegistry.target);

    await caseRegistry.connect(owner).createCase(owner.address); // 1
    await caseRegistry.connect(owner).createCase(owner.address); // 2

    const registrySigner = await impersonateRegistryViaNetwork(
      await caseRegistry.getAddress()
    );

    await roleRegistry.connect(registrySigner)
      .assignRole(reviewer.address, 1n, REVIEWER_ROLE);

    expect(await roleRegistry.hasRole(reviewer.address, 2n, REVIEWER_ROLE))
      .to.equal(false);
  });

  it("revocation does not affect other scopes", async function () {
    const { roleRegistry, caseRegistry, owner, reviewer } =
      await loadFixture(deployFixture);

    await roleRegistry.authorizeRegistry(caseRegistry.target);

    await caseRegistry.connect(owner).createCase(owner.address); // 1
    await caseRegistry.connect(owner).createCase(owner.address); // 2

    const registrySigner = await impersonateRegistryViaNetwork(
      await caseRegistry.getAddress()
    );

    await roleRegistry.connect(registrySigner)
      .assignRole(reviewer.address, 1n, REVIEWER_ROLE);
    await roleRegistry.connect(registrySigner)
      .assignRole(reviewer.address, 2n, REVIEWER_ROLE);

    await roleRegistry.connect(registrySigner)
      .revokeRole(reviewer.address, 1n, REVIEWER_ROLE);

    expect(await roleRegistry.hasRole(reviewer.address, 2n, REVIEWER_ROLE))
      .to.equal(true);
  });

  it("global scope roles do not apply to case scopes", async function () {
    const { roleRegistry, caseRegistry, owner, reviewer } =
      await loadFixture(deployFixture);

    await roleRegistry.authorizeRegistry(caseRegistry.target);
    await caseRegistry.connect(owner).createCase(owner.address);

    const registrySigner = await impersonateRegistryViaNetwork(
      await caseRegistry.getAddress()
    );

    await roleRegistry.connect(registrySigner)
      .assignRole(reviewer.address, 0n, REVIEWER_ROLE);

    expect(await roleRegistry.hasRole(reviewer.address, 1n, REVIEWER_ROLE))
      .to.equal(false);
  });

});
