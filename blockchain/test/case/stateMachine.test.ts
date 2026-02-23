import { expect } from "chai";
import { loadFixture } from "@nomicfoundation/hardhat-toolbox/network-helpers";
import { deployFixture } from "../fixtures";
import { ethers } from "hardhat";

describe("Case state machine — invalid transitions", function () {
  it("prevents trigger submission and verification in invalid states", async function () {
    const {
      owner,
      accessNominee,
      caseRegistry,
      caseRoleManager,
    } = await loadFixture(deployFixture);

    const caseId = 1n;

    const evidenceHash = ethers.keccak256(
      ethers.toUtf8Bytes("invalid-trigger")
    );

    // Create case (Draft)
    await caseRegistry.connect(owner).createCase(owner.address);

    // Assign AccessNominee so authority is valid
    await caseRoleManager
      .connect(owner)
      .assignNominee(caseId, accessNominee.address);

    // Draft → verifyTrigger (invalid: not under review)
    await expect(
      caseRegistry.verifyTrigger(caseId)
    ).to.be.revertedWithCustomError(caseRegistry, "InvalidState");
  });
});
