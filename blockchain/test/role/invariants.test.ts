import { expect } from "chai";
import { loadFixture } from "@nomicfoundation/hardhat-toolbox/network-helpers";
import { deployFixture } from "../fixtures";

describe("RoleRegistry — invariants", function () {
  it("hasRole returns false for non-assigned roles", async function () {
    const { roleRegistry, owner } =
      await loadFixture(deployFixture);

    expect(
      await roleRegistry.hasRole(owner.address, 1n, 1)
    ).to.equal(false);
  });

  it("hasRole reverts on invalid role query", async function () {
    const { roleRegistry, owner } =
      await loadFixture(deployFixture);

    await expect(
      roleRegistry.hasRole(owner.address, 1n, 99)
    ).to.be.revertedWithCustomError(roleRegistry, "InvalidInput");
  });
});
