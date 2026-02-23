import { ethers } from "hardhat";

export async function deployFixture() {
  const [
    deployer,
    owner,
    reviewer,
    verifier,
    nominee,
    accessNominee,
    attacker,
  ] = await ethers.getSigners();

  /*//////////////////////////////////////////////////////////////
                         DEPLOY REGISTRIES
  //////////////////////////////////////////////////////////////*/

  const RoleRegistry = await ethers.getContractFactory("RoleRegistry");
  const roleRegistry = await RoleRegistry.deploy(deployer.address);

  const CaseRegistry = await ethers.getContractFactory("CaseRegistry");
  const caseRegistry = await CaseRegistry.deploy(roleRegistry.target);

  const CertificateRegistry = await ethers.getContractFactory("CertificateRegistry");
  const certificateRegistry = await CertificateRegistry.deploy(roleRegistry.target);

  const CaseRoleManager = await ethers.getContractFactory("CaseRoleManager");
  const caseRoleManager = await CaseRoleManager.deploy(
    caseRegistry.target,
    roleRegistry.target
  );

  /*//////////////////////////////////////////////////////////////
                        AUTHORIZE REGISTRIES
  //////////////////////////////////////////////////////////////*/

  // Default fixture behavior: registries are authorized so normal protocol
  // flows (e.g., CaseRegistry.createCase()) can assign roles via RoleRegistry.
  await roleRegistry.connect(deployer).authorizeRegistry(caseRegistry.target);
  await roleRegistry
    .connect(deployer)
    .authorizeRegistry(certificateRegistry.target);
  await roleRegistry
    .connect(deployer)
    .authorizeRegistry(caseRoleManager.target);

  /*//////////////////////////////////////////////////////////////
                              RETURN
  //////////////////////////////////////////////////////////////*/

  return {
    deployer,
    owner,
    reviewer,
    verifier,
    nominee,
    accessNominee,
    attacker,

    roleRegistry,
    caseRegistry,
    certificateRegistry,
    caseRoleManager,
  };
}

/**
 * Fixture variant for tests that need to assert "no implicit authority":
 * same deployments as `deployFixture`, but with *no* registry authorizations.
 */
export async function deployFixtureNoAuth() {
  const deployed = await deployFixture();

  // Redeploy clean contracts without the authorization side effects.
  const RoleRegistry = await ethers.getContractFactory("RoleRegistry");
  const roleRegistry = await RoleRegistry.deploy(deployed.deployer.address);

  const CaseRegistry = await ethers.getContractFactory("CaseRegistry");
  const caseRegistry = await CaseRegistry.deploy(roleRegistry.target);

  const CertificateRegistry = await ethers.getContractFactory(
    "CertificateRegistry"
  );
  const certificateRegistry = await CertificateRegistry.deploy(
    roleRegistry.target
  );

  const CaseRoleManager = await ethers.getContractFactory("CaseRoleManager");
  const caseRoleManager = await CaseRoleManager.deploy(
    caseRegistry.target,
    roleRegistry.target
  );

  return {
    ...deployed,
    roleRegistry,
    caseRegistry,
    certificateRegistry,
    caseRoleManager,
  };
}
