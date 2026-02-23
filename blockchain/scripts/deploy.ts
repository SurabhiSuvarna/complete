import { ethers } from "hardhat";

async function main() {
  const [deployer] = await ethers.getSigners();

  console.log("────────────────────────────────────────");
  console.log("CertiSure Deployment");
  console.log("Deployer:", deployer.address);
  console.log("────────────────────────────────────────");

  /*──────────────── ROLE REGISTRY ────────────────*/
  const RoleRegistry = await ethers.getContractFactory("RoleRegistry");

  const roleRegistry = await RoleRegistry.deploy(deployer.address);
  const roleRegistryDeployTx = roleRegistry.deploymentTransaction();
  const roleRegistryReceipt = await roleRegistryDeployTx!.wait();

  const roleRegistryAddress = await roleRegistry.getAddress();

  console.log("RoleRegistry deployed");
  console.log("  address :", roleRegistryAddress);
  console.log("  block   :", roleRegistryReceipt.blockNumber);

  /*────────────── CERTIFICATE REGISTRY ─────────────*/
  const CertificateRegistry =
    await ethers.getContractFactory("CertificateRegistry");

  const certificateRegistry =
    await CertificateRegistry.deploy(roleRegistryAddress);

  const certDeployTx = certificateRegistry.deploymentTransaction();
  const certReceipt = await certDeployTx!.wait();

  const certificateRegistryAddress =
    await certificateRegistry.getAddress();

  console.log("CertificateRegistry deployed");
  console.log("  address :", certificateRegistryAddress);
  console.log("  block   :", certReceipt.blockNumber);

  /*──────────── AUTHORIZE CERTIFICATE REGISTRY ─────*/
  const authTx =
    await roleRegistry.authorizeRegistry(certificateRegistryAddress);
  await authTx.wait();

  console.log("CertificateRegistry authorized in RoleRegistry");

  /*──────────────── DEPLOY SUMMARY ────────────────*/
  console.log("────────────────────────────────────────");
  console.log("DEPLOYMENT COMPLETE");
  console.log("CERTIFICATE_REGISTRY_ADDRESS =", certificateRegistryAddress);
  console.log("CERTIFICATE_DEPLOY_BLOCK     =", certReceipt.blockNumber);
  console.log("────────────────────────────────────────");
}

main().catch((error) => {
  console.error("[DEPLOY ERROR]", error);
  process.exitCode = 1;
});
