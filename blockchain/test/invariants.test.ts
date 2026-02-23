import { expect } from "chai";
import { loadFixture } from "@nomicfoundation/hardhat-toolbox/network-helpers";
import { deployFixture } from "./fixtures";

describe("Protocol invariants", function () {
  it("prevents repeated or regressive state transitions", async function () {
    const { caseRegistry, owner } = await loadFixture(deployFixture);

    const caseId = 1n;

    // Create
    await caseRegistry.connect(owner).createCase(owner.address);

    // Draft → Active
    await caseRegistry.connect(owner).activateCase(caseId);

    // Repeating Draft → Active is forbidden
    await expect(
      caseRegistry.connect(owner).activateCase(caseId)
    ).to.be.revertedWithCustomError(
      caseRegistry,
      "InvalidState"
    );
  });
});
