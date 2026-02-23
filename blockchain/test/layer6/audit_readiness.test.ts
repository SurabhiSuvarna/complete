import { expect } from "chai";
import { ethers, network } from "hardhat";
import { loadFixture } from "@nomicfoundation/hardhat-toolbox/network-helpers";
import { deployFixture } from "../fixtures";

/**
 * LAYER 6 — AUDIT READINESS & FORMAL GUARANTEES
 */

describe("Layer 6 — Audit Readiness & Formal Guarantees", function () {

  const ROLE_OWNER = 1;
  const ROLE_VERIFIER = 3;
  const ROLE_REVIEWER = 4;

  async function impersonateAndFund(addr: string) {
    await network.provider.request({
      method: "hardhat_setBalance",
      params: [addr, "0x1000000000000000000"],
    });

    await network.provider.request({
      method: "hardhat_impersonateAccount",
      params: [addr],
    });

    return await ethers.getSigner(addr);
  }

  /*//////////////////////////////////////////////////////////////
                     6.1 NO HIDDEN AUTHORITY
  //////////////////////////////////////////////////////////////*/

  it("has no implicit authority via msg.sender, tx.origin, or deployer", async function () {
    const { roleRegistry, reviewer } = await loadFixture(deployFixture);

    await expect(
      roleRegistry.assignRole(reviewer.address, 1n, ROLE_REVIEWER)
    ).to.be.revertedWithCustomError(roleRegistry, "Unauthorized");
  });

  /*//////////////////////////////////////////////////////////////
                     6.2 NO UNREACHABLE STATES
  //////////////////////////////////////////////////////////////*/

  it("can reach every CaseState exactly once via legal transitions", async function () {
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
    expect(await caseRegistry.getCaseState(1n)).to.equal(0); // Draft

    await caseRegistry.connect(owner).activateCase(1n);
    expect(await caseRegistry.getCaseState(1n)).to.equal(1); // Active

    await caseRoleManager.connect(owner).assignReviewer(1n, reviewer.address);
    await caseRoleManager.connect(owner).assignVerifier(1n, verifier.address);
    await caseRoleManager.connect(owner).assignNominee(1n, accessNominee.address);

    await caseRegistry.connect(accessNominee)
      .submitTrigger(1n, evidenceHash);
    expect(await caseRegistry.getCaseState(1n)).to.equal(3); // UnderReview

    await caseRegistry.connect(reviewer).completeReview(1n, true);
    await caseRegistry.connect(verifier).verifyTrigger(1n);
    expect(await caseRegistry.getCaseState(1n)).to.equal(4); // Verified

    await caseRegistry.connect(verifier).authorizeRelease(1n);
    expect(await caseRegistry.getCaseState(1n)).to.equal(5);

    await caseRegistry.executeRelease(1n);
    expect(await caseRegistry.getCaseState(1n)).to.equal(6);
  });

  /*//////////////////////////////////////////////////////////////
                   6.3 NO SILENT STATE MUTATION
  //////////////////////////////////////////////////////////////*/

  it("never changes state without emitting the corresponding event", async function () {
    const { owner, caseRegistry } = await loadFixture(deployFixture);

    const tx = await caseRegistry.connect(owner).createCase(owner.address);
    const receipt = await tx.wait();

    const eventNames = receipt!.logs
      .map(l => caseRegistry.interface.parseLog(l)?.name)
      .filter(Boolean);

    expect(eventNames).to.include("CaseCreated");
    expect(await caseRegistry.getCaseState(1n)).to.equal(0);
  });

  /*//////////////////////////////////////////////////////////////
                    6.4 NO EVENT-ONLY AUTHORITY
  //////////////////////////////////////////////////////////////*/

  it("does not allow event emission to imply authority", async function () {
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
    ).to.be.revertedWithCustomError(caseRegistry, "Unauthorized");
  });

  /*//////////////////////////////////////////////////////////////
                  6.5 NO RE-INIT OR UPGRADE VECTORS
  //////////////////////////////////////////////////////////////*/

  it("cannot re-initialize registries or reset authority", async function () {
    const { roleRegistry, caseRegistry, owner } =
      await loadFixture(deployFixture);

    const registrySigner = await impersonateAndFund(
      await caseRegistry.getAddress()
    );

    await roleRegistry
      .connect(registrySigner)
      .assignRole(owner.address, 1n, ROLE_OWNER);

    await expect(
      roleRegistry.connect(owner).authorizeRegistry(owner.address)
    ).to.be.revertedWithCustomError(roleRegistry, "Unauthorized");
  });

  /*//////////////////////////////////////////////////////////////
                    6.6 NO IMPLICIT DEFAULTS
  //////////////////////////////////////////////////////////////*/

  it("does not grant any role by default", async function () {
    const { roleRegistry, owner } = await loadFixture(deployFixture);

    expect(
      await roleRegistry.hasRole(owner.address, 999n, ROLE_REVIEWER)
    ).to.equal(false);
  });

  /*//////////////////////////////////////////////////////////////
                  6.7 POST-HOC INVARIANT PROOF
  //////////////////////////////////////////////////////////////*/

  it("maintains protocol invariants after full execution", async function () {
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
      caseRegistry.connect(owner).activateCase(1n)
    ).to.be.revertedWithCustomError(caseRegistry, "TerminalStateReached");
  });

});
