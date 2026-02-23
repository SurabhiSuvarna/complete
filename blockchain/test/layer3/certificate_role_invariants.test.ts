import { expect } from "chai";
import {
  impersonateAccount,
  loadFixture,
  setBalance,
} from "@nomicfoundation/hardhat-toolbox/network-helpers";
import { ethers, network } from "hardhat";
import { deployFixture, deployFixtureNoAuth } from "../fixtures";

/**
 * LAYER 3 — ROLE AUTHORITY & TRUST BOUNDARIES
 *
 * Defines:
 * - Who may mutate roles
 * - When roles may be used
 * - Why authority is never implicit
 *
 * RoleRegistry is the SINGLE source of truth.
 */

describe("Layer 3 — Role Authority & Trust Boundaries", function () {

  const REVIEWER_ROLE = 5;
  const ISSUER_ROLE = 6;

  async function impersonateRegistry(addr: string) {
    await impersonateAccount(addr);
    await setBalance(addr, ethers.parseEther("10"));
    return ethers.getSigner(addr);
  }

  /*//////////////////////////////////////////////////////////////
                    3.1 TRUST BOUNDARY
  //////////////////////////////////////////////////////////////*/

  it("rejects all role mutation from EOAs", async function () {
    const { roleRegistry, owner } =
      await loadFixture(deployFixture);

    await expect(
      roleRegistry.connect(owner)
        .assignRole(owner.address, 1n, REVIEWER_ROLE)
    ).to.be.revertedWithCustomError(roleRegistry, "Unauthorized");

    await expect(
      roleRegistry.connect(owner)
        .revokeRole(owner.address, 1n, REVIEWER_ROLE)
    ).to.be.revertedWithCustomError(roleRegistry, "Unauthorized");
  });

  it("allows role assignment only from explicitly authorized registries", async function () {
    const { roleRegistry, caseRegistry, reviewer } =
      await loadFixture(deployFixtureNoAuth);

    await roleRegistry.authorizeRegistry(caseRegistry.target);

    const registrySigner = await impersonateRegistry(
      await caseRegistry.getAddress()
    );

    await roleRegistry.connect(registrySigner)
      .assignRole(reviewer.address, 1n, REVIEWER_ROLE);

    expect(
      await roleRegistry.hasRole(reviewer.address, 1n, REVIEWER_ROLE)
    ).to.equal(true);
  });

  it("does not allow implicit authority without authorization", async function () {
    const { roleRegistry, caseRegistry, reviewer } =
      await loadFixture(deployFixtureNoAuth);

    const registrySigner = await impersonateRegistry(
      await caseRegistry.getAddress()
    );

    await expect(
      roleRegistry.connect(registrySigner)
        .assignRole(reviewer.address, 1n, REVIEWER_ROLE)
    ).to.be.revertedWithCustomError(roleRegistry, "Unauthorized");
  });

  /*//////////////////////////////////////////////////////////////
               3.7 TERMINAL STATE AUTHORITY BLOCK
  //////////////////////////////////////////////////////////////*/

  it("preserves roles but blocks all authority after Released", async function () {
    const {
      owner,
      reviewer,
      verifier,
      accessNominee,
      caseRegistry,
      caseRoleManager,
      roleRegistry,
    } = await loadFixture(deployFixture);

    const caseId = 1n;
    const evidenceHash =
      ethers.keccak256(ethers.toUtf8Bytes("evidence"));

    await caseRegistry.connect(owner).createCase(owner.address);
    await caseRegistry.connect(owner).activateCase(caseId);

    await caseRoleManager.connect(owner)
      .assignReviewer(caseId, reviewer.address);
    await caseRoleManager.connect(owner)
      .assignVerifier(caseId, verifier.address);
    await caseRoleManager.connect(owner)
      .assignNominee(caseId, accessNominee.address);

    await caseRegistry.connect(accessNominee)
      .submitTrigger(caseId, evidenceHash);
    await caseRegistry.connect(reviewer).completeReview(caseId, true);
    await caseRegistry.connect(verifier).verifyTrigger(caseId);
    await caseRegistry.connect(verifier).authorizeRelease(caseId);
    await caseRegistry.executeRelease(caseId);

    // Role still exists (truth preserved)
    expect(
      await roleRegistry.hasRole(reviewer.address, caseId, REVIEWER_ROLE)
    ).to.equal(true);

    // Authority blocked by terminal guard
    await expect(
      caseRegistry.connect(owner).activateCase(caseId)
    ).to.be.revertedWithCustomError(
      caseRegistry,
      "TerminalStateReached"
    );
  });

});
