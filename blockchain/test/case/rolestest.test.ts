import { expect } from "chai";
import { loadFixture } from "@nomicfoundation/hardhat-toolbox/network-helpers";
import { deployFixture } from "../fixtures";

describe("Case roles — authority enforcement", function () {
  it("prevents non-owner from activating a case", async function () {
    const { owner, attacker, caseRegistry } =
      await loadFixture(deployFixture);

    const caseId = 1n;

    // Create case (Draft)
    await caseRegistry.connect(owner).createCase(owner.address);

    // Attacker tries owner-only action
    await expect(
      caseRegistry.connect(attacker).activateCase(caseId)
    ).to.be.revertedWithCustomError(
      caseRegistry,
      "Unauthorized"
    );
  });

  it("prevents reviewer from acting as verifier", async function () {
    const {
      owner,
      reviewer,
      caseRegistry,
      caseRoleManager,
    } = await loadFixture(deployFixture);

    const caseId = 1n;

    await caseRegistry.connect(owner).createCase(owner.address);
    await caseRegistry.connect(owner).activateCase(caseId);

    // Assign reviewer
    await caseRoleManager
      .connect(owner)
      .assignReviewer(caseId, reviewer.address);

    // Reviewer must NOT be allowed to be verifier
    await expect(
      caseRoleManager
        .connect(owner)
        .assignVerifier(caseId, reviewer.address)
    ).to.be.revertedWithCustomError(
      caseRoleManager,
      "InvalidInput"
    );
  });

  it("prevents verifier from acting as reviewer", async function () {
    const {
      owner,
      verifier,
      caseRegistry,
      caseRoleManager,
    } = await loadFixture(deployFixture);

    const caseId = 1n;

    await caseRegistry.connect(owner).createCase(owner.address);
    await caseRegistry.connect(owner).activateCase(caseId);

    // Assign verifier
    await caseRoleManager
      .connect(owner)
      .assignVerifier(caseId, verifier.address);

    // Verifier must NOT be allowed to be reviewer
    await expect(
      caseRoleManager
        .connect(owner)
        .assignReviewer(caseId, verifier.address)
    ).to.be.revertedWithCustomError(
      caseRoleManager,
      "InvalidInput"
    );
  });

  it("prevents unauthorized actor from assigning roles", async function () {
    const {
      owner,
      attacker,
      reviewer,
      caseRegistry,
      caseRoleManager,
    } = await loadFixture(deployFixture);

    const caseId = 1n;

    await caseRegistry.connect(owner).createCase(owner.address);
    await caseRegistry.connect(owner).activateCase(caseId);

    // Attacker tries to assign reviewer
    await expect(
      caseRoleManager
        .connect(attacker)
        .assignReviewer(caseId, reviewer.address)
    ).to.be.revertedWithCustomError(
      caseRoleManager,
      "Unauthorized"
    );
  });
});
